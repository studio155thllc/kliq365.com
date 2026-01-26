import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

// Global sync store for desktop and mobile synchronization
export const useSyncStore = create(
  persist(
    (set, get) => ({
      // User data
      user: {
        id: 'user_001',
        username: 'alex_thompson',
        name: 'Alex Thompson',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200',
        verified: true,
        followers: 12400,
        following: 892,
        posts: 247,
      },
      
      // Posts data
      posts: [],
      
      // Stories data
      stories: [],
      
      // Messages
      messages: [],
      
      // Notifications
      notifications: [],
      
      // Settings
      settings: {
        theme: 'dark',
        notifications: true,
        sound: true,
        language: 'en',
      },
      
      // Sync actions
      updateUser: (userData) => set((state) => ({ 
        user: { ...state.user, ...userData } 
      })),
      
      addPost: (post) => set((state) => ({ 
        posts: [post, ...state.posts] 
      })),
      
      updatePost: (postId, updates) => set((state) => ({
        posts: state.posts.map(p => 
          p.id === postId ? { ...p, ...updates } : p
        )
      })),
      
      addStory: (story) => set((state) => ({ 
        stories: [story, ...state.stories] 
      })),
      
      addMessage: (message) => set((state) => ({ 
        messages: [message, ...state.messages] 
      })),
      
      addNotification: (notification) => set((state) => ({ 
        notifications: [notification, ...state.notifications] 
      })),
      
      updateSettings: (newSettings) => set((state) => ({
        settings: { ...state.settings, ...newSettings }
      })),
      
      // Sync with server (simulated)
      syncWithServer: async () => {
        // In production, this would sync with backend API
        console.log('Syncing with server...');
        return true;
      },
    }),
    {
      name: 'kliq365-sync-storage',
      storage: createJSONStorage(() => localStorage),
    }
  )
);
