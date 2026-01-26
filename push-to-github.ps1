# Kliq365 Enhanced - Push to GitHub Script
# This script helps you push the project to GitHub

Write-Host "🚀 Kliq365 Enhanced - GitHub Push Script" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""

# Check if git is installed
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Host "❌ Git not found!" -ForegroundColor Red
    Write-Host "Please install Git from: https://git-scm.com/" -ForegroundColor Yellow
    exit 1
}

Write-Host "✅ Git found: $(git --version)" -ForegroundColor Green
Write-Host ""

# Check if we're in a git repository
if (-not (Test-Path ".git")) {
    Write-Host "Initializing git repository..." -ForegroundColor Yellow
    git init
    git add .
    git commit -m "Initial commit: Kliq365 Enhanced - World's Most Advanced Social Platform"
    Write-Host "✅ Repository initialized and files committed" -ForegroundColor Green
}

Write-Host ""
Write-Host "📋 GitHub Repository Setup" -ForegroundColor Cyan
Write-Host ""

$username = Read-Host "Enter your GitHub username"
$repoName = Read-Host "Enter repository name (default: kliq365-enhanced)"

if ([string]::IsNullOrWhiteSpace($repoName)) {
    $repoName = "kliq365-enhanced"
}

Write-Host ""
Write-Host "🌐 Creating GitHub repository..." -ForegroundColor Yellow
Write-Host ""
Write-Host "Please follow these steps:" -ForegroundColor Cyan
Write-Host "1. Go to: https://github.com/new" -ForegroundColor White
Write-Host "2. Repository name: $repoName" -ForegroundColor White
Write-Host "3. Description: The World's Most Advanced Social Platform" -ForegroundColor White
Write-Host "4. Choose Public or Private" -ForegroundColor White
Write-Host "5. DO NOT initialize with README, .gitignore, or license" -ForegroundColor Yellow
Write-Host "6. Click 'Create repository'" -ForegroundColor White
Write-Host ""

$continue = Read-Host "Have you created the repository? (y/n)"

if ($continue -ne "y" -and $continue -ne "Y") {
    Write-Host "Please create the repository first, then run this script again." -ForegroundColor Yellow
    exit
}

Write-Host ""
Write-Host "🔗 Adding remote repository..." -ForegroundColor Yellow

# Remove existing origin if it exists
git remote remove origin 2>$null

# Add new origin
git remote add origin "https://github.com/$username/$repoName.git"

Write-Host "✅ Remote added: https://github.com/$username/$repoName.git" -ForegroundColor Green
Write-Host ""

# Check current branch
$currentBranch = git branch --show-current
if ($currentBranch -ne "main" -and $currentBranch -ne "master") {
    Write-Host "📝 Renaming branch to 'main'..." -ForegroundColor Yellow
    git branch -M main
}

Write-Host ""
Write-Host "📤 Pushing to GitHub..." -ForegroundColor Yellow
Write-Host ""

try {
    git push -u origin main
    Write-Host ""
    Write-Host "✅ Successfully pushed to GitHub!" -ForegroundColor Green
    Write-Host ""
    Write-Host "🌐 Your repository is now live at:" -ForegroundColor Cyan
    Write-Host "   https://github.com/$username/$repoName" -ForegroundColor White
    Write-Host ""
    Write-Host "🎉 Done! You can now share this repository with others." -ForegroundColor Green
} catch {
    Write-Host ""
    Write-Host "❌ Push failed. Common issues:" -ForegroundColor Red
    Write-Host "   - Authentication required (use Personal Access Token)" -ForegroundColor Yellow
    Write-Host "   - Repository doesn't exist yet" -ForegroundColor Yellow
    Write-Host "   - Network issues" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Try running manually:" -ForegroundColor Cyan
    Write-Host "   git push -u origin main" -ForegroundColor White
}
