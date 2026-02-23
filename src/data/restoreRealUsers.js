/**
 * Restore real users to IndexedDB and syncStore
 * Run this script to add real registered users back to the system
 */
import { putUsers, getAllUsers } from './kliq365Db.js';

// Real users data from admin panel
const realUsersData = [
  {
    name: 'Studio 155th',
    role: 'admin',
    email: 'studio155th@gmail.com',
    username: 'KLIQ365',
    profile_name: 'Studio 155th',
    profile_photo_url: 'https://base44.app/api/apps/695eab699f5990ca79e47683/files/public/695eab699f5990ca79e47683/12d4ba725_profile-1768899966211.jpg',
    cover_photo_url: 'https://base44.app/api/apps/695eab699f5990ca79e47683/files/public/695eab699f5990ca79e47683/58b3630b5_cover-1768902446199.jpg',
    bio: 'Developer',
    location: 'harvey illnois',
    date_of_birth: '1985-12-26',
  },
  {
    name: 'jcobien',
    role: 'user',
    email: 'jcobien@icloud.com',
    username: 'jcobien',
  },
  {
    name: 'Syed M Faraz',
    role: 'user',
    email: 'faraznadeem@carpediemteam.org',
    username: 'faraznadeem',
  },
  {
    name: 'Amy Christiansen',
    role: 'user',
    email: 'achristiansen1201@gmail.com',
    username: 'achristiansen',
  },
  {
    name: 'amiarr',
    role: 'user',
    email: 'amiarr@gmail.com',
    username: 'amiarr',
  },
  {
    name: 'Adam Kastler',
    role: 'user',
    email: 'arkastler@gmail.com',
    username: 'arkastler',
  },
  {
    name: 'kiki hamp',
    role: 'user',
    email: 'armygirl1244@gmail.com',
    username: 'kikihamp',
  },
  {
    name: 'brittany.sosa34',
    role: 'user',
    email: 'brittany.sosa34@gmail.com',
    username: 'brittany.sosa34',
  },
  {
    name: 'melissa brown',
    role: 'user',
    email: 'brown6576@gmail.com',
    username: 'melissabrown',
  },
  {
    name: 'Cherese Sherrod',
    role: 'admin',
    email: 'cheresesherrod@gmail.com',
    username: 'cheresesherrod',
    profile_photo_url: 'https://base44.app/api/apps/695eab699f5990ca79e47683/files/public/695eab699f5990ca79e47683/cf96a5d1f_profile-1768720291424.jpg',
    cover_photo_url: 'https://base44.app/api/apps/695eab699f5990ca79e47683/files/public/695eab699f5990ca79e47683/51847e5fc_cover-1768720053755.jpg',
    bio: 'Single hardworking mail carrier',
    location: 'Hammond Indiana',
    date_of_birth: '1976-02-19',
  },
  {
    name: 'Janice McElroy',
    role: 'user',
    email: 'janmce1@yahoo.com',
    username: 'janicemcelroy',
  },
  {
    name: 'kellymlee',
    role: 'user',
    email: 'kellymlee@pm.me',
    username: 'kellymlee',
  },
  {
    name: 'Yolanda Glover',
    role: 'user',
    email: 'kyon3lala78@gmail.com',
    username: 'yolandaglover',
    profile_photo_url: 'https://base44.app/api/apps/695eab699f5990ca79e47683/files/public/695eab699f5990ca79e47683/c12919e37_profile-1768409459943.jpg',
  },
  {
    name: 'leroyhoard',
    role: 'user',
    email: 'leroyhoard@gmail.com',
    username: 'leroyhoard',
  },
  {
    name: 'Rochelle',
    role: 'admin',
    email: 'luxurycarehomesllc@gmail.com',
    username: 'rochelle',
    profile_name: 'as',
    bio: 'a',
    location: 'I am me!',
    website: 'Ohio USA',
    date_of_birth: '2025-09-05',
  },
  {
    name: 'Moustapha Ramachi',
    role: 'user',
    email: 'moustapha@fddigital.net',
    username: 'moustapharamachi',
  },
  {
    name: 'Lamar Flowers',
    role: 'user',
    email: 'rageincorporated@gmail.com',
    username: 'lamarflowers',
  },
  {
    name: 'Angie Angie',
    role: 'user',
    email: 'saffireice689@gmail.com',
    username: 'angieangie',
  },
  {
    name: 'sheriantoinette65',
    role: 'admin',
    email: 'sheriantoinette65@gmail.com',
    username: 'sheriantoinette65',
    profile_name: "Sheri' P.",
    bio: "Hello, I'm Sheri'.",
    location: 'U.S.A.',
    date_of_birth: '2026-01-18',
    followers_count: 1,
    following_count: 1,
  },
  {
    name: 'upliftek',
    role: 'admin',
    email: 'upliftek@gmail.com',
    username: 'upliftek',
    bio: 'Guitar, Music, family man, Dad of 4 and Follower of the Way.',
    location: 'Cary Illinois',
  },
  {
    name: 'vballcoach97',
    role: 'admin',
    email: 'vballcoach97@gmail.com',
    username: 'vballcoach97',
    profile_photo_url: 'https://base44.app/api/apps/695eab699f5990ca79e47683/files/public/695eab699f5990ca79e47683/85c8695b0_profile-1768344518718.jpg',
    location: 'lynwood',
  },
];

