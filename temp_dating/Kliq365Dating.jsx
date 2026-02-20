/**
 * Kliq365 Dating - RealConnect
 * Advanced Image-Based Dating Platform
 * Proprietary Software - Copyright © 2026 Kliq365.com
 * All Rights Reserved
 * 
 * BeReal-Inspired Features:
 * - Dual camera photos (authenticity)
 * - Time-limited responses
 * - No filters/edits allowed
 * - Real-time moments
 * - Mutual participation required
 * - Genuine connection focus
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  StyleSheet,
  Animated,
  Dimensions,
  Alert,
  Platform
} from 'react-native';
import { Camera } from 'expo-camera';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width, height } = Dimensions.get('window');

const RealConnect = ({ apiUrl = 'http://localhost:3000', userId }) => {
  // State Management
  const [currentProfile, setCurrentProfile] = useState(null);
  const [matches, setMatches] = useState([]);
  const [dailyPrompt, setDailyPrompt] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState(null);
  const [showCamera, setShowCamera] = useState(false);
  const [cameraMode, setCameraMode] = useState('back');
  const [capturedPhotos, setCapturedPhotos] = useState({ front: null, back: null });
  const [showMatchModal, setShowMatchModal] = useState(false);
  const [newMatch, setNewMatch] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [userProfile, setUserProfile] = useState(null);
  const [discoveryMode, setDiscoveryMode] = useState('realmoments');
  const [likedProfiles, setLikedProfiles] = useState([]);
  const [hasPostedToday, setHasPostedToday] = useState(false);

  // Animation refs
  const swipeAnimation = useRef(new Animated.Value(0)).current;
  const scaleAnimation = useRef(new Animated.Value(1)).current;
  const fadeAnimation = useRef(new Animated.Value(1)).current;

  // BeReal-Inspired: Daily Prompt System
  const generateDailyPrompt = () => {
    const prompts = [
      { id: 1, text: "Show your authentic self right now", emoji: "✨" },
      { id: 2, text: "Where are you and what are you doing?", emoji: "📍" },
      { id: 3, text: "Share your current vibe", emoji: "🎭" },
      { id: 4, text: "What's making you happy today?", emoji: "😊" },
      { id: 5, text: "Your real life, unfiltered", emoji: "🎯" },
      { id: 6, text: "Capture this moment authentically", emoji: "⏰" },
      { id: 7, text: "Show what you're passionate about", emoji: "❤️" },
      { id: 8, text: "Your genuine smile right now", emoji: "😄" }
    ];
    
    const randomPrompt = prompts[Math.floor(Math.random() * prompts.length)];
    const expiryTime = Date.now() + (2 * 60 * 1000); // 2 minutes
    
    setDailyPrompt({ ...randomPrompt, expiresAt: expiryTime });
    setTimeRemaining(120); // 2 minutes in seconds
  };

  // Timer countdown
  useEffect(() => {
    if (timeRemaining > 0 && dailyPrompt) {
      const timer = setTimeout(() => {
        setTimeRemaining(timeRemaining - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (timeRemaining === 0) {
      Alert.alert('Time Up!', 'The prompt has expired. Try again later!');
      setDailyPrompt(null);
    }
  }, [timeRemaining, dailyPrompt]);

  // BeReal-Inspired: Dual Camera Capture
  const captureDualPhoto = async () => {
    if (!showCamera) return;

    try {
      // Capture back camera first
      const backPhoto = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        skipProcessing: true // No filters
      });

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      // Switch to front camera
      setCameraMode('front');
      await new Promise(resolve => setTimeout(resolve, 500));

      // Capture front camera
      const frontPhoto = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        skipProcessing: true // No filters
      });

      setCapturedPhotos({
        back: backPhoto.uri,
        front: frontPhoto.uri
      });

      setShowCamera(false);
      
      // Upload and process
      await uploadRealMoment(backPhoto.uri, frontPhoto.uri);
      
    } catch (error) {
      console.error('Camera capture error:', error);
      Alert.alert('Error', 'Failed to capture photos');
    }
  };

  // Upload Real Moment
  const uploadRealMoment = async (backPhoto, frontPhoto) => {
    try {
      const formData = new FormData();
      formData.append('userId', userId);
      formData.append('promptId', dailyPrompt.id);
      formData.append('backPhoto', {
        uri: backPhoto,
        type: 'image/jpeg',
        name: 'back.jpg'
      });
      formData.append('frontPhoto', {
        uri: frontPhoto,
        type: 'image/jpeg',
        name: 'front.jpg'
      });
      formData.append('timestamp', Date.now());
      formData.append('authentic', true);

      const response = await fetch(`${apiUrl}/api/dating/real-moment`, {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      const data = await response.json();
      
      if (data.success) {
        setHasPostedToday(true);
        Alert.alert('Posted!', 'Your real moment has been shared');
        fetchDiscoveryProfiles();
      }
    } catch (error) {
      console.error('Upload error:', error);
    }
  };

  // Fetch discovery profiles
  const fetchDiscoveryProfiles = async () => {
    try {
      const response = await fetch(
        `${apiUrl}/api/dating/discover?mode=${discoveryMode}&userId=${userId}`
      );
      const data = await response.json();
      
      if (data.success && data.profiles.length > 0) {
        setCurrentProfile(data.profiles[0]);
      }
    } catch (error) {
      console.error('Fetch profiles error:', error);
    }
  };

  // Swipe Actions
  const handleSwipe = useCallback((direction) => {
    if (!currentProfile) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const toValue = direction === 'right' ? width : -width;
    
    Animated.parallel([
      Animated.timing(swipeAnimation, {
        toValue,
        duration: 300,
        useNativeDriver: true
      }),
      Animated.timing(fadeAnimation, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true
      })
    ]).start(() => {
      if (direction === 'right') {
        handleLike(currentProfile);
      } else {
        handlePass(currentProfile);
      }
      
      // Reset animations and load next profile
      swipeAnimation.setValue(0);
      fadeAnimation.setValue(1);
      fetchDiscoveryProfiles();
    });
  }, [currentProfile]);

  // Like action
  const handleLike = async (profile) => {
    try {
      const response = await fetch(`${apiUrl}/api/dating/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          likedUserId: profile.userId,
          timestamp: Date.now()
        })
      });

      const data = await response.json();
      
      if (data.match) {
        // It's a match!
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setNewMatch(profile);
        setShowMatchModal(true);
      }
    } catch (error) {
      console.error('Like error:', error);
    }
  };

  // Pass action
  const handlePass = async (profile) => {
    await fetch(`${apiUrl}/api/dating/pass`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId,
        passedUserId: profile.userId
      })
    });
  };

  // SuperLike action
  const handleSuperLike = async () => {
    if (!currentProfile) return;

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    Animated.sequence([
      Animated.timing(scaleAnimation, {
        toValue: 1.2,
        duration: 200,
        useNativeDriver: true
      }),
      Animated.timing(scaleAnimation, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true
      })
    ]).start();

    try {
      const response = await fetch(`${apiUrl}/api/dating/superlike`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          superLikedUserId: currentProfile.userId,
          timestamp: Date.now()
        })
      });

      const data = await response.json();
      
      if (data.match) {
        setNewMatch(currentProfile);
        setShowMatchModal(true);
      }
    } catch (error) {
      console.error('SuperLike error:', error);
    }
  };

  // Profile Card Component
  const ProfileCard = ({ profile }) => {
    if (!profile) return null;

    return (
      <Animated.View
        style={[
          styles.profileCard,
          {
            transform: [
              { translateX: swipeAnimation },
              { scale: scaleAnimation }
            ],
            opacity: fadeAnimation
          }
        ]}
      >
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.8)']}
          style={styles.gradientOverlay}
        />

        {/* Main Photo (BeReal style with dual perspective) */}
        <Image
          source={{ uri: profile.realMoment?.backPhoto }}
          style={styles.mainPhoto}
          resizeMode="cover"
        />

        {/* BeReal-style front camera inset */}
        <View style={styles.frontCameraInset}>
          <Image
            source={{ uri: profile.realMoment?.frontPhoto }}
            style={styles.frontPhoto}
            resizeMode="cover"
          />
          <View style={styles.authenticBadge}>
            <Text style={styles.authenticBadgeText}>✓ Real</Text>
          </View>
        </View>

        {/* Profile Info */}
        <View style={styles.profileInfo}>
          <View style={styles.nameSection}>
            <Text style={styles.name}>{profile.name}, {profile.age}</Text>
            {profile.verified && (
              <View style={styles.verifiedBadge}>
                <Text style={styles.verifiedText}>✓</Text>
              </View>
            )}
          </View>
          
          <View style={styles.locationRow}>
            <Text style={styles.locationIcon}>📍</Text>
            <Text style={styles.location}>
              {profile.distance} km away • {profile.location}
            </Text>
          </View>

          {/* Real Moment Caption */}
          {profile.realMoment?.caption && (
            <View style={styles.captionBox}>
              <Text style={styles.captionText}>{profile.realMoment.caption}</Text>
              <Text style={styles.captionTime}>
                {formatTimeAgo(profile.realMoment.timestamp)}
              </Text>
            </View>
          )}

          {/* Interests Tags */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.interestsContainer}
          >
            {profile.interests?.map((interest, index) => (
              <View key={index} style={styles.interestTag}>
                <Text style={styles.interestEmoji}>{interest.emoji}</Text>
                <Text style={styles.interestText}>{interest.name}</Text>
              </View>
            ))}
          </ScrollView>

          {/* Quick Info */}
          <View style={styles.quickInfo}>
            {profile.occupation && (
              <View style={styles.infoItem}>
                <Text style={styles.infoIcon}>💼</Text>
                <Text style={styles.infoText}>{profile.occupation}</Text>
              </View>
            )}
            {profile.education && (
              <View style={styles.infoItem}>
                <Text style={styles.infoIcon}>🎓</Text>
                <Text style={styles.infoText}>{profile.education}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.passButton]}
            onPress={() => handleSwipe('left')}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#ff6b6b', '#ff5252']}
              style={styles.buttonGradient}
            >
              <Text style={styles.actionIcon}>✕</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.superLikeButton]}
            onPress={handleSuperLike}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#4facfe', '#00f2fe']}
              style={styles.buttonGradient}
            >
              <Text style={styles.actionIcon}>⭐</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.likeButton]}
            onPress={() => handleSwipe('right')}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#f1680d', '#ff8c42']}
              style={styles.buttonGradient}
            >
              <Text style={styles.actionIcon}>❤️</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Info Button */}
        <TouchableOpacity 
          style={styles.infoButton}
          onPress={() => showFullProfile(profile)}
        >
          <Text style={styles.infoButtonText}>ⓘ</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  // Daily Prompt Notification
  const DailyPromptNotification = () => {
    if (!dailyPrompt || hasPostedToday) return null;

    return (
      <BlurView intensity={80} style={styles.promptNotification}>
        <LinearGradient
          colors={['rgba(241,104,13,0.9)', 'rgba(255,140,66,0.9)']}
          style={styles.promptGradient}
        >
          <Text style={styles.promptEmoji}>{dailyPrompt.emoji}</Text>
          <Text style={styles.promptText}>{dailyPrompt.text}</Text>
          <Text style={styles.promptTimer}>
            {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, '0')}
          </Text>
          <TouchableOpacity
            style={styles.captureButton}
            onPress={() => setShowCamera(true)}
          >
            <Text style={styles.captureButtonText}>📸 Capture Now</Text>
          </TouchableOpacity>
        </LinearGradient>
      </BlurView>
    );
  };

  // Match Modal
  const MatchModal = () => {
    if (!showMatchModal || !newMatch) return null;

    return (
      <Modal
        visible={showMatchModal}
        animationType="fade"
        transparent={true}
      >
        <View style={styles.matchModalContainer}>
          <LinearGradient
            colors={['#f1680d', '#ff8c42', '#ffd700']}
            style={styles.matchGradient}
          >
            <Text style={styles.matchTitle}>It's a Match! 🎉</Text>
            
            <View style={styles.matchPhotos}>
              <Image
                source={{ uri: userProfile?.realMoment?.frontPhoto }}
                style={styles.matchPhoto}
              />
              <View style={styles.matchHeart}>
                <Text style={styles.matchHeartIcon}>❤️</Text>
              </View>
              <Image
                source={{ uri: newMatch.realMoment?.frontPhoto }}
                style={styles.matchPhoto}
              />
            </View>

            <Text style={styles.matchSubtitle}>
              You and {newMatch.name} liked each other!
            </Text>

            <TouchableOpacity
              style={styles.sendMessageButton}
              onPress={() => {
                setShowMatchModal(false);
                openConversation(newMatch);
              }}
            >
              <LinearGradient
                colors={['#ffffff', '#f0f0f0']}
                style={styles.sendMessageGradient}
              >
                <Text style={styles.sendMessageText}>Send a Message 💬</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.keepSwipingButton}
              onPress={() => setShowMatchModal(false)}
            >
              <Text style={styles.keepSwipingText}>Keep Swiping</Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>
      </Modal>
    );
  };

  // Helper functions
  const formatTimeAgo = (timestamp) => {
    const seconds = Math.floor((Date.now() - timestamp) / 1000);
    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
  };

  const showFullProfile = (profile) => {
    // Navigate to full profile view
  };

  const openConversation = (match) => {
    // Open chat with match
  };

  // Camera reference
  const cameraRef = useRef(null);

  useEffect(() => {
    fetchDiscoveryProfiles();
    generateDailyPrompt();
  }, []);

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#f1680d', '#ff8c42']}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>RealConnect</Text>
        <Text style={styles.headerSubtitle}>by Kliq365</Text>
        
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.headerButton}>
            <Text style={styles.headerButtonIcon}>⚙️</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerButton}>
            <Text style={styles.headerButtonIcon}>💬</Text>
            {matches.length > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{matches.length}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Daily Prompt Notification */}
      <DailyPromptNotification />

      {/* Discovery Mode Selector */}
      <View style={styles.modeSelector}>
        <TouchableOpacity
          style={[
            styles.modeButton,
            discoveryMode === 'realmoments' && styles.modeButtonActive
          ]}
          onPress={() => setDiscoveryMode('realmoments')}
        >
          <Text style={styles.modeButtonText}>✨ Real Moments</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[
            styles.modeButton,
            discoveryMode === 'nearby' && styles.modeButtonActive
          ]}
          onPress={() => setDiscoveryMode('nearby')}
        >
          <Text style={styles.modeButtonText}>📍 Nearby</Text>
        </TouchableOpacity>
      </View>

      {/* Profile Card */}
      <View style={styles.cardContainer}>
        {currentProfile ? (
          <ProfileCard profile={currentProfile} />
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateEmoji}>🎯</Text>
            <Text style={styles.emptyStateText}>
              No more profiles for now
            </Text>
            <Text style={styles.emptyStateSubtext}>
              Come back later or adjust your preferences
            </Text>
          </View>
        )}
      </View>

      {/* Match Modal */}
      <MatchModal />

      {/* Camera Modal */}
      {showCamera && (
        <Modal visible={showCamera} animationType="slide">
          <Camera
            ref={cameraRef}
            style={styles.camera}
            type={cameraMode === 'back' ? Camera.Constants.Type.back : Camera.Constants.Type.front}
          >
            <View style={styles.cameraOverlay}>
              <TouchableOpacity
                style={styles.closeCamera}
                onPress={() => setShowCamera(false)}
              >
                <Text style={styles.closeCameraText}>✕</Text>
              </TouchableOpacity>
              
              <Text style={styles.cameraPrompt}>{dailyPrompt?.text}</Text>
              
              <TouchableOpacity
                style={styles.captureBtn}
                onPress={captureDualPhoto}
              >
                <View style={styles.captureBtnInner} />
              </TouchableOpacity>
            </View>
          </Camera>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  
  // Header
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '900',
    color: '#ffffff',
    textAlign: 'center',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#ffffff',
    textAlign: 'center',
    opacity: 0.9,
  },
  headerActions: {
    position: 'absolute',
    top: 50,
    right: 20,
    flexDirection: 'row',
    gap: 12,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerButtonIcon: {
    fontSize: 20,
  },
  badge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#ff5252',
    borderRadius: 10,
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },

  // Daily Prompt
  promptNotification: {
    margin: 16,
    borderRadius: 20,
    overflow: 'hidden',
  },
  promptGradient: {
    padding: 20,
    alignItems: 'center',
  },
  promptEmoji: {
    fontSize: 48,
    marginBottom: 12,
  },
  promptText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 8,
  },
  promptTimer: {
    fontSize: 32,
    fontWeight: '900',
    color: '#ffffff',
    marginBottom: 16,
  },
  captureButton: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
  },
  captureButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#f1680d',
  },

  // Mode Selector
  modeSelector: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
  },
  modeButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    alignItems: 'center',
  },
  modeButtonActive: {
    backgroundColor: '#f1680d',
  },
  modeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a1a',
  },

  // Profile Card
  cardContainer: {
    flex: 1,
    padding: 16,
  },
  profileCard: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  mainPhoto: {
    width: '100%',
    height: '100%',
  },
  gradientOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '60%',
    zIndex: 1,
  },
  
  // BeReal-style front camera inset
  frontCameraInset: {
    position: 'absolute',
    top: 20,
    left: 20,
    width: 120,
    height: 160,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: '#ffffff',
    zIndex: 2,
  },
  frontPhoto: {
    width: '100%',
    height: '100%',
  },
  authenticBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: '#4caf50',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  authenticBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },

  // Profile Info
  profileInfo: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    zIndex: 2,
  },
  nameSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  name: {
    fontSize: 32,
    fontWeight: '900',
    color: '#ffffff',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  verifiedBadge: {
    marginLeft: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#2196f3',
    justifyContent: 'center',
    alignItems: 'center',
  },
  verifiedText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  locationIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  location: {
    fontSize: 16,
    color: '#ffffff',
    fontWeight: '500',
  },
  captionBox: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  captionText: {
    fontSize: 14,
    color: '#ffffff',
    marginBottom: 4,
  },
  captionTime: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.7)',
  },
  interestsContainer: {
    marginBottom: 12,
  },
  interestTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginRight: 8,
  },
  interestEmoji: {
    fontSize: 16,
    marginRight: 6,
  },
  interestText: {
    fontSize: 14,
    color: '#ffffff',
    fontWeight: '600',
  },
  quickInfo: {
    gap: 8,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#ffffff',
    fontWeight: '500',
  },

  // Action Buttons
  actionButtons: {
    position: 'absolute',
    bottom: 100,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    zIndex: 3,
  },
  actionButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  buttonGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionIcon: {
    fontSize: 32,
  },
  superLikeButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  infoButton: {
    position: 'absolute',
    top: 20,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  infoButtonText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '700',
  },

  // Match Modal
  matchModalContainer: {
    flex: 1,
  },
  matchGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  matchTitle: {
    fontSize: 48,
    fontWeight: '900',
    color: '#ffffff',
    marginBottom: 32,
    textAlign: 'center',
  },
  matchPhotos: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 32,
  },
  matchPhoto: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    borderColor: '#ffffff',
  },
  matchHeart: {
    marginHorizontal: -20,
    zIndex: 1,
    backgroundColor: '#ffffff',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  matchHeartIcon: {
    fontSize: 32,
  },
  matchSubtitle: {
    fontSize: 20,
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 40,
    fontWeight: '600',
  },
  sendMessageButton: {
    width: '100%',
    borderRadius: 25,
    overflow: 'hidden',
    marginBottom: 16,
  },
  sendMessageGradient: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  sendMessageText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#f1680d',
  },
  keepSwipingButton: {
    paddingVertical: 12,
  },
  keepSwipingText: {
    fontSize: 16,
    color: '#ffffff',
    fontWeight: '600',
  },

  // Camera
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'space-between',
    padding: 20,
  },
  closeCamera: {
    alignSelf: 'flex-end',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeCameraText: {
    color: '#ffffff',
    fontSize: 24,
  },
  cameraPrompt: {
    fontSize: 24,
    fontWeight: '700',
    color: '#ffffff',
    textAlign: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 16,
    borderRadius: 12,
  },
  captureBtn: {
    alignSelf: 'center',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 40,
  },
  captureBtnInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#f1680d',
  },

  // Empty State
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyStateEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyStateText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  emptyStateSubtext: {
    fontSize: 16,
    color: '#606060',
  },
});

export default RealConnect;
