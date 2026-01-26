# KLIQ365 Deployment Script
# This script helps you deploy KLIQ365 to production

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

# Check for deployment tools
Write-Host "Checking deployment tools..." -ForegroundColor Yellow

$vercelInstalled = $false
$netlifyInstalled = $false

try {
    vercel --version | Out-Null
    $vercelInstalled = $true
    Write-Host "✅ Vercel CLI found" -ForegroundColor Green
} catch {
    Write-Host "ℹ️  Vercel CLI not installed" -ForegroundColor Gray
}

try {
    netlify --version | Out-Null
    $netlifyInstalled = $true
    Write-Host "✅ Netlify CLI found" -ForegroundColor Green
} catch {
    Write-Host "ℹ️  Netlify CLI not installed" -ForegroundColor Gray
}

Write-Host ""
Write-Host "🌐 Deployment Options:" -ForegroundColor Cyan
Write-Host "1. Deploy to Vercel (Recommended)"
Write-Host "2. Deploy to Netlify"
Write-Host "3. Manual deployment (upload dist folder)"
Write-Host ""

$choice = Read-Host "Select option (1-3)"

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
        if (-not $netlifyInstalled) {
            Write-Host "Installing Netlify CLI..." -ForegroundColor Yellow
            npm install -g netlify-cli
        }
        Write-Host "🚀 Deploying to Netlify..." -ForegroundColor Cyan
        Write-Host "Follow the prompts to complete deployment" -ForegroundColor Yellow
        netlify deploy --prod
    }
    "3" {
        Write-Host ""
        Write-Host "📤 Manual Deployment Steps:" -ForegroundColor Cyan
        Write-Host "1. Go to your hosting provider (Vercel, Netlify, etc.)"
        Write-Host "2. Upload the contents of the 'dist' folder"
        Write-Host "3. Configure your domain (kliq365.com)"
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
Write-Host "📚 For detailed instructions, see DEPLOYMENT_GUIDE.md" -ForegroundColor Cyan
