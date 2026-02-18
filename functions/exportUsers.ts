import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
    try {
        const base44 = createClientFromRequest(req);
        const user = await base44.auth.me();

        // Only admins can export user data
        if (user?.role !== 'admin') {
            return Response.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
        }

        // Fetch all users
        const users = await base44.asServiceRole.entities.User.list();

        // Fetch all stories
        const stories = await base44.asServiceRole.entities.Story.list();

        // Fetch all posts
        const posts = await base44.asServiceRole.entities.Post.list();

        // Format user data for export
        const exportData = users.map(u => ({
            id: u.id,
            email: u.email,
            full_name: u.full_name,
            role: u.role,
            created_date: u.created_date,
            updated_date: u.updated_date,
            profile_picture: u.profile_picture || u.avatar || null,
            // Add any custom user fields
            bio: u.bio || null,
            username: u.username || null,
            location: u.location || null,
            website: u.website || null,
            phone: u.phone || null,
        }));

        // Format stories data
        const storiesData = stories.map(s => ({
            id: s.id,
            author_email: s.author_email,
            author_name: s.author_name,
            author_photo_url: s.author_photo_url,
            media_url: s.media_url,
            media_type: s.media_type,
            caption: s.caption,
            created_date: s.created_date,
            expires_at: s.expires_at,
            views: s.views || []
        }));

        // Format posts data
        const postsData = posts.map(p => ({
            id: p.id,
            author_email: p.author_email,
            author_name: p.author_name,
            author_photo_url: p.author_photo_url,
            content: p.content,
            images: p.images || [],
            video_url: p.video_url || null,
            audio_url: p.audio_url || null,
            audio_name: p.audio_name || null,
            reactions: p.reactions || {},
            shares_count: p.shares_count || 0,
            space: p.space || null,
            visibility: p.visibility || 'public',
            created_date: p.created_date,
            updated_date: p.updated_date,
            ai_summary: p.ai_summary || null,
            ai_tags: p.ai_tags || [],
            ai_sentiment: p.ai_sentiment || null
        }));

        // Create export object with metadata
        const exportPackage = {
            export_date: new Date().toISOString(),
            total_users: exportData.length,
            total_stories: storiesData.length,
            total_posts: postsData.length,
            platform: 'KLIQ365',
            version: '1.0',
            users: exportData,
            stories: storiesData,
            posts: postsData
        };

        // Return as downloadable JSON
        return new Response(JSON.stringify(exportPackage, null, 2), {
            status: 200,
            headers: {
                'Content-Type': 'application/json',
                'Content-Disposition': `attachment; filename="kliq365-users-export-${Date.now()}.json"`
            }
        });
    } catch (error) {
        return Response.json({ error: error.message }, { status: 500 });
    }
});