/**
 * Convert user data to proper user object format
 */
function formatUser(userData, index) {
  const id = userData.email || `user-${index}`;
  const username = userData.username || userData.email?.split('@')[0] || `user${index}`;
  
  return {
    id,
    username,
    name: userData.name || username,
    email: userData.email,
    role: userData.role || 'user',
    avatar: userData.profile_photo_url || '',
    coverPhoto: userData.cover_photo_url || '',
    bio: userData.bio || '',
    location: userData.location || '',
    website: userData.website || '',
    verified: userData.verified === true || userData.verified === '1' || userData.verified === 1,
    followers: userData.followers_count || 0,
    following: userData.following_count || 0,
    posts: 0,
    profession: userData.profession || '',
    relationshipStatus: userData.relationship_status || '',
    dateOfBirth: userData.date_of_birth || '',
    lastActive: new Date().toISOString(), // Always set to current time to mark as active
    isLive: userData.is_live === true || userData.is_live === '1' || userData.is_live === 1,
    liveStreamId: userData.live_stream_id || null,
    workExperiences: userData.work_experiences || [],
    education: userData.education || [],
    lifeEvents: userData.life_events || [],
    themeColor: userData.theme_color || '',
    profileVisibility: 'public', // Always public for active profiles
    showEmail: userData.show_email === true || userData.show_email === '1' || userData.show_email === 1,
    showPhone: userData.show_phone === true || userData.show_phone === '1' || userData.show_phone === 1,
    showBirthday: userData.show_birthday === true || userData.show_birthday === '1' || userData.show_birthday === 1,
    showLocation: userData.show_location === true || userData.show_location === '1' || userData.show_location === 1,
    allowFriendRequests: true, // Always allow friend requests for active profiles
    allowMessagesFrom: userData.allow_messages_from || 'everyone',
    allowTagging: true, // Always allow tagging for active profiles
    searchable: true, // Always searchable for active profiles
    showOnlineStatus: true, // Always show online status for active profiles
    dataSharingAnalytics: userData.data_sharing_analytics === true || userData.data_sharing_analytics === '1' || userData.data_sharing_analytics === 1,
    dataSharingAdvertising: userData.data_sharing_advertising === true || userData.data_sharing_advertising === '1' || userData.data_sharing_advertising === 1,
    isActive: true, // Explicitly mark all users as active
  };
}

/**
 * Restore all real users to IndexedDB and syncStore
 */
