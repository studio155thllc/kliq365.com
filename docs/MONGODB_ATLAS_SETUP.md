# MongoDB Atlas setup for KLIQ365

Use MongoDB Atlas as the backend database so users and data persist (no in-memory reset, no Supabase required). Free tier (M0) is enough for development and light production.

## 1. Create an Atlas account and project

1. Go to [https://www.mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas) and sign up or log in.
2. Create a new **Project** (e.g. "KLIQ365").
3. In the project, click **Build a Database**.

## 2. Create a free cluster (M0)

1. Choose **M0 (FREE)**.
2. Pick a cloud provider and region (e.g. AWS, closest to you).
3. Cluster name: e.g. `Cluster0`.
4. Click **Create** and wait for the cluster to finish provisioning.

## 3. Create a database user

1. In the project, go to **Database Access** → **Add New Database User**.
2. Choose **Password** authentication.
3. Username and password: choose and **save the password** somewhere safe.
4. Database User Privileges: **Atlas admin** or **Read and write to any database**.
5. Click **Add User**.

## 4. Allow network access

1. Go to **Network Access** → **Add IP Address**.
2. For local/dev: **Add Current IP Address**.
3. For a hosted backend (e.g. Vercel serverless or a VPS): add that IP, or use **Allow Access from Anywhere** (`0.0.0.0/0`) for simplicity (less secure; tighten in production).
4. Confirm.

## 5. Get the connection string

1. Go back to **Database** → your cluster.
2. Click **Connect**.
3. Choose **Drivers** (or "Connect your application").
4. Driver: **Node.js**, version 5.5 or later.
5. Copy the connection string. It looks like:
   ```text
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
6. Replace `<username>` and `<password>` with your database user and password (URL-encode special characters in the password).

## 6. Configure the KLIQ365 backend

1. Create or edit **`backend/.env`** (recommended) or the **repo root** `.env`. The backend loads both; `backend/.env` overrides the root file on duplicate keys.
2. Add:
   ```env
   MONGODB_URI=mongodb+srv://YOUR_USER:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   MONGODB_DB_NAME=kliq365
   JWT_SECRET=<use-a-long-random-string-in-production>
   ```
   - Use your real URI from step 5 (URL-encode special characters in the password).
   - `MONGODB_DB_NAME` is optional; default is `kliq365`.
   - Copy `backend/.env.example` as a starting point.

3. Restart the backend:
   ```bash
   npm run backend
   ```
   You should see: `✅ MongoDB Atlas connected`.

## 7. (Optional) Use a different database name

To use a different database than `kliq365`, set:

```env
MONGODB_DB_NAME=my_app_db
```

## Troubleshooting

- **Connection timeout**: Check **Network Access** and add your server’s IP (or allow from anywhere for testing).
- **Authentication failed**: Double-check database username/password and that special characters in the password are URL-encoded in `MONGODB_URI`.
- **No “MongoDB Atlas connected”**: Ensure `MONGODB_URI` is in the same `.env` the backend loads and that you restarted the backend after changing it.

## Summary

| Step | Action |
|------|--------|
| 1 | Sign up at mongodb.com/cloud/atlas, create a project |
| 2 | Create an M0 (free) cluster |
| 3 | Create a database user (save the password) |
| 4 | Network Access: add your IP or allow 0.0.0.0/0 for testing |
| 5 | Get connection string from Connect → Drivers |
| 6 | Set `MONGODB_URI` (and optional `MONGODB_DB_NAME`) in `.env`, restart backend |

After this, the backend uses MongoDB Atlas for user storage when `MONGODB_URI` is set; otherwise it falls back to in-memory (and Prisma if `DATABASE_URL` is set).
