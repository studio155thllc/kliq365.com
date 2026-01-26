# kliq365.com Domain Setup

## 🎯 Quick Setup Checklist

- [ ] Register kliq365.com domain
- [ ] Choose hosting platform (Vercel recommended)
- [ ] Deploy your site
- [ ] Connect domain to hosting
- [ ] Update DNS records
- [ ] Wait for DNS propagation (24-48 hours)
- [ ] Test https://kliq365.com

## 📋 Step-by-Step Instructions

### 1. Register Domain

**Recommended Registrars:**
- **GoDaddy**: https://www.godaddy.com/ (~$12-15/year)
- **Namecheap**: https://www.namecheap.com/ (~$10-13/year)  
- **Cloudflare**: https://www.cloudflare.com/products/registrar/ (~$8-10/year)

**Steps:**
1. Visit registrar website
2. Search for "kliq365.com"
3. Add to cart and checkout
4. Complete registration

### 2. Deploy Site

**Easiest Method - Vercel:**

```powershell
# Install Vercel CLI
npm install -g vercel

# Login to Vercel
vercel login

# Deploy
cd C:\Users\amiar\Kliq365-Enhanced
npm run build
vercel --prod
```

Or use the automated script:
```powershell
.\deploy.ps1
```

### 3. Connect Domain in Vercel

1. Go to https://vercel.com/dashboard
2. Select your project
3. Go to Settings → Domains
4. Add domain: `kliq365.com`
5. Add domain: `www.kliq365.com`
6. Copy the DNS records shown

### 4. Update DNS Records

**At Your Domain Registrar:**

1. Log into your registrar account
2. Go to DNS Management
3. Add these records:

**For Vercel:**
```
Type: A
Name: @
Value: 76.76.21.21
TTL: Auto

Type: CNAME
Name: www
Value: cname.vercel-dns.com
TTL: Auto
```

**For Netlify:**
```
Type: A
Name: @
Value: 75.2.60.5
TTL: Auto

Type: CNAME
Name: www
Value: [your-site].netlify.app
TTL: Auto
```

### 5. Verify DNS Propagation

Use these tools to check:
- https://dnschecker.org/
- https://www.whatsmydns.net/

Enter: `kliq365.com`

Wait until all locations show your server IP.

### 6. SSL Certificate

✅ **Automatic!** Vercel/Netlify automatically provide SSL certificates.

After DNS propagates (24-48 hours), your site will have:
- ✅ HTTPS enabled
- ✅ SSL certificate active
- ✅ Secure connection

## 🔧 DNS Configuration Examples

### GoDaddy DNS Setup:
1. Log in → My Products → Domains
2. Click kliq365.com → DNS
3. Add A record: `@` → `76.76.21.21`
4. Add CNAME: `www` → `cname.vercel-dns.com`
5. Save changes

### Namecheap DNS Setup:
1. Log in → Domain List
2. Click Manage next to kliq365.com
3. Go to Advanced DNS tab
4. Add A record: `@` → `76.76.21.21`
5. Add CNAME: `www` → `cname.vercel-dns.com`
6. Save changes

### Cloudflare DNS Setup:
1. Add site to Cloudflare
2. Update nameservers at registrar
3. Go to DNS → Records
4. Add A record: `@` → `76.76.21.21`
5. Add CNAME: `www` → `cname.vercel-dns.com`
6. Proxy enabled (orange cloud) recommended

## ⏱️ Timeline

- **Domain Registration**: Instant
- **Site Deployment**: 2-5 minutes
- **DNS Propagation**: 24-48 hours
- **SSL Certificate**: Automatic (after DNS)

## ✅ Verification Checklist

After 24-48 hours, verify:

- [ ] https://kliq365.com loads correctly
- [ ] https://www.kliq365.com redirects properly
- [ ] SSL certificate is active (green lock)
- [ ] All pages load correctly
- [ ] Mobile version works
- [ ] Images load properly

## 🆘 Troubleshooting

### Domain not resolving?
- Wait 24-48 hours for DNS propagation
- Check DNS records are correct
- Verify at https://dnschecker.org/

### SSL not working?
- Wait 24 hours after DNS propagation
- Check DNS records point to correct IP
- Contact hosting support if needed

### Site not loading?
- Check deployment was successful
- Verify DNS records
- Check hosting dashboard for errors

## 📞 Support Contacts

- **Vercel Support**: https://vercel.com/support
- **Netlify Support**: https://www.netlify.com/support/
- **Domain Issues**: Contact your registrar

## 🎉 Success!

Once everything is set up, your site will be live at:
- **https://kliq365.com**
- **https://www.kliq365.com**

Both URLs will work and redirect properly!
