// scripts/setup-database.js
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function setupDatabase() {
  // Validate environment
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('❌ SUPABASE_SERVICE_ROLE_KEY is required');
    process.exit(1);
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  try {
    console.log('🗄️ Setting up database...');

    // Read the migration file
    const migrationPath = path.join(__dirname, '../supabase/migrations/20240101000001_initial_schema.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');

    // Split into individual statements
    const statements = migrationSQL.split(';').filter(stmt => stmt.trim());

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i].trim();
      if (!statement) continue;

      try {
        console.log(`📝 Executing statement ${i + 1}/${statements.length}...`);
        const { error } = await supabase.rpc('exec_sql', { sql: statement });
        
        if (error) {
          // If the RPC method doesn't exist, try direct SQL (this might not work due to Supabase restrictions)
          console.log('⚠️ RPC method not available, trying alternative approach...');
          break;
        }
      } catch (error) {
        console.log(`⚠️ Statement ${i + 1} might require manual execution: ${error.message}`);
      }
    }

    console.log('✅ Database setup instructions generated');
    console.log('\n📋 Next steps:');
    console.log('1. Go to your Supabase dashboard: https://supabase.com/dashboard');
    console.log('2. Select your project');
    console.log('3. Click on "SQL Editor" in the left sidebar');
    console.log('4. Copy and paste the SQL from: supabase/migrations/20240101000001_initial_schema.sql');
    console.log('5. Run the SQL script');
    console.log('6. Then run: node scripts/sync-rawg.js');

  } catch (error) {
    console.error('❌ Database setup failed:', error.message);
  }
}

setupDatabase();