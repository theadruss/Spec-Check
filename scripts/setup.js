// scripts/setup.js
const fs = require('fs');
const path = require('path');

function createEnvFile() {
  const envPath = path.resolve(__dirname, '../.env');
  
  if (fs.existsSync(envPath)) {
    console.log('✅ .env file already exists');
    return;
  }

  const envTemplate = `# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://jtryfljtgcukbpgyysee.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp0cnlmbGp0Z2N1a2JwZ3l5c2VlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTg4MDk4OTksImV4cCI6MjA3NDM4NTg5OX0._8tVlnnrk3QrAnBmZ34NMEC3ilzcT6XFsb7o872hDKc
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp0cnlmbGp0Z2N1a2JwZ3l5c2VlIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1ODgwOTg5OSwiZXhwIjoyMDc0Mzg1ODk5fQ.NuE9oN6Z_qbkoI27jBUZF4TC9fuYcxorP7IhVQCNo0o

# RAWG API
RAWG_API_KEY=3b3c66b22f3644ce9dae8bca06089341

# API Security
API_SECRET=9e2a7c5b3d8f1a4e7c2b9d5a8e3f6c1b

# Instructions:
# 1. Get your RAWG API key from https://rawg.io/apidocs
# 2. Create a Supabase project at https://supabase.com
# 3. Run the SQL migration from supabase/migrations/001_initial_schema.sql
# 4. Replace the values above with your actual keys
# 5. Run: node scripts/sync-rawg.js
`;

  fs.writeFileSync(envPath, envTemplate);
  console.log('✅ Created .env file. Please update it with your actual keys.');
}

function checkDependencies() {
  try {
    require('@supabase/supabase-js');
    require('dotenv');
    console.log('✅ All dependencies are installed');
  } catch (error) {
    console.log('❌ Please install dependencies: npm install');
  }
}

console.log('🔧 System Specs Checker Setup\n');
createEnvFile();
checkDependencies();
console.log('\n📝 Next steps:');
console.log('1. Update the .env file with your actual API keys');
console.log('2. Run the SQL migration in your Supabase project');
console.log('3. Run: node scripts/sync-rawg.js');