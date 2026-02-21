-- ============================================
-- KLIQ365 VIDEO CALLING & LIVE STREAMING SCHEMA
-- ============================================
-- Run this in Supabase SQL Editor
-- Supports: video calls, live streaming, call notifications
-- ============================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE video_calls (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    channel_name TEXT UNIQUE NOT NULL,
    call_type TEXT NOT NULL CHECK (call_type IN ('one_on_one', 'group', 'live_stream')),
    initiated_by TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'ended', 'missed', 'declined')),
    started_at TIMESTAMPTZ,
    ended_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    metadata JSONB DEFAULT '{}'::jsonb
);

CREATE TABLE video_call_participants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    call_id UUID REFERENCES video_calls(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'participant' CHECK (role IN ('host', 'co_host', 'participant', 'viewer')),
    joined_at TIMESTAMPTZ,
    left_at TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'invited' CHECK (status IN ('invited', 'joined', 'left', 'declined', 'missed')),
    is_audio_enabled BOOLEAN DEFAULT true,
    is_video_enabled BOOLEAN DEFAULT true,
    is_screen_sharing BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(call_id, user_id)
);

CREATE TABLE live_streams (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    call_id UUID REFERENCES video_calls(id) ON DELETE CASCADE,
    streamer_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    thumbnail_url TEXT,
    status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'live', 'ended', 'cancelled')),
    visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'followers_only', 'private')),
    peak_viewers INTEGER DEFAULT 0,
    total_views INTEGER DEFAULT 0,
    total_reactions INTEGER DEFAULT 0,
    total_gifts_received DECIMAL(10,2) DEFAULT 0,
    scheduled_for TIMESTAMPTZ,
    started_at TIMESTAMPTZ,
    ended_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE live_stream_viewers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    stream_id UUID REFERENCES live_streams(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    last_seen_at TIMESTAMPTZ DEFAULT NOW(),
    left_at TIMESTAMPTZ,
    total_watch_time_seconds INTEGER DEFAULT 0,
    UNIQUE(stream_id, user_id)
);

CREATE TABLE live_stream_reactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    stream_id UUID REFERENCES live_streams(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    reaction_type TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE live_stream_comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    stream_id UUID REFERENCES live_streams(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    comment TEXT NOT NULL,
    is_pinned BOOLEAN DEFAULT false,
    is_deleted BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE live_stream_gifts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    stream_id UUID REFERENCES live_streams(id) ON DELETE CASCADE,
    sender_id TEXT NOT NULL,
    receiver_id TEXT NOT NULL,
    gift_type TEXT NOT NULL,
    gift_value DECIMAL(10,2) NOT NULL,
    quantity INTEGER DEFAULT 1,
    display_in_stream BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE call_notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    call_id UUID REFERENCES video_calls(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    notification_type TEXT NOT NULL CHECK (notification_type IN ('incoming_call', 'missed_call', 'call_ended', 'live_started')),
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_video_calls_status ON video_calls(status);
CREATE INDEX idx_video_calls_initiated_by ON video_calls(initiated_by);
CREATE INDEX idx_video_calls_created_at ON video_calls(created_at DESC);
CREATE INDEX idx_participants_call_id ON video_call_participants(call_id);
CREATE INDEX idx_participants_user_id ON video_call_participants(user_id);
CREATE INDEX idx_live_streams_streamer ON live_streams(streamer_id);
CREATE INDEX idx_live_streams_status ON live_streams(status);
CREATE INDEX idx_call_notifications_user_id ON call_notifications(user_id);
