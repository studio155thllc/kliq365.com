import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSyncStore } from '@/store/syncStore';
import { getUsersFromDb } from '@/data';
import { seedUsers } from '@/data/seedUsers';
import { fetchUserEntities } from '@/api/base44Users';
import { Download, Database, Users, Image, FileText, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function AdminExport() {
  const [exporting, setExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState(null);

  const user = useSyncStore((state) => state.user);
  const storePosts = useSyncStore((state) => state.posts) || [];
  const base44Posts = useSyncStore((state) => state.base44Posts) || [];
  const stories = useSyncStore((state) => state.stories) || [];

  // Admin check: current user must be admin (from seed or explicit role)
  const isAdmin =
    user?.role === 'admin' ||
    seedUsers.some(
      (u) => u.username === user?.username && u.role === 'admin'
    );

  const handleExport = async () => {
    try {
      setExporting(true);
      setExportStatus('Exporting data...');

      let usersExport = [];
      try {
        const base44Data = await fetchUserEntities();
        if (base44Data?.users?.length) {
          usersExport = [...base44Data.users];
          setExportStatus('Fetched users from Base44, merging...');
        }
      } catch (_) {
        // Base44 not configured or offline – use local data
      }
      if (usersExport.length === 0) {
        usersExport = await getUsersFromDb();
      }
      const currentUserProfile = user
        ? {
            id: user.id,
            username: user.username,
            name: user.name,
            displayName: user.name,
            email: user.email,
            avatar: user.avatar,
            bio: user.bio,
            location: user.location,
            website: user.website,
            coverPhoto: user.coverPhoto,
            coverPhotoUrl: user.coverPhoto,
            role: user.role || seedUsers.find((u) => u.username === user.username)?.role || 'user',
          }
        : null;
      if (currentUserProfile && !usersExport.some((u) => u.username === currentUserProfile.username)) {
        usersExport.push(currentUserProfile);
      }

      const postsExport = [
        ...base44Posts.map((p) => ({ source: 'base44', ...p })),
        ...storePosts.map((p) => ({ source: 'local', ...p })),
      ];

      const exportData = {
        exportedAt: new Date().toISOString(),
        users: usersExport,
        posts: postsExport,
        stories,
        metadata: {
          userCount: usersExport.length,
          postCount: postsExport.length,
          storyCount: stories.length,
        },
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: 'application/json',
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kliq365-export-${Date.now()}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();

      setExportStatus('Export complete!');
    } catch (error) {
      setExportStatus(`Error: ${error?.message || 'Export failed'}`);
    } finally {
      setExporting(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 dark:bg-[#0a0a0f]">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>
              Only admins can access this page
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link to="/">
              <Button variant="outline" className="w-full">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Home
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 dark:bg-[#0a0a0f] dark:text-slate-100">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8 flex items-center gap-4">
          <Link to="/">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
              Data Export
            </h1>
            <p className="text-slate-600 dark:text-slate-400 mt-2">
              Export all platform data for migration or backup
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5" />
              Full Platform Export
            </CardTitle>
            <CardDescription>
              Downloads a JSON file containing all users, posts, and stories
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-3 gap-4">
              <div className="flex items-center gap-3 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <Users className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                <div>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Users
                  </p>
                  <p className="text-lg font-semibold">All Profiles</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg">
                <FileText className="w-8 h-8 text-purple-600 dark:text-purple-400" />
                <div>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Posts
                  </p>
                  <p className="text-lg font-semibold">All Content</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-4 bg-pink-50 dark:bg-pink-900/20 rounded-lg">
                <Image className="w-8 h-8 text-pink-600 dark:text-pink-400" />
                <div>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Stories
                  </p>
                  <p className="text-lg font-semibold">All Media</p>
                </div>
              </div>
            </div>

            <div className="border-t pt-6 dark:border-slate-700">
              <Button
                onClick={handleExport}
                disabled={exporting}
                className="w-full bg-indigo-600 hover:bg-indigo-700"
                size="lg"
              >
                {exporting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Exporting...
                  </>
                ) : (
                  <>
                    <Download className="w-5 h-5 mr-2" />
                    Download Export File
                  </>
                )}
              </Button>
              {exportStatus && (
                <p
                  className={`text-sm mt-3 text-center ${
                    exportStatus.includes('Error')
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-green-600 dark:text-green-400'
                  }`}
                >
                  {exportStatus}
                </p>
              )}
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg text-sm text-slate-600 dark:text-slate-400">
              <p className="font-semibold mb-2">Export includes:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>User profiles with emails, names, profile pictures, and dates</li>
                <li>All posts (Base44 + local) with content, images, videos, and reactions</li>
                <li>All stories with media URLs and view counts</li>
                <li>Timestamps and metadata for migration</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
