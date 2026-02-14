# kliq365.com Domain Setup

**Host:** Vercel  
**Domain:** GoDaddy (kliq365.com)

## 🎯 Quick Setup Checklist

- [ ] Register kliq365.com at GoDaddy
- [ ] Deploy site to Vercel
- [ ] Connect domain in Vercel
- [ ] Update DNS records in GoDaddy
- [ ] Wait for DNS propagation (24-48 hours)
- [ ] Test https://kliq365.com

## 📋 Step-by-Step Instructions

### 1. Register Domain at GoDaddy

1. Go to https://www.godaddy.com/
2. Search for "kliq365.com"
3. Add to cart and checkout
4. Complete registration

### 2. Deploy Site to Vercel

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

### 4. Update DNS in GoDaddy

1. Log into GoDaddy → My Products → Domains
2. Click kliq365.com → DNS (or Manage DNS)
3. Add these records:

```
Type: A
Name: @
Value: 76.76.21.21
TTL: 1 Hour (or default)

Type: CNAME
Name: www
Value: cname.vercel-dns.com
TTL: 1 Hour (or default)
```

4. Save changes

### 5. Verify DNS Propagation

Use these tools to check:
- https://dnschecker.org/
- https://www.whatsmydns.net/

Enter: `kliq365.com`

Wait until all locations show the Vercel IP.

### 6. SSL Certificate

✅ **Automatic!** Vercel provides SSL certificates.

After DNS propagates (24-48 hours), your site will have:
- ✅ HTTPS enabled
- ✅ SSL certificate active
- ✅ Secure connection

## 🔧 GoDaddy DNS Summary

| Type  | Name | Value                 |
|-------|------|------------------------|
| A     | @    | 76.76.21.21            |
| CNAME | www  | cname.vercel-dns.com   |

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
- Check DNS records in GoDaddy match the table above
- Verify at https://dnschecker.org/

### SSL not working?
- Wait 24 hours after DNS propagation
- Ensure A and CNAME point to Vercel
- Check Vercel project → Settings → Domains for status

### Site not loading?
- Check deployment was successful in Vercel dashboard
- Verify DNS records in GoDaddy
- Check Vercel deployment logs for errors

## 📞 Support

- **Vercel Support**: https://vercel.com/support
- **GoDaddy Support**: https://www.godaddy.com/help

## 🎉 Success!

Once everything is set up, your site will be live at:
- **https://kliq365.com**
- **https://www.kliq365.com**

Both URLs will work and redirect properly!
