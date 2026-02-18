/**
 * Profile page – Base44 removed, pluggable API.
 * Copy this into your app (e.g. src/pages/Profile.jsx) and pass the API props from your auth/backend.
 *
 * Props (all optional except user or getCurrentUser for loading):
 *   user              - Current user object (or from getCurrentUser).
 *   getCurrentUser    - () => Promise<user>
 *   onSaveProfile     - (data) => Promise<void>
 *   onUploadCover     - (file: File) => Promise<string>  (upload + set cover, return URL)
 *   onUploadProfile   - (file: File | string) => Promise<string>  (upload or set profile photo URL)
 *   getPosts          - (authorEmail) => Promise<Post[]>
 *   getFollowers      - (email) => Promise<{ list, count }>
 *   getFollowing      - (email) => Promise<{ list, count }>
 *   onAddStory        - (file: File) => Promise<void>
 *   uploadFile        - (file: File) => Promise<string>  (generic upload; used if onUploadCover/onUploadProfile not provided for crop)
 *   createPost        - (payload) => Promise<void>  (for Add photos/video)
 */
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { MapPin, Link as LinkIcon, Mail, Calendar, Edit2, Save, Upload, X, Plus, Tag, Users as UsersIcon, Camera, Briefcase, GraduationCap, Home as HomeIcon, MapPinned, ChevronDown, Grid3x3, List, Filter, Settings as SettingsIcon, Coins, Heart, Phone, Image as ImageIcon, Trash2, AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';
import PostCard from '../components/feed/PostCard';
import CreatePost from '../components/feed/CreatePost';
import PeopleYouMayKnowProfile from '../components/profile/PeopleYouMayKnowProfile';
import ProfileShowcase from '../components/profile/ProfileShowcase';
import ImageCropDialog from '../components/profile/ImageCropDialog';
import AvatarSelector from '../components/profile/AvatarSelector';

export default function Profile({
  user: userProp,
  getCurrentUser,
  onSaveProfile,
  onUploadCover,
  onUploadProfile,
  getPosts,
  getFollowers,
  getFollowing,
  onAddStory,
  uploadFile,
  createPost,
}) {
  const [user, setUser] = useState(userProp ?? null);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    display_name: '',
    bio: '',
    profile_title: '',
    job_title: '',
    company: '',
    education: '',
    hometown: '',
    location: '',
    website: '',
    phone: '',
    date_of_birth: '',
    gender: '',
    relationship_status: '',
    interests: []
  });
  const [newInterest, setNewInterest] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingProfile, setUploadingProfile] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [dragOverCover, setDragOverCover] = useState(false);
  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);
  const [activeTab, setActiveTab] = useState('posts');
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [photoSubTab, setPhotoSubTab] = useState('your-photos');
  const [userPhotos, setUserPhotos] = useState([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [cropDialogOpen, setCropDialogOpen] = useState(false);
  const [imageToCrop, setImageToCrop] = useState(null);
  const [cropType, setCropType] = useState(null);
  const [avatarSelectorOpen, setAvatarSelectorOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showStoryUpload, setShowStoryUpload] = useState(false);
  const [uploadingStory, setUploadingStory] = useState(false);

  const currentUser = userProp ?? user;

  useEffect(() => {
    if (userProp) {
      setUser(userProp);
      return;
    }
    loadUser();
  }, [userProp]);

  const loadUser = async () => {
    if (loading) return;
    const fetchUser = getCurrentUser ?? (() => Promise.resolve(null));
    try {
      setLoading(true);
      const u = await fetchUser();
      if (!u) {
        setUser(null);
        setLoading(false);
        return;
      }
      setUser(u);
      setFormData({
        full_name: u.full_name || '',
        display_name: u.display_name || '',
        bio: u.bio || '',
        profile_title: u.profile_title || '',
        job_title: u.job_title || '',
        company: u.company || '',
        education: u.education || '',
        hometown: u.hometown || '',
        location: u.location || '',
        website: u.website || '',
        phone: u.phone || '',
        date_of_birth: u.date_of_birth || '',
        gender: u.gender || '',
        relationship_status: u.relationship_status || '',
        interests: u.interests || [],
        profile_theme: u.profile_theme || 'default',
        accent_color: u.accent_color || '#0066FF',
        banner_image: u.banner_image || ''
      });

      if (getFollowers) {
        try {
          const { list = [], count = 0 } = await getFollowers(u.email);
          setFollowers(Array.isArray(list) ? list : []);
          setFollowersCount(typeof count === 'number' ? count : list.length);
        } catch (_) {
          setFollowers([]);
          setFollowersCount(0);
        }
      }
      if (getFollowing) {
        try {
          const { list = [], count = 0 } = await getFollowing(u.email);
          setFollowing(Array.isArray(list) ? list : []);
          setFollowingCount(typeof count === 'number' ? count : list.length);
        } catch (_) {
          setFollowing([]);
          setFollowingCount(0);
        }
      }
    } catch (error) {
      console.error('Error loading user', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (loading) return;
    const displayName = formData.display_name?.trim();
    const fullName = formData.full_name?.trim();
    if (!displayName && !fullName) {
      alert('Please enter a name');
      return;
    }
    const finalDisplayName = displayName || fullName;
    const finalFullName = fullName || displayName;
    if (finalDisplayName.includes('@')) {
      alert('Display name cannot be an email address');
      return;
    }
    try {
      setLoading(true);
      const updateData = {
        ...formData,
        display_name: finalDisplayName,
        full_name: finalFullName
      };
      if (onSaveProfile) {
        await onSaveProfile(updateData);
      }
      setUser(prev => (prev ? { ...prev, ...updateData } : prev));
      setEditing(false);
      alert('Profile saved successfully!');
    } catch (error) {
      console.error('Failed to update profile:', error);
      alert('Failed to save profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCoverUpload = async (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImageToCrop(reader.result);
      setCropType('cover');
      setCropDialogOpen(true);
    };
    reader.readAsDataURL(file);
  };

  const handleProfilePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarSelectorOpen(false);
    const reader = new FileReader();
    reader.onload = () => {
      setImageToCrop(reader.result);
      setCropType('profile');
      setCropDialogOpen(true);
    };
    reader.readAsDataURL(file);
  };

  const handleAvatarSelect = async (avatarUrl) => {
    if (uploadingProfile || loading) return;
    try {
      setUploadingProfile(true);
      if (onUploadProfile) {
        await onUploadProfile(avatarUrl);
      }
      setUser(prev => (prev ? { ...prev, profile_photo_url: avatarUrl, profile_photo: avatarUrl } : prev));
      setAvatarSelectorOpen(false);
    } catch (error) {
      console.error('Failed to update avatar:', error);
      alert('Failed to update avatar. Please try again.');
    } finally {
      setUploadingProfile(false);
    }
  };

  const handleCropComplete = async (croppedBlob) => {
    if (!croppedBlob || uploadingCover || uploadingProfile || loading) return;
    const timestamp = Date.now();
    const file = new File([croppedBlob], `${cropType}-${timestamp}.jpg`, { type: 'image/jpeg' });
    try {
      if (cropType === 'cover') {
        setUploadingCover(true);
        const fileUrl = (onUploadCover && (await onUploadCover(file))) || (uploadFile && (await uploadFile(file)));
        if (fileUrl) setUser(prev => (prev ? { ...prev, cover_photo_url: fileUrl, cover_photo: fileUrl, banner_image: fileUrl } : prev));
      } else if (cropType === 'profile') {
        setUploadingProfile(true);
        const fileUrl = (onUploadProfile && (await onUploadProfile(file))) || (uploadFile && (await uploadFile(file)));
        if (fileUrl) setUser(prev => (prev ? { ...prev, profile_photo_url: fileUrl, profile_photo: fileUrl } : prev));
      }
    } catch (error) {
      console.error('Failed to upload photo:', error);
      alert('Failed to upload photo. Please try again.');
    } finally {
      setUploadingCover(false);
      setUploadingProfile(false);
      setCropDialogOpen(false);
      setImageToCrop(null);
      setCropType(null);
    }
  };

  const handleCoverDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverCover(true);
  };
  const handleCoverDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverCover(false);
  };
  const handleCoverDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverCover(false);
    const file = e.dataTransfer.files[0];
    if (file) handleCoverUpload(file);
  };

  const handleBannerUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !uploadFile) return;
    setUploadingBanner(true);
    try {
      const fileUrl = await uploadFile(file);
      setFormData(prev => ({ ...prev, banner_image: fileUrl }));
    } catch (error) {
      console.error('Upload failed', error);
    } finally {
      setUploadingBanner(false);
    }
  };

  const addInterest = () => {
    if (newInterest.trim() && !formData.interests.includes(newInterest.trim())) {
      setFormData({ ...formData, interests: [...formData.interests, newInterest.trim()] });
      setNewInterest('');
    }
  };
  const removeInterest = (interest) => {
    setFormData({ ...formData, interests: formData.interests.filter((i) => i !== interest) });
  };

  const { data: posts = [], refetch: refetchPosts } = useQuery({
    queryKey: ['user-posts', currentUser?.email],
    queryFn: async () => {
      if (!currentUser || !getPosts) return [];
      try {
        return await getPosts(currentUser.email);
      } catch (error) {
        console.error('Failed to load posts', error);
        return [];
      }
    },
    enabled: !!currentUser && !!getPosts,
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnMount: false
  });

  useEffect(() => {
    if (posts.length > 0) {
      const photos = [];
      posts.forEach(post => {
        if (post.images && post.images.length > 0) {
          post.images.forEach(img => {
            photos.push({ url: img, post_id: post.id, created_date: post.created_date });
          });
        }
      });
      setUserPhotos(photos);
    } else {
      setUserPhotos([]);
    }
  }, [posts]);

  const handleMediaUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0 || !currentUser || !uploadFile || !createPost) return;
    setUploadingMedia(true);
    try {
      const uploadedUrls = [];
      let videoUrl = null;
      for (const file of files) {
        const url = await uploadFile(file);
        if (file.type.startsWith('video/')) videoUrl = url;
        else uploadedUrls.push(url);
      }
      await createPost({
        content: '',
        author_name: currentUser.full_name,
        author_email: currentUser.email,
        images: uploadedUrls,
        video_url: videoUrl || undefined,
        space: 'Posts'
      });
      await refetchPosts();
    } catch (error) {
      console.error('Upload failed', error);
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleAddToStory = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !currentUser) return;
    if (!onAddStory) {
      alert('Stories are not configured.');
      return;
    }
    setUploadingStory(true);
    try {
      await onAddStory(file);
      setShowStoryUpload(false);
      alert('Story added successfully!');
    } catch (error) {
      console.error('Failed to add story', error);
      alert('Failed to add story. Please try again.');
    } finally {
      setUploadingStory(false);
    }
  };

  if (!currentUser) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full" />
      </div>
    );
  }

  const displayName = (currentUser.display_name && !currentUser.display_name.includes('@'))
    ? currentUser.display_name
    : (currentUser.full_name && !currentUser.full_name.includes('@'))
      ? currentUser.full_name
      : 'User Profile';

  return (
    <div className="bg-gray-100 dark:bg-gray-900 -mx-4">
      <div className="bg-white dark:bg-gray-800 shadow">
        <div
          className="relative h-[360px] mx-4 mt-4 rounded-2xl overflow-hidden bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 shadow-lg"
          onDragOver={handleCoverDragOver}
          onDragLeave={handleCoverDragLeave}
          onDrop={handleCoverDrop}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
          {currentUser.cover_photo_url || currentUser.cover_photo || currentUser.banner_image ? (
            <img
              src={currentUser.cover_photo_url || currentUser.cover_photo || currentUser.banner_image}
              alt="Cover"
              className="w-full h-full object-cover"
              key={currentUser.cover_photo_url || currentUser.cover_photo || currentUser.banner_image}
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-blue-400 via-purple-400 to-pink-400 opacity-60" />
          )}
          {dragOverCover && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <p className="text-white text-lg font-semibold">Drop image here</p>
            </div>
          )}
          <div className="absolute bottom-4 right-4">
            <label className="cursor-pointer">
              <input
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                capture={false}
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleCoverUpload(f); }}
                className="hidden"
                disabled={uploadingCover}
              />
              <Button type="button" size="sm" className="bg-white hover:bg-gray-100 text-gray-900" disabled={uploadingCover} onClick={(e) => { e.preventDefault(); e.currentTarget.previousElementSibling?.click(); }}>
                <Camera className="w-4 h-4 mr-2" />
                {uploadingCover ? 'Uploading...' : (currentUser.cover_photo_url || currentUser.cover_photo || currentUser.banner_image) ? 'Edit cover photo' : 'Add cover photo'}
              </Button>
            </label>
          </div>
        </div>

        <div className="max-w-[1252px] mx-auto px-4 pt-4">
          <div className="relative" style={{ height: '60px' }}>
            <div className="absolute -top-24 left-4">
              <div className="relative group">
                {(currentUser.profile_photo_url || currentUser.profile_photo) ? (
                  <img
                    src={currentUser.profile_photo_url || currentUser.profile_photo}
                    alt={currentUser.full_name}
                    className="rounded-full w-[168px] h-[168px] border-4 border-white dark:border-gray-800 object-cover bg-white"
                    key={currentUser.profile_photo_url || currentUser.profile_photo}
                  />
                ) : (
                  <div className="w-[168px] h-[168px] rounded-full bg-gradient-to-br from-blue-500 to-purple-500 border-4 border-white dark:border-gray-800 flex items-center justify-center text-white text-6xl font-bold">
                    {currentUser.full_name?.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="absolute bottom-2 right-2 cursor-pointer" onClick={() => setAvatarSelectorOpen(true)}>
                  <div className="w-9 h-9 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center hover:bg-gray-300 transition-colors border border-gray-300">
                    {uploadingProfile ? <div className="animate-spin w-4 h-4 border-2 border-gray-700 border-t-transparent rounded-full" /> : <Camera className="w-5 h-5 text-gray-700 dark:text-gray-300" />}
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-end justify-between pl-[200px] pb-3 border-b border-gray-300 dark:border-gray-700">
              <div>
                <h1 className="text-[32px] font-bold text-gray-900 dark:text-white leading-none" role="heading" aria-level="1">{displayName}</h1>
                <div className="text-[15px] text-gray-600 dark:text-gray-400"><span className="font-semibold">{followersCount}</span> friends</div>
              </div>
              <div className="flex items-center gap-2">
                <label className="cursor-pointer">
                  <input type="file" accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,video/mp4,video/webm" capture={false} onChange={handleAddToStory} className="hidden" disabled={uploadingStory} />
                  <Button className="bg-blue-600 hover:bg-blue-700 text-white px-4" disabled={uploadingStory} onClick={(e) => { e.preventDefault(); e.currentTarget.previousElementSibling?.click(); }}>
                    <Plus className="w-4 h-4 mr-1" />{uploadingStory ? 'Adding...' : 'Add to story'}
                  </Button>
                </label>
                <Button onClick={() => setEditing(!editing)} variant="outline" className="px-4"><Edit2 className="w-4 h-4 mr-2" />Edit profile</Button>
                <Link to={createPageUrl('Settings')}><Button variant="outline" size="icon"><SettingsIcon className="w-4 h-4" /></Button></Link>
              </div>
            </div>
          </div>

          <div className="flex gap-1 overflow-x-auto border-b border-gray-200 dark:border-gray-700">
            <button onClick={() => setActiveTab('posts')} className={`px-4 py-[15px] text-[15px] font-medium whitespace-nowrap ${activeTab === 'posts' ? 'text-blue-600 border-b-[3px] border-blue-600' : 'text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-t'}`}>Posts</button>
            <button onClick={() => setActiveTab('about')} className={`px-4 py-[15px] text-[15px] font-medium whitespace-nowrap ${activeTab === 'about' ? 'text-blue-600 border-b-[3px] border-blue-600' : 'text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-t'}`}>About</button>
            <button onClick={() => setActiveTab('followers')} className={`px-4 py-[15px] text-[15px] font-medium whitespace-nowrap ${activeTab === 'followers' ? 'text-blue-600 border-b-[3px] border-blue-600' : 'text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-t'}`}>Friends</button>
            <button onClick={() => setActiveTab('photos')} className={`px-4 py-[15px] text-[15px] font-medium whitespace-nowrap ${activeTab === 'photos' ? 'text-blue-600 border-b-[3px] border-blue-600' : 'text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-t'}`}>Photos</button>
            <button onClick={() => setActiveTab('videos')} className={`px-4 py-[15px] text-[15px] font-medium whitespace-nowrap ${activeTab === 'videos' ? 'text-blue-600 border-b-[3px] border-blue-600' : 'text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-t'}`}>Videos</button>
            <button className="px-4 py-[15px] text-[15px] font-medium text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-t whitespace-nowrap">Check-ins</button>
            <button className="px-4 py-[15px] text-[15px] font-medium text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-t whitespace-nowrap">Sports</button>
            <button className="px-4 py-[15px] text-[15px] font-medium text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-t whitespace-nowrap flex items-center gap-1">More <ChevronDown className="w-4 h-4" /></button>
          </div>
        </div>
      </div>

      <div className="max-w-[1252px] mx-auto px-4 grid grid-cols-1 lg:grid-cols-5 gap-4 mt-4 pb-8">
        <div className="lg:col-span-2 space-y-4">
          <Card className="p-4 shadow-sm">
            <h3 className="text-xl font-bold mb-4">Intro</h3>
            {editing ? (
              <div className="space-y-3 md:space-y-4">
                <div><Label>Username (Email)</Label><Input value={currentUser.email} disabled className="mt-1 bg-gray-100 dark:bg-gray-800 cursor-not-allowed" /></div>
                <div><Label>Account Name</Label><Input value={formData.full_name} onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} placeholder="Your account name" className="mt-1" /></div>
                <div><Label>Display Name <span className="text-red-500">*</span></Label><p className="text-xs text-gray-500 mb-1">Cannot be an email address</p><Input value={formData.display_name} onChange={(e) => { const v = e.target.value; if (!v.includes('@')) setFormData({ ...formData, display_name: v }); }} placeholder="Your display name" className="mt-1" required /></div>
                <div><Label>Bio</Label><Textarea value={formData.bio} onChange={(e) => setFormData({ ...formData, bio: e.target.value })} placeholder="Tell us about yourself..." rows={3} className="mt-1" /></div>
                <div><Label>Profile Title <span className="text-xs text-gray-500">(e.g., Digital creator)</span></Label><Input value={formData.profile_title} onChange={(e) => setFormData({ ...formData, profile_title: e.target.value })} placeholder="Your profile category" className="mt-1" /></div>
                <div><Label>Job Title <span className="text-xs text-gray-500">(optional)</span></Label><Input value={formData.job_title} onChange={(e) => setFormData({ ...formData, job_title: e.target.value })} placeholder="Your job title" className="mt-1" /></div>
                <div><Label>Company <span className="text-xs text-gray-500">(optional)</span></Label><Input value={formData.company} onChange={(e) => setFormData({ ...formData, company: e.target.value })} placeholder="Your workplace" className="mt-1" /></div>
                <div><Label>Education <span className="text-xs text-gray-500">(optional)</span></Label><Input value={formData.education} onChange={(e) => setFormData({ ...formData, education: e.target.value })} placeholder="School or University" className="mt-1" /></div>
                <div><Label>Hometown <span className="text-xs text-gray-500">(optional)</span></Label><Input value={formData.hometown} onChange={(e) => setFormData({ ...formData, hometown: e.target.value })} placeholder="Where you're from" className="mt-1" /></div>
                <div><Label>Current Location</Label><Input value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} placeholder="City, Country" className="mt-1" /></div>
                <div><Label>Relationship Status <span className="text-xs text-gray-500">(optional)</span></Label><Select value={formData.relationship_status} onValueChange={(v) => setFormData({ ...formData, relationship_status: v })}><SelectTrigger className="mt-1"><SelectValue placeholder="Select status" /></SelectTrigger><SelectContent><SelectItem value="single">Single</SelectItem><SelectItem value="in_relationship">In a relationship</SelectItem><SelectItem value="married">Married</SelectItem><SelectItem value="divorced">Divorced</SelectItem><SelectItem value="widowed">Widowed</SelectItem></SelectContent></Select></div>
                <div><Label>Website <span className="text-xs text-gray-500">(optional)</span></Label><Input value={formData.website} onChange={(e) => setFormData({ ...formData, website: e.target.value })} placeholder="https://..." className="mt-1" /></div>
                <div><Label>Phone <span className="text-xs text-gray-500">(optional)</span></Label><Input value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} placeholder="Your phone number" className="mt-1" /></div>
                <div><Label>Date of Birth</Label><Input type="date" value={formData.date_of_birth} onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })} className="mt-1" /></div>
                <div><Label>Gender</Label><Select value={formData.gender} onValueChange={(v) => setFormData({ ...formData, gender: v })}><SelectTrigger className="mt-1"><SelectValue placeholder="Select gender" /></SelectTrigger><SelectContent><SelectItem value="female">Female</SelectItem><SelectItem value="male">Male</SelectItem><SelectItem value="custom">Custom</SelectItem><SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem></SelectContent></Select></div>
                <Button onClick={handleSave} className="w-full bg-blue-600 hover:bg-blue-700"><Save className="w-4 h-4 mr-2" />Save Changes</Button>
              </div>
            ) : (
              <div className="space-y-4">
                {currentUser.profile_title && <div className="text-[15px] text-gray-700 dark:text-gray-300"><span className="font-semibold">Profile</span> · {currentUser.profile_title}</div>}
                {currentUser.bio && <p className="text-[15px] text-gray-700 dark:text-gray-300">{currentUser.bio}</p>}
                {(currentUser.job_title || currentUser.company) && <div className="flex items-start gap-3"><Briefcase className="w-4 h-4 text-gray-500 mt-1 flex-shrink-0" /><div className="text-[15px] text-gray-700 dark:text-gray-300">{currentUser.job_title && <span>Works as <strong>{currentUser.job_title}</strong></span>}{currentUser.job_title && currentUser.company && <span> at </span>}{currentUser.company && <strong>{currentUser.company}</strong>}</div></div>}
                {currentUser.education && <div className="flex items-start gap-3"><GraduationCap className="w-4 h-4 text-gray-500 mt-1 flex-shrink-0" /><div className="text-[15px] text-gray-700 dark:text-gray-300">Studied at <strong>{currentUser.education}</strong></div></div>}
                {(currentUser.location || currentUser.hometown) && <div className="space-y-2">{currentUser.location && <div className="flex items-start gap-3"><HomeIcon className="w-4 h-4 text-gray-500 mt-1 flex-shrink-0" /><div className="text-[15px] text-gray-700 dark:text-gray-300">Lives in <strong>{currentUser.location}</strong></div></div>}{currentUser.hometown && <div className="flex items-start gap-3"><MapPin className="w-4 h-4 text-gray-500 mt-1 flex-shrink-0" /><div className="text-[15px] text-gray-700 dark:text-gray-300">From <strong>{currentUser.hometown}</strong></div></div>}</div>}
                {currentUser.relationship_status && <div className="flex items-start gap-3"><Heart className="w-4 h-4 text-gray-500 mt-1 flex-shrink-0" /><div className="text-[15px] text-gray-700 dark:text-gray-300 capitalize">{currentUser.relationship_status.replace(/_/g, ' ')}</div></div>}
                {currentUser.website && <div className="flex items-start gap-3"><LinkIcon className="w-4 h-4 text-gray-500 mt-1 flex-shrink-0" /><a href={currentUser.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline text-[15px]">{currentUser.website}</a></div>}
                {!currentUser.bio && !currentUser.profile_title && !currentUser.job_title && !currentUser.company && !currentUser.education && !currentUser.location && !currentUser.hometown && !currentUser.relationship_status && !currentUser.website && <div className="text-center py-4"><Button variant="outline" className="w-full" onClick={() => setEditing(true)}>Add profile info</Button></div>}
              </div>
            )}
          </Card>

          <Card className="p-4 shadow-sm">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Account Management</h3>
            <div className="space-y-2">
              <Link to={createPageUrl('Settings')}><div className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 p-3 rounded-lg transition-colors"><div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center"><SettingsIcon className="w-5 h-5 text-blue-600" /></div><div className="flex-1"><p className="font-medium text-gray-900 dark:text-white">Settings & Privacy</p><p className="text-xs text-gray-500">Manage your account</p></div></div></Link>
              <Link to={createPageUrl('Settings') + '#account'}><div className="flex items-center gap-3 cursor-pointer hover:bg-red-50 dark:hover:bg-red-900/10 p-3 rounded-lg transition-colors border-l-2 border-red-500"><div className="w-10 h-10 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center"><Trash2 className="w-5 h-5 text-red-600" /></div><div className="flex-1"><p className="font-medium text-red-600 dark:text-red-400">Delete Account</p><p className="text-xs text-gray-500">Permanently remove your data</p></div></div></Link>
            </div>
          </Card>

          <Card className="p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3"><h3 className="text-xl font-bold">Photos</h3><button onClick={() => setActiveTab('photos')} className="text-blue-600 hover:underline text-[15px] font-medium">See all photos</button></div>
            {userPhotos.length === 0 ? <div className="text-center py-8 text-gray-500">No photos yet</div> : <div className="grid grid-cols-3 gap-2">{userPhotos.slice(0, 9).map((photo, idx) => <div key={idx} className="aspect-square rounded-lg overflow-hidden cursor-pointer hover:opacity-90 transition-opacity"><img src={photo.url} alt="" className="w-full h-full object-cover" /></div>)}</div>}
          </Card>

          <Card className="p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3"><h3 className="text-xl font-bold">People You May Know</h3><Link to={createPageUrl('PeopleYouMayKnow')}><button className="text-blue-600 hover:underline text-[15px] font-medium">See all</button></Link></div>
            <PeopleYouMayKnowProfile currentUser={currentUser} limit={3} />
          </Card>
        </div>

        <div className="lg:col-span-3 space-y-4">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsContent value="username" className="space-y-4">
              <Card className="p-6">
                <h2 className="text-2xl font-bold mb-6">User Name</h2>
                <div className="space-y-4">
                  <div><Label>Your Display Name</Label><p className="text-2xl font-bold text-gray-900 dark:text-white mt-2">{currentUser.full_name || 'Not set'}</p><p className="text-sm text-gray-500 mt-2">This is your public-facing name on KLIQ365</p></div>
                  {editing && <div className="space-y-3 pt-4 border-t"><div><Label>Edit Display Name</Label><Input type="text" placeholder="Enter your display name" value={formData.full_name} onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} className="w-full mt-2" /></div><div className="flex gap-2"><Button onClick={handleSave} className="bg-blue-600 hover:bg-blue-700">Save Name</Button><Button onClick={() => setEditing(false)} variant="outline">Cancel</Button></div></div>}
                  {!editing && <Button onClick={() => setEditing(true)} variant="outline" className="w-full">Edit Name</Button>}
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="posts" className="space-y-4">
              <Card className="p-4 shadow-sm"><div className="flex items-center justify-between"><h2 className="text-xl font-bold">Posts</h2><Button variant="outline" size="sm" className="text-gray-700"><Filter className="w-4 h-4 mr-2" />Filters</Button></div></Card>
              {posts.length === 0 && <Card className="p-20 text-center shadow-sm"><h3 className="text-[17px] font-semibold text-gray-700 dark:text-gray-300 mb-2">No posts available</h3></Card>}
              {posts.map((post) => <PostCard key={post.id} post={post} onUpdate={refetchPosts} />)}
            </TabsContent>

            <TabsContent value="about">
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                <div className="lg:col-span-2">
                  <Card className="shadow-sm">
                    <div className="p-4 border-b border-gray-200 dark:border-gray-700"><h3 className="text-lg font-bold text-gray-900 dark:text-white">About</h3></div>
                    <div className="p-0">
                      <button className="w-full text-left px-4 py-3 rounded-none bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-medium hover:bg-blue-100 dark:hover:bg-blue-900/30 border-l-4 border-blue-600">Overview</button>
                      <button className="w-full text-left px-4 py-3 rounded-none text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">Work and education</button>
                      <button className="w-full text-left px-4 py-3 rounded-none text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors border-t border-gray-200 dark:border-gray-700">Places lived</button>
                      <button className="w-full text-left px-4 py-3 rounded-none text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors border-t border-gray-200 dark:border-gray-700">Contact and basic info</button>
                      <button className="w-full text-left px-4 py-3 rounded-none text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors border-t border-gray-200 dark:border-gray-700">Details about you</button>
                    </div>
                  </Card>
                </div>
                <div className="lg:col-span-3 space-y-3">
                  {currentUser.job_title && <Card className="p-4 shadow-sm"><div className="flex items-start justify-between gap-3"><div className="flex items-start gap-3 flex-1"><Briefcase className="w-5 h-5 text-gray-600 mt-0.5 flex-shrink-0" /><div><p className="text-[15px] text-gray-900 dark:text-white">{currentUser.job_title}{currentUser.company && <><br /><span className="text-sm text-gray-600 dark:text-gray-400">{currentUser.company}</span></>}</p></div></div><Button variant="ghost" size="icon" className="h-8 w-8"><Phone className="w-4 h-4 text-gray-600" /></Button></div></Card>}
                  {currentUser.education && <Card className="p-4 shadow-sm"><div className="flex items-start justify-between gap-3"><div className="flex items-start gap-3 flex-1"><GraduationCap className="w-5 h-5 text-gray-600 mt-0.5 flex-shrink-0" /><p className="text-[15px] text-gray-900 dark:text-white">Studied <strong>{currentUser.education}</strong></p></div><Button variant="ghost" size="icon" className="h-8 w-8"><Phone className="w-4 h-4 text-gray-600" /></Button></div></Card>}
                  {currentUser.location && <Card className="p-4 shadow-sm"><div className="flex items-start justify-between gap-3"><div className="flex items-start gap-3 flex-1"><HomeIcon className="w-5 h-5 text-gray-600 mt-0.5 flex-shrink-0" /><p className="text-[15px] text-gray-900 dark:text-white">Lives in <strong>{currentUser.location}</strong></p></div><Button variant="ghost" size="icon" className="h-8 w-8"><Phone className="w-4 h-4 text-gray-600" /></Button></div></Card>}
                  {currentUser.hometown && <Card className="p-4 shadow-sm"><div className="flex items-start justify-between gap-3"><div className="flex items-start gap-3 flex-1"><MapPin className="w-5 h-5 text-gray-600 mt-0.5 flex-shrink-0" /><p className="text-[15px] text-gray-900 dark:text-white">From <strong>{currentUser.hometown}</strong></p></div><Button variant="ghost" size="icon" className="h-8 w-8"><Phone className="w-4 h-4 text-gray-600" /></Button></div></Card>}
                  {currentUser.relationship_status && <Card className="p-4 shadow-sm"><div className="flex items-start justify-between gap-3"><div className="flex items-start gap-3 flex-1"><Heart className="w-5 h-5 text-gray-600 mt-0.5 flex-shrink-0" /><p className="text-[15px] text-gray-900 dark:text-white capitalize">{currentUser.relationship_status.replace(/_/g, ' ')}</p></div><Button variant="ghost" size="icon" className="h-8 w-8"><Phone className="w-4 h-4 text-gray-600" /></Button></div></Card>}
                  {currentUser.phone && <Card className="p-4 shadow-sm"><div className="flex items-start justify-between gap-3"><div className="flex items-start gap-3 flex-1"><Phone className="w-5 h-5 text-gray-600 mt-0.5 flex-shrink-0" /><div><p className="text-[15px] text-gray-900 dark:text-white">{currentUser.phone}</p><p className="text-xs text-gray-600 dark:text-gray-400">Mobile</p></div></div><Button variant="ghost" size="icon" className="h-8 w-8"><Phone className="w-4 h-4 text-gray-600" /></Button></div></Card>}
                  {currentUser.website && <Card className="p-4 shadow-sm"><div className="flex items-start justify-between gap-3"><div className="flex items-start gap-3 flex-1"><LinkIcon className="w-5 h-5 text-gray-600 mt-0.5 flex-shrink-0" /><a href={currentUser.website} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline text-[15px]">{currentUser.website}</a></div><Button variant="ghost" size="icon" className="h-8 w-8"><Phone className="w-4 h-4 text-gray-600" /></Button></div></Card>}
                  {currentUser.email && <Card className="p-4 shadow-sm"><div className="flex items-start justify-between gap-3"><div className="flex items-start gap-3 flex-1"><Mail className="w-5 h-5 text-gray-600 mt-0.5 flex-shrink-0" /><p className="text-[15px] text-gray-900 dark:text-white">{currentUser.email}</p></div><Button variant="ghost" size="icon" className="h-8 w-8"><Phone className="w-4 h-4 text-gray-600" /></Button></div></Card>}
                  {currentUser.date_of_birth && <Card className="p-4 shadow-sm"><div className="flex items-start justify-between gap-3"><div className="flex items-start gap-3 flex-1"><Calendar className="w-5 h-5 text-gray-600 mt-0.5 flex-shrink-0" /><p className="text-[15px] text-gray-900 dark:text-white">Born on <strong>{format(new Date(currentUser.date_of_birth), 'MMMM d, yyyy')}</strong></p></div><Button variant="ghost" size="icon" className="h-8 w-8"><Phone className="w-4 h-4 text-gray-600" /></Button></div></Card>}
                  {currentUser.gender && <Card className="p-4 shadow-sm"><div className="flex items-start justify-between gap-3"><div className="flex items-start gap-3 flex-1"><div className="w-5 h-5 mt-0.5" /><div><p className="text-xs text-gray-600 dark:text-gray-400">Gender</p><p className="text-[15px] text-gray-900 dark:text-white capitalize">{currentUser.gender.replace('_', ' ')}</p></div></div><Button variant="ghost" size="icon" className="h-8 w-8"><Phone className="w-4 h-4 text-gray-600" /></Button></div></Card>}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="photos" className="space-y-4">
              <Card className="p-6">
                <div className="flex items-center justify-between mb-6"><h2 className="text-2xl font-bold">Photos</h2><label className="cursor-pointer"><input type="file" multiple accept=".jpg,.jpeg,.gif,.png,.mp4,.avi,image/jpeg,image/gif,image/png,video/mp4,video/x-msvideo" capture={false} onChange={handleMediaUpload} className="hidden" disabled={uploadingMedia} /><Button className="text-blue-600 hover:text-blue-700" variant="ghost" disabled={uploadingMedia} onClick={(e) => { e.preventDefault(); e.currentTarget.previousElementSibling?.click(); }}>{uploadingMedia ? 'Uploading...' : 'Add photos/video'}</Button></label></div>
                <div className="flex gap-4 border-b mb-6">
                  <button onClick={() => setPhotoSubTab('your-photos')} className={`pb-3 px-2 font-semibold ${photoSubTab === 'your-photos' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-600 hover:bg-gray-100'}`}>Your photos</button>
                  <button onClick={() => setPhotoSubTab('photos-of-you')} className={`pb-3 px-2 font-semibold ${photoSubTab === 'photos-of-you' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-600 hover:bg-gray-100'}`}>Photos of You</button>
                  <button onClick={() => setPhotoSubTab('albums')} className={`pb-3 px-2 font-semibold ${photoSubTab === 'albums' ? 'text-blue-600 border-b-2 border-blue-600' : 'text-gray-600 hover:bg-gray-100'}`}>Albums</button>
                </div>
                {photoSubTab === 'your-photos' && (userPhotos.length === 0 ? <div className="text-center py-12"><p className="text-gray-500">No photos yet</p></div> : <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">{userPhotos.map((photo, idx) => <div key={idx} className="aspect-square relative group cursor-pointer overflow-hidden rounded-lg"><img src={photo.url} alt="User photo" className="w-full h-full object-cover group-hover:opacity-90 transition-opacity" /></div>)}</div>)}
                {photoSubTab === 'photos-of-you' && <div className="text-center py-12"><p className="text-gray-500">No photos of you yet</p></div>}
                {photoSubTab === 'albums' && <div className="text-center py-12"><p className="text-gray-500">No albums yet</p></div>}
              </Card>
            </TabsContent>

            <TabsContent value="followers" className="space-y-4">
              <Card className="p-6">
                <h2 className="text-2xl font-bold mb-6">Followers</h2>
                {followersCount === 0 ? <div className="text-center py-12"><UsersIcon className="w-12 h-12 mx-auto mb-4 text-gray-400" /><p className="text-gray-500">No followers yet</p></div> : <div className="grid grid-cols-1 gap-4">{followers.map(follower => <div key={follower.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg"><div className="flex items-center gap-3">{follower.profile_photo_url ? <img src={follower.profile_photo_url} alt={follower.full_name} className="w-12 h-12 rounded-full object-cover" /> : <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">{follower.full_name?.charAt(0).toUpperCase()}</div>}<div><p className="font-semibold text-gray-900 dark:text-white">{follower.full_name}</p><p className="text-sm text-gray-500">{follower.email}</p></div></div></div>)}</div>}
              </Card>
            </TabsContent>

            <TabsContent value="following" className="space-y-4">
              <Card className="p-6">
                <h2 className="text-2xl font-bold mb-6">Following</h2>
                {followingCount === 0 ? <div className="text-center py-12"><UsersIcon className="w-12 h-12 mx-auto mb-4 text-gray-400" /><p className="text-gray-500">Not following anyone yet</p></div> : <div className="grid grid-cols-1 gap-4">{following.map(followedUser => <div key={followedUser.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-800 rounded-lg"><div className="flex items-center gap-3">{followedUser.profile_photo_url ? <img src={followedUser.profile_photo_url} alt={followedUser.full_name} className="w-12 h-12 rounded-full object-cover" /> : <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">{followedUser.full_name?.charAt(0).toUpperCase()}</div>}<div><p className="font-semibold text-gray-900 dark:text-white">{followedUser.full_name}</p><p className="text-sm text-gray-500">{followedUser.email}</p></div></div></div>)}</div>}
              </Card>
            </TabsContent>

            <TabsContent value="videos"><Card className="p-12 text-center"><p className="text-gray-500">No videos yet</p></Card></TabsContent>
          </Tabs>
        </div>
      </div>

      {showCreatePost && <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"><div className="bg-white dark:bg-gray-800 rounded-lg max-w-lg w-full"><CreatePost onClose={() => { setShowCreatePost(false); refetchPosts(); }} /></div></div>}

      <ImageCropDialog open={cropDialogOpen} onClose={() => { setCropDialogOpen(false); setImageToCrop(null); setCropType(null); }} image={imageToCrop} onCropComplete={handleCropComplete} aspectRatio={cropType === 'cover' ? 16 / 9 : 1} title={cropType === 'cover' ? 'Crop Cover Photo' : 'Crop Profile Photo'} />

      <AvatarSelector open={avatarSelectorOpen} onClose={() => setAvatarSelectorOpen(false)} onSelectAvatar={handleAvatarSelect} onUploadCustom={handleProfilePhotoSelect} />
    </div>
  );
}
