/**
 * KLIQ365 AI agents - background monitoring agents (admin-only visibility).
 * These run in the background and monitor platform entities.
 */
export const AI_AGENTS = [
  {
    id: 'platform_monitor',
    name: 'platform_monitor',
    entities: ['Post', 'Comment', 'Message', 'LiveStream', 'Story', 'Event', 'Activity', 'Notification', 'User', 'Follow'],
    description: 'Platform monitoring agent that keeps order and monitors all features including posts, live streams, messages, events, and user activity',
  },
  {
    id: 'content_moderator',
    name: 'content_moderator',
    entities: ['Post', 'Comment', 'Message', 'Story'],
    description: 'Content moderation agent that monitors posts, videos, comments, and messages for inappropriate content',
  },
  {
    id: 'registration_assistant_1',
    name: 'registration_assistant_1',
    entities: ['User', 'Notification', 'Follow', 'Activity'],
    description: 'Primary registration assistant that helps new users with onboarding and profile setup',
  },
  {
    id: 'registration_assistant_2',
    name: 'registration_assistant_2',
    entities: ['User', 'Notification', 'Follow', 'Activity'],
    description: 'Secondary registration assistant providing additional support for new user onboarding',
  },
  {
    id: 'live_stream_monitor',
    name: 'live_stream_monitor',
    entities: ['LiveStream', 'Gift'],
    description: 'Live streaming specialist monitoring broadcasts, gifts, and viewer interactions',
  },
  {
    id: 'video_quality_tester',
    name: 'video_quality_tester',
    entities: ['Post', 'Comment'],
    description: 'Video feature specialist testing video playback, duets, and audio functionality',
  },
  {
    id: 'messaging_monitor',
    name: 'messaging_monitor',
    entities: ['Message', 'Conversation', 'Notification'],
    description: 'Messaging system specialist monitoring conversations, delivery, and real-time features',
  },
  {
    id: 'story_monitor',
    name: 'story_monitor',
    entities: ['Story', 'User'],
    description: 'Stories feature specialist monitoring 24-hour stories, views, and interactions',
  },
  {
    id: 'event_coordinator',
    name: 'event_coordinator',
    entities: ['Event', 'Notification', 'Activity'],
    description: 'Events specialist monitoring event creation, RSVPs, and attendance tracking',
  },
  {
    id: 'social_graph_manager',
    name: 'social_graph_manager',
    entities: ['Follow', 'User', 'Notification', 'Activity'],
    description: 'Social connections specialist monitoring follows, connections, and network growth',
  },
  {
    id: 'notification_system_tester',
    name: 'notification_system_tester',
    entities: ['Notification', 'User'],
    description: 'Notifications specialist testing all notification types, delivery, and real-time updates',
  },
  {
    id: 'profile_diagnostics_agent',
    name: 'profile_diagnostics_agent',
    entities: ['User', 'Post', 'Follow'],
    description: 'Expert AI agent that diagnoses and identifies issues with user profiles, profile tabs, buttons, and all profile-related functionality.',
  },
  {
    id: 'navigation_testing_agent',
    name: 'navigation_testing_agent',
    entities: ['Post', 'Comment', 'LiveStream'],
    description: 'Elite UI/UX testing agent that systematically tests every navigation element, button, tab, and interactive component across all pages.',
  },
  {
    id: 'facebook_comparison_agent',
    name: 'facebook_comparison_agent',
    entities: ['User', 'Post', 'LiveStream', 'Message'],
    description: "Expert Facebook comparison specialist that analyzes KLIQ365 against Facebook's features, identifying gaps and areas for improvement.",
  },
  {
    id: 'code_quality_agent',
    name: 'code_quality_agent',
    entities: [],
    description: 'Master software engineer AI agent that reviews code quality, identifies bugs, performance issues, and architectural problems.',
  },
  {
    id: 'performance_monitoring_agent',
    name: 'performance_monitoring_agent',
    entities: ['User', 'Post', 'LiveStream', 'Message'],
    description: 'Elite performance engineering specialist that monitors application performance and identifies bottlenecks.',
  },
  {
    id: 'beta_test_agent',
    name: 'beta_test_agent',
    entities: ['Post', 'Comment', 'Message', 'User', 'Story', 'Event', 'LiveStream', 'Follow', 'Notification', 'Conversation', 'Activity', 'Gift', 'Group'],
    description: 'Comprehensive beta testing agent for KLIQ365 platform - tests features, user flows, performance, and reports issues',
  },
];
