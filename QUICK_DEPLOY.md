# Quick Deploy to kliq365.com

## 🚀 Fastest Way to Deploy (5 minutes)

### Step 1: Register Domain
1. Go to https://www.godaddy.com/ or https://www.namecheap.com/
2. Search for "kliq365.com"
3. Purchase domain (~$10-15/year)

### Step 2: Deploy to Vercel (FREE)

**Option A: Via Website (Easiest)**
1. Go to https://vercel.com/
2. Sign up with GitHub
3. Click "New Project"
4. Import your GitHub repo OR drag & drop the `dist` folder
5. Deploy!

**Option B: Via Command Line**
```powershell
# Run the deployment script
cd C:\Users\amiar\Kliq365-Enhanced
.\deploy.ps1

# Or manually:
npm install
npm run build
npm install -g vercel
vercel --prod
```

### Step 3: Connect Domain
1. In Vercel Dashboard → Your Project → Settings → Domains
2. Add: `kliq365.com`
3. Add: `www.kliq365.com`
4. Copy DNS records shown

### Step 4: Update DNS
1. Go to your domain registrar
2. Navigate to DNS Management
3. Add the DNS records from Vercel:
   ```
   Type: A
   Name: @
   Value: 76.76.21.21
   
   Type: CNAME  
   Name: www
   Value: cname.vercel-dns.com
   ```

### Step 5: Wait & Test
- Wait 24-48 hours for DNS propagation
- Visit https://kliq365.com
- SSL certificate will be automatic!

## ✅ That's It!

Your site will be live at: **https://kliq365.com**

## 💡 Pro Tips

- Use Cloudflare for faster DNS (free)
- Enable CDN for better performance
- Set up Google Analytics
- Submit sitemap to Google Search Console

## 🆘 Need Help?

See `DEPLOYMENT_GUIDE.md` for detailed instructions.