export async function restoreRealUsers() {
  try {
    console.log('🔄 Restoring real users to IndexedDB...');
    
    // Format users
    const formattedUsers = realUsersData.map((userData, index) => formatUser(userData, index));
    
    // Add to IndexedDB
    await putUsers(formattedUsers);
    console.log(`✅ Added ${formattedUsers.length} users to IndexedDB`);
    
    // Sync to store (lazy import to avoid circular dependency)
    if (typeof window !== 'undefined') {
      try {
        const { useSyncStore } = await import('../store/syncStore.js');
        const store = useSyncStore.getState();
        store.setRealUsers(formattedUsers);
        console.log(`✅ Synced ${formattedUsers.length} users to syncStore`);
      } catch (err) {
        const errMsg = err?.message || err?.toString() || 'Unknown error';
        console.warn('Could not sync to store:', errMsg);
      }
    }
    
    // Verify
    const allUsers = await getAllUsers();
    console.log(`✅ Total users in IndexedDB: ${allUsers.length}`);
    
    return { success: true, count: formattedUsers.length };
  } catch (error) {
    const errorMessage = error?.message || error?.toString() || String(error) || 'Unknown error';
    console.error('❌ Error restoring users:', errorMessage);
    return { success: false, error: errorMessage };
  }
}

/**
 * Load users from IndexedDB into syncStore
 */
export async function loadUsersFromIndexedDB() {
  try {
    const users = await getAllUsers();
    if (typeof window !== 'undefined') {
      try {
        const { useSyncStore } = await import('../store/syncStore.js');
        const store = useSyncStore.getState();
        // Always set realUsers, even if empty array, to ensure it's defined
        store.setRealUsers(users || []);
        if (users && users.length > 0) {
          console.log(`✅ Loaded ${users.length} users from IndexedDB to syncStore`);
        }
        return { success: true, count: users?.length || 0 };
      } catch (err) {
        const errMsg = err?.message || err?.toString() || 'Unknown error';
        console.warn('Could not sync to store:', errMsg);
        return { success: false, error: errMsg };
      }
    }
    return { success: true, count: 0 };
  } catch (error) {
    const errorMessage = error?.message || error?.toString() || String(error) || 'Unknown error';
    console.warn('Could not load users from IndexedDB:', errorMessage);
    // Ensure realUsers is at least an empty array even on error
    if (typeof window !== 'undefined') {
      try {
        const { useSyncStore } = await import('../store/syncStore.js');
        const store = useSyncStore.getState();
        store.setRealUsers([]);
      } catch (_) {
        // Silently fail - store might not be ready yet
      }
    }
    return { success: false, error: errorMessage };
  }
}

/**
 * Run restoration (can be called from browser console or on page load)
 */
if (typeof window !== 'undefined') {
  // Make it available globally for manual execution
  window.restoreRealUsers = restoreRealUsers;
  window.loadUsersFromIndexedDB = loadUsersFromIndexedDB;
  
  // Auto-restore on load (runs once to restore users)
  // Use a small delay to ensure IndexedDB is ready
  setTimeout(() => {
    const RESTORE_KEY = 'kliq365_real_users_restored';
    if (localStorage.getItem(RESTORE_KEY) !== 'true') {
      restoreRealUsers().then((result) => {
        if (result?.success) {
          localStorage.setItem(RESTORE_KEY, 'true');
        }
      }).catch((err) => {
        // Suppress errors - might be IndexedDB not available or already restored
        const errMsg = err?.message || err?.toString() || 'Unknown error';
        console.warn('Auto-restore skipped:', errMsg);
      });
    } else {
      // Just load existing users from IndexedDB
      loadUsersFromIndexedDB().catch((err) => {
        // Suppress errors - might be IndexedDB not available
        const errMsg = err?.message || err?.toString() || 'Unknown error';
        console.warn('Auto-load skipped:', errMsg);
      });
    }
  }, 500); // Small delay to ensure IndexedDB is ready
}
