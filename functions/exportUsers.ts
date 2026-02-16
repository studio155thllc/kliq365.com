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

        // Create export object with metadata
        const exportPackage = {
            export_date: new Date().toISOString(),
            total_users: exportData.length,
            platform: 'KLIQ365',
            version: '1.0',
            users: exportData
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