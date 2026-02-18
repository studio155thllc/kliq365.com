/**
 * Members (Friends) page – Base44 removed, pluggable API.
 * Copy into your app (e.g. src/pages/Members.jsx) and pass API props from your auth/backend.
 *
 * Props:
 *   user              - Current user object (or from getCurrentUser).
 *   getCurrentUser    - () => Promise<user>
 *   getMembers        - () => Promise<User[]>  (list all members/users for discovery)
 *   onFollow          - (userEmail, userId?) => Promise<void>  (create follow/friend request)
 *   getFriendRequests - optional: { received: () => Promise<User[]>, sent: () => Promise<User[]> }
 *                       If not provided, received/sent panels use getMembers() and slice (demo).
 */
import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, UserPlus, Mail, MapPin, Loader2, Home, ChevronRight, Gift, List, Settings, X } from 'lucide-react';
import usePullToRefresh from '../components/hooks/usePullToRefresh';
import PullToRefreshIndicator from '../components/mobile/PullToRefreshIndicator';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Link } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { Badge } from '@/components/ui/badge';

export default function Members({
  user: userProp,
  getCurrentUser,
  getMembers,
  onFollow,
  getFriendRequests,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [currentUser, setCurrentUser] = useState(userProp ?? null);
  const [showDots, setShowDots] = useState(true);
  const [showFriendRequests, setShowFriendRequests] = useState(false);
  const [requestTab, setRequestTab] = useState('received');
  const [hiddenRequests, setHiddenRequests] = useState([]);

  useEffect(() => {
    if (userProp) {
      setCurrentUser(userProp);
      return;
    }
    const load = getCurrentUser ?? (() => Promise.resolve(null));
    load().then(setCurrentUser).catch(() => setCurrentUser(null));
  }, [userProp, getCurrentUser]);

  const { data: users = [], isLoading, refetch } = useQuery({
    queryKey: ['members'],
    queryFn: async () => {
      if (!getMembers) return [];
      return getMembers();
    },
    enabled: !!getMembers,
  });

  const { pullDistance, isRefreshing } = usePullToRefresh(refetch, 'members-container');

  const handleFollow = async (userEmail, userId) => {
    if (!currentUser) return;
    try {
      if (onFollow) await onFollow(userEmail, userId);
      if (userId) setHiddenRequests((prev) => [...prev, userId]);
    } catch (error) {
      console.error('Error following user', error);
    }
  };

  const handleDeleteRequest = (userId) => {
    setHiddenRequests((prev) => [...prev, userId]);
  };

  const handleCancelRequest = (userId) => {
    setHiddenRequests((prev) => [...prev, userId]);
  };

  const filteredUsers = users.filter((user) => {
    const q = searchQuery.toLowerCase();
    return (
      user.full_name?.toLowerCase().includes(q) ||
      user.email?.toLowerCase().includes(q)
    );
  });

  const { data: receivedFromApi = [] } = useQuery({
    queryKey: ['friend-requests-received'],
    queryFn: getFriendRequests?.received ?? (() => []),
    enabled: !!(getFriendRequests?.received && showFriendRequests && requestTab === 'received'),
  });
  const { data: sentFromApi = [] } = useQuery({
    queryKey: ['friend-requests-sent'],
    queryFn: getFriendRequests?.sent ?? (() => []),
    enabled: !!(getFriendRequests?.sent && showFriendRequests && requestTab === 'sent'),
  });

  const requestListReceived = getFriendRequests?.received
    ? (receivedFromApi || []).filter((u) => !hiddenRequests.includes(u.id))
    : users.slice(0, 8).filter((u) => !hiddenRequests.includes(u.id));
  const requestListSent = getFriendRequests?.sent
    ? (sentFromApi || []).filter((u) => !hiddenRequests.includes(u.id))
    : users.slice(0, 3).filter((u) => !hiddenRequests.includes(u.id));

  const receivedCount = getFriendRequests?.received ? (receivedFromApi || []).length : users.slice(0, 8).filter((u) => !hiddenRequests.includes(u.id)).length;
  const sentCount = getFriendRequests?.sent ? (sentFromApi || []).length : users.slice(0, 3).filter((u) => !hiddenRequests.includes(u.id)).length;

  return (
    <div id="members-container" className="grid grid-cols-1 lg:grid-cols-3 gap-4 w-full">
      <PullToRefreshIndicator pullDistance={pullDistance} isRefreshing={isRefreshing} />
      <div className="lg:col-span-2 space-y-4">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Link to={createPageUrl('Home')}>
              <Button variant="ghost" size="icon" className="rounded-full hover:bg-gray-100 dark:hover:bg-gray-800">
                <Home className="w-5 h-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Friends</h1>
              <p className="text-gray-600 dark:text-gray-400">Connect with your friends</p>
            </div>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="rounded-full">
                <Settings className="w-5 h-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80 p-4">
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Notification settings</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    You can manage how you are notified about Friends updates.
                  </p>
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="show-dots" className="text-sm font-medium">Show Dots</Label>
                  <Switch id="show-dots" checked={showDots} onCheckedChange={setShowDots} />
                </div>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          <Card className="p-4 hover:shadow-lg transition-shadow cursor-pointer group">
            <div
              onClick={() => setShowFriendRequests(!showFriendRequests)}
              className="flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                  <UserPlus className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">Friend Requests</h3>
                  <p className="text-sm text-gray-500">View pending requests</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-gray-600 transition-colors" />
            </div>
          </Card>

          <Card className="p-4 hover:shadow-lg transition-shadow cursor-pointer group">
            <Link to={createPageUrl('Home')} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                  <UserPlus className="w-6 h-6 text-indigo-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">Suggestions</h3>
                  <p className="text-sm text-gray-500">See who you may know</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-gray-600 transition-colors" />
            </Link>
          </Card>

          <Card className="p-4 hover:shadow-lg transition-shadow cursor-pointer group">
            <Link to={createPageUrl('Members')} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <UserPlus className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">All Friends</h3>
                  <p className="text-sm text-gray-500">View all your friends</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-gray-600 transition-colors" />
            </Link>
          </Card>

          <Card className="p-4 hover:shadow-lg transition-shadow cursor-pointer group">
            <Link to={createPageUrl('Home')} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-pink-100 dark:bg-pink-900/30 flex items-center justify-center">
                  <Gift className="w-6 h-6 text-pink-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">Birthdays</h3>
                  <p className="text-sm text-gray-500">Celebrate with friends</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-gray-600 transition-colors" />
            </Link>
          </Card>

          <Card className="p-4 hover:shadow-lg transition-shadow cursor-pointer group">
            <Link to={createPageUrl('Home')} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                  <List className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">Custom Lists</h3>
                  <p className="text-sm text-gray-500">Organize your friends</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-gray-600 transition-colors" />
            </Link>
          </Card>
        </div>

        {showFriendRequests && (
          <>
            <div
              className="fixed inset-0 bg-black/50 z-40"
              onClick={() => setShowFriendRequests(false)}
            />
            <div className="fixed top-0 left-0 h-full w-full md:w-[400px] bg-white dark:bg-gray-900 shadow-2xl z-50 overflow-y-auto">
              <div className="sticky top-0 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 p-4">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Friend Requests</h2>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowFriendRequests(false)}
                    className="rounded-full"
                  >
                    <X className="w-5 h-5" />
                  </Button>
                </div>

                <p className="text-base font-semibold text-gray-900 dark:text-white mb-1">
                  {requestTab === 'received'
                    ? `${receivedCount} friend requests`
                    : `${sentCount} requests sent`}
                </p>

                <button
                  onClick={() => setRequestTab(requestTab === 'received' ? 'sent' : 'received')}
                  className="text-blue-600 hover:underline text-sm font-medium"
                >
                  {requestTab === 'received'
                    ? `View sent requests (${sentCount})`
                    : `View received requests (${receivedCount})`}
                </button>
              </div>

              <div className="p-4 space-y-3">
                {requestTab === 'received' &&
                  requestListReceived.map((user) => {
                    const yearJoined = user.created_date ? new Date(user.created_date).getFullYear() : '—';
                    const mutualFriends = Math.floor(Math.random() * 20);
                    return (
                      <div key={user.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors rounded-lg">
                        <div className="flex gap-3">
                          <Link to={createPageUrl('UserProfile') + `?id=${user.id}`}>
                            {(user.profile_photo || user.profile_photo_url) ? (
                              <img
                                src={user.profile_photo || user.profile_photo_url}
                                alt={user.full_name}
                                className="w-20 h-20 rounded-full object-cover hover:opacity-80 transition-opacity"
                              />
                            ) : (
                              <div className="w-20 h-20 rounded-full bg-transparent border-2 border-gray-300 dark:border-gray-600 flex items-center justify-center text-gray-700 dark:text-gray-300 text-2xl font-bold hover:opacity-80 transition-opacity">
                                {user.full_name?.charAt(0).toUpperCase()}
                              </div>
                            )}
                          </Link>
                          <div className="flex-1">
                            <Link to={createPageUrl('UserProfile') + `?id=${user.id}`}>
                              <h3 className="font-semibold text-gray-900 dark:text-white hover:underline">
                                {user.full_name}
                              </h3>
                            </Link>
                            <p className="text-xs text-gray-500 mb-1">{mutualFriends} mutual friends</p>
                            <p className="text-xs text-gray-500 mb-3">Joined {yearJoined}</p>
                            <div className="flex gap-2">
                              <Button
                                onClick={() => handleFollow(user.email, user.id)}
                                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-sm py-1 h-9"
                              >
                                Confirm
                              </Button>
                              <Button
                                variant="outline"
                                className="flex-1 text-sm py-1 h-9"
                                onClick={() => handleDeleteRequest(user.id)}
                              >
                                Delete
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                {requestTab === 'sent' &&
                  requestListSent.map((user) => {
                    const yearJoined = user.created_date ? new Date(user.created_date).getFullYear() : '—';
                    return (
                      <div key={user.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors rounded-lg">
                        <div className="flex gap-3">
                          <Link to={createPageUrl('UserProfile') + `?id=${user.id}`}>
                            {(user.profile_photo || user.profile_photo_url) ? (
                              <img
                                src={user.profile_photo || user.profile_photo_url}
                                alt={user.full_name}
                                className="w-16 h-16 rounded-full object-cover hover:opacity-80 transition-opacity"
                              />
                            ) : (
                              <div className="w-16 h-16 rounded-full bg-transparent border-2 border-gray-300 dark:border-gray-600 flex items-center justify-center text-gray-700 dark:text-gray-300 text-xl font-bold hover:opacity-80 transition-opacity">
                                {user.full_name?.charAt(0).toUpperCase()}
                              </div>
                            )}
                          </Link>
                          <div className="flex-1">
                            <Link to={createPageUrl('UserProfile') + `?id=${user.id}`}>
                              <h3 className="font-semibold text-gray-900 dark:text-white hover:underline">
                                {user.full_name}
                              </h3>
                            </Link>
                            <p className="text-xs text-gray-500 mb-3">Joined {yearJoined}</p>
                            <Button
                              variant="outline"
                              className="w-full text-sm py-1 h-9"
                              onClick={() => handleCancelRequest(user.id)}
                            >
                              Cancel Request
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          </>
        )}

        <Card className="p-4 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <Input
              placeholder="Search friends..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </Card>

        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">New Friends</h2>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {[...users]
              .sort((a, b) => new Date(b.created_date || 0) - new Date(a.created_date || 0))
              .slice(0, 10)
              .map((user) => (
                <Link key={user.id} to={createPageUrl('UserProfile') + `?id=${user.id}`}>
                  <div className="flex flex-col items-center min-w-[80px]">
                    {(user.profile_photo || user.profile_photo_url) ? (
                      <img
                        src={user.profile_photo || user.profile_photo_url}
                        alt={user.full_name}
                        className="w-16 h-16 rounded-full object-cover hover:opacity-80 transition-opacity mb-1"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-transparent border-2 border-gray-300 dark:border-gray-600 flex items-center justify-center text-gray-700 dark:text-gray-300 text-xl font-bold hover:opacity-80 transition-opacity mb-1">
                        {user.full_name?.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <span className="text-xs text-black dark:text-white text-center truncate max-w-[80px]">
                      {user.full_name}
                    </span>
                  </div>
                </Link>
              ))}
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredUsers.map((user) => (
              <Card key={user.id} className="p-6 hover:shadow-lg transition-shadow">
                <div className="flex flex-col items-center text-center">
                  <Link to={createPageUrl('UserProfile') + `?id=${user.id}`}>
                    {(user.profile_photo || user.profile_photo_url) ? (
                      <img
                        src={user.profile_photo || user.profile_photo_url}
                        alt={user.full_name}
                        className="w-20 h-20 rounded-full object-cover mb-4 cursor-pointer hover:opacity-80 transition-opacity"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-full bg-transparent border-2 border-gray-300 dark:border-gray-600 flex items-center justify-center text-gray-700 dark:text-gray-300 text-2xl font-bold mb-4 cursor-pointer hover:opacity-80 transition-opacity">
                        {user.full_name?.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </Link>
                  <Link to={createPageUrl('UserProfile') + `?id=${user.id}`}>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1 hover:text-blue-600 cursor-pointer">
                      {user.full_name}
                    </h3>
                  </Link>
                  <div className="flex items-center gap-1 text-sm text-gray-500 mb-1">
                    <Mail className="w-3 h-3" />
                    <span className="truncate max-w-[200px]">{user.email}</span>
                  </div>
                  {user.location && (
                    <div className="flex items-center gap-1 text-sm text-gray-500 mb-3">
                      <MapPin className="w-3 h-3" />
                      <span>{user.location}</span>
                    </div>
                  )}
                  {user.bio && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 line-clamp-2">
                      {user.bio}
                    </p>
                  )}
                  {currentUser && user.email !== currentUser.email && (
                    <Button
                      onClick={() => handleFollow(user.email, user.id)}
                      className="w-full bg-[#0066FF] hover:bg-[#0052CC]"
                    >
                      <UserPlus className="w-4 h-4 mr-2" />
                      Connect
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <div className="hidden lg:block">
        <div className="sticky top-24 space-y-4">
          <Card className="p-4">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-3">People You May Know</h3>
            <div className="space-y-3">
              {users.slice(0, 5).map((user) => (
                <div key={user.id} className="flex items-center gap-3">
                  <Link to={createPageUrl('UserProfile') + `?id=${user.id}`}>
                    {(user.profile_photo || user.profile_photo_url) ? (
                      <img
                        src={user.profile_photo || user.profile_photo_url}
                        alt={user.full_name}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-medium">
                        {user.full_name?.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </Link>
                  <div className="flex-1 min-w-0">
                    <Link to={createPageUrl('UserProfile') + `?id=${user.id}`}>
                      <p className="font-medium text-sm truncate text-gray-900 dark:text-white hover:underline">
                        {user.full_name}
                      </p>
                    </Link>
                    <p className="text-xs text-gray-500">{Math.floor(Math.random() * 10)} mutual friends</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-blue-500 border-blue-500 hover:bg-blue-50"
                    onClick={() => handleFollow(user.email, user.id)}
                  >
                    <UserPlus className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-gray-900 dark:text-white">Friend Requests</h3>
              <Badge variant="secondary">{receivedCount}</Badge>
            </div>
            <Button variant="outline" className="w-full" onClick={() => setShowFriendRequests(true)}>
              View All Requests
            </Button>
          </Card>

          <Card className="p-4">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
              <Gift className="w-4 h-4 text-pink-600" />
              Birthdays Today
            </h3>
            <p className="text-sm text-gray-500">No birthdays today</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
