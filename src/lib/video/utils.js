/**
 * Video calling & live streaming utilities
 * Works with Supabase when configured; falls back to local channel generation otherwise
 */

const generateChannelName = (prefix = 'kliq365') => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `${prefix}_${timestamp}_${random}`;
};

/**
 * Create a new video call (Supabase mode) or generate channel (local mode)
 */
export const createVideoCall = async ({
  callType = 'one_on_one',
  initiatedBy,
  participants = [],
}) => {
  const channelName = generateChannelName();
  const sb = (await import('@/lib/supabase/client')).getSupabase();

  if (sb) {
    const { data: call, error: callError } = await sb
      .from('video_calls')
      .insert({
        channel_name: channelName,
        call_type: callType,
        initiated_by: initiatedBy,
        status: 'pending',
      })
      .select()
      .single();

    if (callError || !call) {
      throw new Error('Failed to create call');
    }

    const participantRecords = [
      {
        call_id: call.id,
        user_id: initiatedBy,
        role: 'host',
        status: 'joined',
      },
      ...participants.map((userId) => ({
        call_id: call.id,
        user_id: userId,
        role: 'participant',
        status: 'invited',
      })),
    ];

    await sb.from('video_call_participants').insert(participantRecords);

    for (const userId of participants) {
      await createCallNotification({ callId: call.id, userId, type: 'incoming_call' });
    }

    return { ...call, channel_name: channelName };
  }

  return {
    id: `local_${channelName}`,
    channel_name: channelName,
    call_type: callType,
    initiated_by: initiatedBy,
    status: 'pending',
  };
};

/**
 * Create a live stream
 */
export const createLiveStream = async ({
  streamerId,
  title,
  description = '',
  visibility = 'public',
}) => {
  const channelName = generateChannelName('stream');
  const sb = (await import('@/lib/supabase/client')).getSupabase();

  if (sb) {
    const { data: call, error: callError } = await sb
      .from('video_calls')
      .insert({
        channel_name: channelName,
        call_type: 'live_stream',
        initiated_by: streamerId,
        status: 'pending',
      })
      .select()
      .single();

    if (callError || !call) {
      throw new Error('Failed to create stream call');
    }

    const { data: stream, error: streamError } = await sb
      .from('live_streams')
      .insert({
        call_id: call.id,
        streamer_id: streamerId,
        title,
        description,
        visibility,
        status: 'scheduled',
      })
      .select()
      .single();

    if (streamError || !stream) {
      throw new Error('Failed to create stream');
    }

    return { stream: { ...stream, channel_name: channelName }, call };
  }

  const streamId = `local_stream_${channelName}`;
  return {
    stream: {
      id: streamId,
      channel_name: channelName,
      streamer_id: streamerId,
      title,
      description,
      visibility,
      status: 'scheduled',
    },
    call: { id: streamId, channel_name: channelName },
  };
};

/**
 * Get active live streams
 */
export const getActiveLiveStreams = async () => {
  const sb = (await import('@/lib/supabase/client')).getSupabase();
  if (!sb) return [];

  const { data, error } = await sb
    .from('live_streams')
    .select('*')
    .eq('status', 'live')
    .order('started_at', { ascending: false });

  if (error) {
    console.error('Error fetching streams:', error);
    return [];
  }
  return data || [];
};

const createCallNotification = async ({ callId, userId, type }) => {
  const sb = (await import('@/lib/supabase/client')).getSupabase();
  if (!sb) return;

  await sb.from('call_notifications').insert({
    call_id: callId,
    user_id: userId,
    notification_type: type,
  });
};

export const acceptCall = async ({ callId, userId }) => {
  const sb = (await import('@/lib/supabase/client')).getSupabase();
  if (!sb) return;

  await sb
    .from('video_call_participants')
    .update({ status: 'joined', joined_at: new Date().toISOString() })
    .eq('call_id', callId)
    .eq('user_id', userId);

  await sb
    .from('video_calls')
    .update({ status: 'active' })
    .eq('id', callId);
};

export const declineCall = async ({ callId, userId }) => {
  const sb = (await import('@/lib/supabase/client')).getSupabase();
  if (!sb) return;

  await sb
    .from('video_call_participants')
    .update({ status: 'declined' })
    .eq('call_id', callId)
    .eq('user_id', userId);
};

export const formatDuration = (seconds) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
};
