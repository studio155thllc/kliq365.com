# KLIQ365.com Deployment Guide

**Host:** Vercel  
**Domain:** GoDaddy (kliq365.com)

Complete guide to deploy KLIQ365 to kliq365.com using Vercel and GoDaddy.

## 🌐 Step 1: Register Domain (kliq365.com) at GoDaddy

1. Go to https://www.godaddy.com/
2. Search for "kliq365.com"
3. Add to cart and complete purchase (~$12-15/year)
4. Complete domain registration

## 🚀 Step 2: Deploy to Vercel

**Why Vercel:**
- ✅ Free tier available
- ✅ Automatic HTTPS
- ✅ Global CDN
- ✅ Easy GoDaddy domain connection
- ✅ Automatic deployments from GitHub

**Setup Steps:**

1. **Create Vercel Account**
   - Go to https://vercel.com/
   - Sign up with GitHub/GitLab/Bitbucket

2. **Deploy Project**
   ```bash
   # Install Vercel CLI
   npm i -g vercel
   
   # Login
   vercel login
   
   # Deploy
   cd C:\Users\amiar\Kliq365-Enhanced
   vercel
   
   # Follow prompts:
   # - Set up and deploy? Yes
   # - Which scope? Your account
   # - Link to existing project? No
   # - Project name? kliq365
   # - Directory? ./
   # - Override settings? No
   ```

3. **Connect Domain**
   - Go to Vercel Dashboard → Your Project → Settings → Domains
   - Add domain: `kliq365.com`
   - Add domain: `www.kliq365.com`
   - Copy DNS records shown

4. **Update DNS at GoDaddy**
   - Go to GoDaddy → My Products → Domains → kliq365.com → DNS
   - Add the DNS records from Vercel:
     ```
     Type: A
     Name: @
     Value: 76.76.21.21
     
     Type: CNAME
     Name: www
     Value: cname.vercel-dns.com
     ```
   - Wait 24-48 hours for DNS propagation

## 📦 Step 3: Build Project for Production

Before deploying, build the project:

```bash
cd C:\Users\amiar\Kliq365-Enhanced

# Install dependencies (if not done)
npm install

# Build for production
npm run build

# The dist/ folder contains production-ready files
```

## 🔧 Step 4: DNS Configuration (GoDaddy)

| Type  | Name | Value                 |
|-------|------|------------------------|
| A     | @    | 76.76.21.21            |
| CNAME | www  | cname.vercel-dns.com   |

In GoDaddy: My Products → Domains → kliq365.com → DNS → Add record for each.

## ✅ Step 5: Verify Deployment

1. Wait 24-48 hours for DNS propagation
2. Visit https://kliq365.com
3. Visit https://www.kliq365.com
4. Check SSL certificate (automatic with Vercel)

## 🔒 Step 6: HTTPS

Vercel automatically provides SSL certificates. No extra setup needed.

## 🚀 Quick Deploy Commands

```bash
npm i -g vercel
cd C:\Users\amiar\Kliq365-Enhanced
npm run build
vercel --prod
```

Or run the script:
```powershell
.\deploy.ps1
```

## 💰 Cost

- **Domain (GoDaddy):** ~$12-15/year
- **Hosting (Vercel):** FREE (free tier)
- **SSL:** FREE (included)
- **Total:** ~$12-15/year

## 🎯 Recommended Setup

1. **Domain:** GoDaddy (kliq365.com)
2. **Hosting:** Vercel
3. **DNS:** Managed in GoDaddy, pointing to Vercel

## 📝 Next Steps After Deployment

1. ✅ Test all pages
2. ✅ Set up Google Analytics (optional)
3. ✅ Configure SEO meta tags (already in index.html)
4. ✅ Submit sitemap to Google Search Console: https://kliq365.com/sitemap.xml

## 🆘 Troubleshooting

### DNS not working?
- Wait 24-48 hours
- Check A and CNAME in GoDaddy match the table above
- Use https://dnschecker.org/ to verify

### SSL certificate issues?
- Vercel auto-configures SSL. Wait 24 hours after DNS propagation.
- Check Vercel → Project → Settings → Domains for verification status.

### Build errors?
- Check Node.js version (18+)
- Run `npm install` again
- Check for missing dependencies

## 📞 Support

- Vercel Support: https://vercel.com/support
- GoDaddy Help: https://www.godaddy.com/help

---

**Your site will be live at: https://kliq365.com** 🎉
