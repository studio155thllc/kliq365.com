/**
 * Kliq365 Mobile App - Vero-Inspired Features
 * Proprietary Software - Copyright © 2026 Kliq365.com
 * All Rights Reserved
 * 
 * Vero-Inspired Features:
 * - Ad-free experience
 * - No algorithmic feed manipulation
 * - Creator-first design
 * - Authentic content sharing
 * - Direct affiliate integration
 * - In-app purchase portal
 * - Community-focused interactions
 */

import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  TouchableOpacity, 
  Image, 
  StyleSheet,
  RefreshControl,
  Share,
  Linking,
  FlatList,
  Modal,
  TextInput,
  Alert
} from 'react-native';
import { Video } from 'expo-av';
import AsyncStorage from '@react-native-async-storage/async-storage';
import './Kliq365Mobile.css';

const Kliq365Mobile = ({ 
  apiUrl = 'http://localhost:3000',
  instanceUrl,
  userId = null 
}) => {
  // State Management
  const [videos, setVideos] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [feedType, setFeedType] = useState('chronological'); // Vero: No algorithm
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [favorites, setFavorites] = useState([]);
  const [following, setFollowing] = useState([]);
  const [showAffiliateModal, setShowAffiliateModal] = useState(false);
  const [showShareOptions, setShowShareOptions] = useState(false);
  const [userCollections, setUserCollections] = useState([]);

  // Vero-Inspired: Chronological Feed (No Algorithm)
  const fetchChronologicalFeed = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${apiUrl}/api/videos?sort=-publishedAt&count=20`);
      const data = await response.json();
      
      if (data.success) {
        setVideos(data.data);
        await cacheVideos(data.data);
      }
    } catch (error) {
      console.error('Error fetching feed:', error);
      // Load from cache if offline
      const cached = await getCachedVideos();
      if (cached) setVideos(cached);
    } finally {
      setLoading(false);
    }
  };

  // Vero-Inspired: Following Feed
  const fetchFollowingFeed = async () => {
    setLoading(true);
    try {
      const followingIds = await AsyncStorage.getItem('kliq365_following');
      const channels = followingIds ? JSON.parse(followingIds) : [];
      
      // Fetch videos from followed channels only
      const response = await fetch(`${apiUrl}/api/videos/following`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channelIds: channels })
      });
      
      const data = await response.json();
      if (data.success) {
        setVideos(data.data);
      }
    } catch (error) {
      console.error('Error fetching following feed:', error);
    } finally {
      setLoading(false);
    }
  };

  // Cache Management
  const cacheVideos = async (videosData) => {
    try {
      await AsyncStorage.setItem('kliq365_cached_videos', JSON.stringify(videosData));
      await AsyncStorage.setItem('kliq365_cache_timestamp', Date.now().toString());
    } catch (error) {
      console.error('Cache error:', error);
    }
  };

  const getCachedVideos = async () => {
    try {
      const cached = await AsyncStorage.getItem('kliq365_cached_videos');
      return cached ? JSON.parse(cached) : null;
    } catch (error) {
      return null;
    }
  };

  // Vero-Inspired: Content Sharing with Categories
  const shareContent = async (video, type = 'general') => {
    try {
      const shareOptions = {
        message: `Check out "${video.name}" on Kliq365!\n\n${video.description?.substring(0, 100)}...`,
        url: `${apiUrl}/share/${video.uuid}`,
        title: video.name
      };

      await Share.share(shareOptions);
      
      // Track sharing analytics
      trackShare(video.uuid, type);
    } catch (error) {
      console.error('Share error:', error);
    }
  };

  // Vero-Inspired: Affiliate Links Integration
  const openAffiliateLink = (video) => {
    if (video.affiliateUrl) {
      Linking.openURL(video.affiliateUrl);
      trackAffiliateClick(video.uuid);
    } else {
      setShowAffiliateModal(true);
    }
  };

  // Vero-Inspired: In-App Purchase Portal
  const openPurchasePortal = (video) => {
    if (video.purchaseUrl) {
      Linking.openURL(video.purchaseUrl);
      trackPurchaseIntent(video.uuid);
    } else {
      Alert.alert(
        'Coming Soon',
        'Direct purchase feature will be available soon!',
        [{ text: 'OK' }]
      );
    }
  };

  // Vero-Inspired: Collections (Books, Music, Movies)
  const addToCollection = async (video, collectionType) => {
    try {
      const collectionsKey = `kliq365_collections_${collectionType}`;
      const existing = await AsyncStorage.getItem(collectionsKey);
      const collections = existing ? JSON.parse(existing) : [];
      
      if (!collections.find(item => item.uuid === video.uuid)) {
        collections.push({
          uuid: video.uuid,
          name: video.name,
          thumbnail: video.thumbnailPath,
          addedAt: Date.now()
        });
        
        await AsyncStorage.setItem(collectionsKey, JSON.stringify(collections));
        
        Alert.alert(
          'Added to Collection',
          `"${video.name}" has been added to your ${collectionType} collection.`,
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Collection error:', error);
    }
  };

  // Vero-Inspired: Authentic Engagement (No Vanity Metrics)
  const handleAuthenticity = (video) => {
    // Show genuine engagement options instead of likes/views
    Alert.alert(
      'Engage Authentically',
      'How would you like to interact with this content?',
      [
        { text: 'Save to Collection', onPress: () => showCollectionOptions(video) },
        { text: 'Share with Friends', onPress: () => shareContent(video, 'friends') },
        { text: 'Support Creator', onPress: () => supportCreator(video) },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const showCollectionOptions = (video) => {
    Alert.alert(
      'Add to Collection',
      'Choose a collection type:',
      [
        { text: 'Videos', onPress: () => addToCollection(video, 'videos') },
        { text: 'Music', onPress: () => addToCollection(video, 'music') },
        { text: 'Art', onPress: () => addToCollection(video, 'art') },
        { text: 'Photography', onPress: () => addToCollection(video, 'photography') },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  // Vero-Inspired: Creator Support
  const supportCreator = (video) => {
    Alert.alert(
      'Support Creator',
      'Show your support for this creator',
      [
        { text: 'Follow Channel', onPress: () => followChannel(video.channel.id) },
        { text: 'View All Content', onPress: () => viewChannelContent(video.channel.id) },
        { text: 'Share Their Work', onPress: () => shareContent(video, 'creator') },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const followChannel = async (channelId) => {
    try {
      const followingData = await AsyncStorage.getItem('kliq365_following');
      const following = followingData ? JSON.parse(followingData) : [];
      
      if (!following.includes(channelId)) {
        following.push(channelId);
        await AsyncStorage.setItem('kliq365_following', JSON.stringify(following));
        setFollowing(following);
        
        Alert.alert('Success', 'You are now following this creator!');
      }
    } catch (error) {
      console.error('Follow error:', error);
    }
  };

  // Analytics Tracking
  const trackShare = async (videoId, type) => {
    await fetch(`${apiUrl}/api/analytics/share`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ videoId, shareType: type, timestamp: Date.now() })
    });
  };

  const trackAffiliateClick = async (videoId) => {
    await fetch(`${apiUrl}/api/analytics/affiliate-click`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ videoId, timestamp: Date.now() })
    });
  };

  const trackPurchaseIntent = async (videoId) => {
    await fetch(`${apiUrl}/api/analytics/purchase-intent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ videoId, timestamp: Date.now() })
    });
  };

  // Pull to Refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchChronologicalFeed();
    setRefreshing(false);
  }, []);

  // Load initial data
  useEffect(() => {
    fetchChronologicalFeed();
    loadUserPreferences();
  }, []);

  const loadUserPreferences = async () => {
    try {
      const favs = await AsyncStorage.getItem('kliq365_favorites');
      const foll = await AsyncStorage.getItem('kliq365_following');
      
      if (favs) setFavorites(JSON.parse(favs));
      if (foll) setFollowing(JSON.parse(foll));
    } catch (error) {
      console.error('Load preferences error:', error);
    }
  };

  // Video Card Component
  const VideoCard = ({ video }) => (
    <TouchableOpacity 
      style={styles.videoCard}
      onPress={() => setSelectedVideo(video)}
      activeOpacity={0.9}
    >
      <Image 
        source={{ uri: `${instanceUrl}${video.thumbnailPath}` }}
        style={styles.thumbnail}
        resizeMode="cover"
      />
      
      <View style={styles.cardOverlay}>
        <View style={styles.duration}>
          <Text style={styles.durationText}>{formatDuration(video.duration)}</Text>
        </View>
      </View>

      <View style={styles.videoInfo}>
        <View style={styles.creatorInfo}>
          {video.channel?.avatar && (
            <Image 
              source={{ uri: `${instanceUrl}${video.channel.avatar.path}` }}
              style={styles.creatorAvatar}
            />
          )}
          <View style={styles.creatorDetails}>
            <Text style={styles.videoTitle} numberOfLines={2}>
              {video.name}
            </Text>
            <Text style={styles.creatorName}>{video.channel?.displayName}</Text>
            <Text style={styles.timestamp}>{formatTimestamp(video.publishedAt)}</Text>
          </View>
        </View>

        {/* Vero-Inspired Action Bar */}
        <View style={styles.actionBar}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => handleAuthenticity(video)}
          >
            <Text style={styles.actionIcon}>💖</Text>
            <Text style={styles.actionLabel}>Connect</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => shareContent(video)}
          >
            <Text style={styles.actionIcon}>📤</Text>
            <Text style={styles.actionLabel}>Share</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => showCollectionOptions(video)}
          >
            <Text style={styles.actionIcon}>📚</Text>
            <Text style={styles.actionLabel}>Save</Text>
          </TouchableOpacity>

          {video.affiliateUrl && (
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => openAffiliateLink(video)}
            >
              <Text style={styles.actionIcon}>🛍️</Text>
              <Text style={styles.actionLabel}>Shop</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

  // Format helpers
  const formatDuration = (seconds) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return hrs > 0 
      ? `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
      : `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatTimestamp = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);
    
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <View style={styles.container}>
      {/* Vero-Inspired Header - Clean & Minimal */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Kliq365</Text>
        <Text style={styles.headerSubtitle}>Authentic. Ad-Free. Creator-First.</Text>
        
        <View style={styles.feedSelector}>
          <TouchableOpacity 
            style={[styles.feedButton, feedType === 'chronological' && styles.feedButtonActive]}
            onPress={() => {
              setFeedType('chronological');
              fetchChronologicalFeed();
            }}
          >
            <Text style={[styles.feedButtonText, feedType === 'chronological' && styles.feedButtonTextActive]}>
              Recent
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.feedButton, feedType === 'following' && styles.feedButtonActive]}
            onPress={() => {
              setFeedType('following');
              fetchFollowingFeed();
            }}
          >
            <Text style={[styles.feedButtonText, feedType === 'following' && styles.feedButtonTextActive]}>
              Following
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Video Feed */}
      <FlatList
        data={videos}
        renderItem={({ item }) => <VideoCard video={item} />}
        keyExtractor={(item) => item.uuid}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#f1680d"
            colors={['#f1680d']}
          />
        }
        contentContainerStyle={styles.feedContainer}
        showsVerticalScrollIndicator={false}
      />

      {/* Video Player Modal */}
      {selectedVideo && (
        <Modal
          visible={!!selectedVideo}
          animationType="slide"
          presentationStyle="fullScreen"
          onRequestClose={() => setSelectedVideo(null)}
        >
          <View style={styles.playerModal}>
            <TouchableOpacity 
              style={styles.closeButton}
              onPress={() => setSelectedVideo(null)}
            >
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>

            <Video
              source={{ uri: `${instanceUrl}/videos/watch/${selectedVideo.uuid}` }}
              style={styles.videoPlayer}
              useNativeControls
              resizeMode="contain"
              shouldPlay
            />

            <ScrollView style={styles.videoDetails}>
              <Text style={styles.modalVideoTitle}>{selectedVideo.name}</Text>
              
              <View style={styles.modalCreatorInfo}>
                {selectedVideo.channel?.avatar && (
                  <Image 
                    source={{ uri: `${instanceUrl}${selectedVideo.channel.avatar.path}` }}
                    style={styles.modalCreatorAvatar}
                  />
                )}
                <View>
                  <Text style={styles.modalCreatorName}>
                    {selectedVideo.channel?.displayName}
                  </Text>
                  <TouchableOpacity onPress={() => followChannel(selectedVideo.channel.id)}>
                    <Text style={styles.followButton}>
                      {following.includes(selectedVideo.channel.id) ? '✓ Following' : '+ Follow'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <Text style={styles.modalDescription}>{selectedVideo.description}</Text>

              {/* Vero-Inspired Action Section */}
              <View style={styles.modalActions}>
                <TouchableOpacity 
                  style={styles.modalActionButton}
                  onPress={() => shareContent(selectedVideo)}
                >
                  <Text style={styles.modalActionIcon}>📤</Text>
                  <Text style={styles.modalActionText}>Share</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.modalActionButton}
                  onPress={() => showCollectionOptions(selectedVideo)}
                >
                  <Text style={styles.modalActionIcon}>📚</Text>
                  <Text style={styles.modalActionText}>Save</Text>
                </TouchableOpacity>

                {selectedVideo.affiliateUrl && (
                  <TouchableOpacity 
                    style={styles.modalActionButton}
                    onPress={() => openAffiliateLink(selectedVideo)}
                  >
                    <Text style={styles.modalActionIcon}>🛍️</Text>
                    <Text style={styles.modalActionText}>Shop</Text>
                  </TouchableOpacity>
                )}

                {selectedVideo.purchaseUrl && (
                  <TouchableOpacity 
                    style={styles.modalActionButton}
                    onPress={() => openPurchasePortal(selectedVideo)}
                  >
                    <Text style={styles.modalActionIcon}>💳</Text>
                    <Text style={styles.modalActionText}>Buy</Text>
                  </TouchableOpacity>
                )}
              </View>
            </ScrollView>
          </View>
        </Modal>
      )}

      {/* Ad-Free Badge */}
      <View style={styles.adFreeBadge}>
        <Text style={styles.adFreeText}>🚫 Ad-Free Experience</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  
  // Header Styles
  header: {
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: '#f1680d',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#ffffff',
    opacity: 0.9,
    marginBottom: 16,
  },
  
  // Feed Selector
  feedSelector: {
    flexDirection: 'row',
    gap: 12,
  },
  feedButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  feedButtonActive: {
    backgroundColor: '#ffffff',
  },
  feedButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
  feedButtonTextActive: {
    color: '#f1680d',
  },
  
  // Feed Container
  feedContainer: {
    padding: 16,
  },
  
  // Video Card
  videoCard: {
    marginBottom: 24,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
    overflow: 'hidden',
  },
  thumbnail: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#000',
  },
  cardOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 200,
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    padding: 12,
  },
  duration: {
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  durationText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  
  // Video Info
  videoInfo: {
    padding: 16,
  },
  creatorInfo: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  creatorAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  creatorDetails: {
    flex: 1,
  },
  videoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  creatorName: {
    fontSize: 14,
    color: '#606060',
    marginBottom: 2,
  },
  timestamp: {
    fontSize: 12,
    color: '#999',
  },
  
  // Action Bar (Vero-Inspired)
  actionBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  actionButton: {
    alignItems: 'center',
    padding: 8,
  },
  actionIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  actionLabel: {
    fontSize: 11,
    color: '#606060',
    fontWeight: '500',
  },
  
  // Modal Styles
  playerModal: {
    flex: 1,
    backgroundColor: '#000',
  },
  closeButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '300',
  },
  videoPlayer: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#000',
  },
  videoDetails: {
    flex: 1,
    backgroundColor: '#ffffff',
    padding: 20,
  },
  modalVideoTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 16,
  },
  modalCreatorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  modalCreatorAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginRight: 16,
  },
  modalCreatorName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  followButton: {
    fontSize: 14,
    color: '#f1680d',
    fontWeight: '600',
  },
  modalDescription: {
    fontSize: 15,
    lineHeight: 24,
    color: '#1a1a1a',
    marginBottom: 24,
  },
  modalActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  modalActionButton: {
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
  },
  modalActionIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  modalActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  
  // Ad-Free Badge
  adFreeBadge: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: '#f1680d',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  adFreeText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
});

export default Kliq365Mobile;
