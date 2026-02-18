// Quick Setup Script - Run this ONCE to add your API key
// ⚠️ DO NOT COMMIT THIS FILE WITH YOUR API KEY!

// This script helps you quickly add your API key to localStorage
// Run with: node setup-api-key.js

const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('🔐 SEO Automation Tool - API Key Setup\n');
console.log('⚠️  SECURITY: This script stores your key in browser localStorage only.');
console.log('⚠️  Your key will NOT be committed to Git.\n');

rl.question('Enter your OpenAI API Key (or press Enter to skip): ', (apiKey) => {
  if (apiKey.trim()) {
    console.log('\n✅ API Key received!');
    console.log('\nTo add this key to the tool:');
    console.log('1. Open the SEO Automation Tool in your browser');
    console.log('2. Open browser DevTools (F12)');
    console.log('3. Go to Console tab');
    console.log('4. Run this command:');
    console.log('\n   localStorage.setItem("seo-automation-config", JSON.stringify({');
    console.log('     openaiApiKey: "' + apiKey.trim() + '",');
    console.log('     anthropicApiKey: "",');
    console.log('     semrushApiKey: "",');
    console.log('     googleSearchConsole: { enabled: false, email: "", accessToken: "", siteUrl: "" },');
    console.log('     googleAnalytics: { enabled: false, propertyId: "", accessToken: "" },');
    console.log('     notifications: { email: true, slack: false, webhook: false }');
    console.log('   }));');
    console.log('\n5. Refresh the page');
    console.log('6. Go to Settings - your key should be there!\n');
    console.log('⚠️  Or simply paste your key in Settings → OpenAI API Key field\n');
  } else {
    console.log('\nSkipped. You can add your API key later in Settings.');
  }
  
  rl.close();
});