# KLIQ365 Deployment Script
# Host: Vercel | Domain: GoDaddy (kliq365.com)

Write-Host "🚀 KLIQ365 Deployment Script" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

# Check if Node.js is installed
Write-Host "Checking Node.js installation..." -ForegroundColor Yellow
try {
    $nodeVersion = node --version
    Write-Host "✅ Node.js $nodeVersion found" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js not found. Please install Node.js from https://nodejs.org/" -ForegroundColor Red
    exit 1
}

# Check if npm is installed
Write-Host "Checking npm installation..." -ForegroundColor Yellow
try {
    $npmVersion = npm --version
    Write-Host "✅ npm $npmVersion found" -ForegroundColor Green
} catch {
    Write-Host "❌ npm not found" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "📦 Installing dependencies..." -ForegroundColor Yellow
npm install

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Failed to install dependencies" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Dependencies installed" -ForegroundColor Green
Write-Host ""

Write-Host "🔨 Building project for production..." -ForegroundColor Yellow
npm run build

if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Build failed" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Build completed successfully!" -ForegroundColor Green
Write-Host ""

Write-Host "📁 Production files are in the 'dist' folder" -ForegroundColor Cyan
Write-Host ""

# Check for Vercel CLI
Write-Host "Checking Vercel CLI..." -ForegroundColor Yellow

$vercelInstalled = $false
try {
    vercel --version | Out-Null
    $vercelInstalled = $true
    Write-Host "✅ Vercel CLI found" -ForegroundColor Green
} catch {
    Write-Host "ℹ️  Vercel CLI not installed" -ForegroundColor Gray
}

Write-Host ""
Write-Host "🌐 Deployment Options:" -ForegroundColor Cyan
Write-Host "1. Deploy to Vercel (recommended)"
Write-Host "2. Manual deployment (upload dist folder to your host)"
Write-Host ""

$choice = Read-Host "Select option (1-2)"

switch ($choice) {
    "1" {
        if (-not $vercelInstalled) {
            Write-Host "Installing Vercel CLI..." -ForegroundColor Yellow
            npm install -g vercel
        }
        Write-Host "🚀 Deploying to Vercel..." -ForegroundColor Cyan
        Write-Host "Follow the prompts to complete deployment" -ForegroundColor Yellow
        vercel --prod
    }
    "2" {
        Write-Host ""
        Write-Host "📤 Manual Deployment Steps:" -ForegroundColor Cyan
        Write-Host "1. Go to https://vercel.com and import project or upload dist folder"
        Write-Host "2. In GoDaddy DNS: add A record @ → 76.76.21.21, CNAME www → cname.vercel-dns.com"
        Write-Host "3. In Vercel: add domain kliq365.com (and www.kliq365.com)"
        Write-Host "4. Wait for DNS propagation (24-48 hours)"
        Write-Host ""
        Write-Host "📁 Your production files are ready in: dist/" -ForegroundColor Green
    }
    default {
        Write-Host "Invalid option selected" -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "✅ Deployment process completed!" -ForegroundColor Green
Write-Host ""
Write-Host "📚 For detailed instructions (Vercel + GoDaddy), see DEPLOYMENT_GUIDE.md" -ForegroundColor Cyan
