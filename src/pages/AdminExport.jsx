import { useState } from 'react';
import { apiClient } from '@/api/standaloneClient';
import { useQuery } from '@tanstack/react-query';
import { Download, Database, Users, Image, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function AdminExport() {
    const [exporting, setExporting] = useState(false);
    const [exportStatus, setExportStatus] = useState(null);

    const { data: user } = useQuery({
        queryKey: ['user'],
        queryFn: () => apiClient.auth.me()
    });

    const handleExport = async () => {
        try {
            setExporting(true);
            setExportStatus('Exporting data...');

            // Export users via backend API (no vendor dependency)
            const data = await apiClient.functions.invoke('exportUsers');
            
            // Create download
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `kliq365-export-${Date.now()}.json`;
            a.style.display = 'none';
            document.body.appendChild(a);
            a.click();
            // Use setTimeout to ensure click completes before cleanup
            setTimeout(() => {
              window.URL.revokeObjectURL(url);
              if (a.parentNode) {
                a.parentNode.removeChild(a);
              }
            }, 100);
            
            setExportStatus('Export complete!');
        } catch (error) {
            setExportStatus(`Error: ${error.message}`);
        } finally {
            setExporting(false);
        }
    };

    if (user?.role !== 'admin') {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
                <Card className="max-w-md">
                    <CardHeader>
                        <CardTitle>Access Denied</CardTitle>
                        <CardDescription>Only admins can access this page</CardDescription>
                    </CardHeader>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 p-4 sm:p-6">
            <div className="max-w-4xl mx-auto">
                <div className="mb-6 sm:mb-8">
                    <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Data Export</h1>
                    <p className="text-sm sm:text-base text-slate-600 mt-2">Export all platform data for migration or backup</p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                            <Database className="w-5 h-5" />
                            Full Platform Export
                        </CardTitle>
                        <CardDescription className="text-sm">
                            Downloads a JSON file containing all users, posts, and stories
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 sm:space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                            <div className="flex items-center gap-3 p-3 sm:p-4 bg-blue-50 rounded-lg">
                                <Users className="w-6 h-6 sm:w-8 sm:h-8 text-blue-600" />
                                <div>
                                    <p className="text-xs sm:text-sm text-slate-600">Users</p>
                                    <p className="text-sm sm:text-lg font-semibold">All Profiles</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 p-3 sm:p-4 bg-purple-50 rounded-lg">
                                <FileText className="w-6 h-6 sm:w-8 sm:h-8 text-purple-600" />
                                <div>
                                    <p className="text-xs sm:text-sm text-slate-600">Posts</p>
                                    <p className="text-sm sm:text-lg font-semibold">All Content</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 p-3 sm:p-4 bg-pink-50 rounded-lg">
                                <Image className="w-6 h-6 sm:w-8 sm:h-8 text-pink-600" />
                                <div>
                                    <p className="text-xs sm:text-sm text-slate-600">Stories</p>
                                    <p className="text-sm sm:text-lg font-semibold">All Media</p>
                                </div>
                            </div>
                        </div>

                        <div className="border-t pt-4 sm:pt-6">
                            <Button 
                                onClick={handleExport}
                                disabled={exporting}
                                className="w-full bg-indigo-600 hover:bg-indigo-700 text-sm sm:text-base"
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
                                <p className={`text-sm mt-3 text-center ${exportStatus.includes('Error') ? 'text-red-600' : 'text-green-600'}`}>
                                    {exportStatus}
                                </p>
                            )}
                        </div>

                        <div className="bg-slate-50 p-4 rounded-lg text-sm text-slate-600">
                            <p className="font-semibold mb-2">Export includes:</p>
                            <ul className="list-disc list-inside space-y-1">
                                <li>User profiles with emails, names, profile pictures, and dates</li>
                                <li>All posts with content, images, videos, and reactions</li>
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