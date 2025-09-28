-- supabase/migrations/20240101000001_initial_schema.sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create apps table
CREATE TABLE IF NOT EXISTS apps (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    rawg_id INTEGER UNIQUE,
    name TEXT NOT NULL,
    slug TEXT UNIQUE,
    description TEXT,
    released DATE,
    background_image TEXT,
    website TEXT,
    metacritic INTEGER,
    platforms TEXT[],
    genres TEXT[],
    min_requirements JSONB DEFAULT '{}'::JSONB,
    recommended_requirements JSONB DEFAULT '{}'::JSONB,
    is_approved BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create user_specs table
CREATE TABLE IF NOT EXISTS user_specs (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    session_id TEXT,
    gpu TEXT,
    gpu_vram INTEGER,
    cpu_cores INTEGER,
    ram_gb INTEGER,
    storage_gb INTEGER,
    os TEXT,
    browser TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create compatibility_results table
CREATE TABLE IF NOT EXISTS compatibility_results (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    session_id TEXT,
    app_id UUID REFERENCES apps(id) ON DELETE CASCADE,
    user_specs_id UUID REFERENCES user_specs(id) ON DELETE CASCADE,
    compatibility_score INTEGER,
    verdict TEXT,
    bottlenecks TEXT[],
    meets_min BOOLEAN,
    meets_recommended BOOLEAN,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_apps_rawg_id ON apps(rawg_id);
CREATE INDEX IF NOT EXISTS idx_apps_slug ON apps(slug);
CREATE INDEX IF NOT EXISTS idx_apps_approved ON apps(is_approved);
CREATE INDEX IF NOT EXISTS idx_apps_created_at ON apps(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_specs_session ON user_specs(session_id);
CREATE INDEX IF NOT EXISTS idx_user_specs_created_at ON user_specs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_compatibility_session ON compatibility_results(session_id);
CREATE INDEX IF NOT EXISTS idx_compatibility_app ON compatibility_results(app_id);
CREATE INDEX IF NOT EXISTS idx_compatibility_created_at ON compatibility_results(created_at DESC);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for apps table
CREATE TRIGGER update_apps_updated_at 
    BEFORE UPDATE ON apps 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security (optional but recommended)
ALTER TABLE apps ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_specs ENABLE ROW LEVEL SECURITY;
ALTER TABLE compatibility_results ENABLE ROW LEVEL SECURITY;

-- Create policies for anonymous read access
CREATE POLICY "Allow anonymous read access on apps" ON apps
    FOR SELECT USING (true);

CREATE POLICY "Allow anonymous insert on user_specs" ON user_specs
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow anonymous insert on compatibility_results" ON compatibility_results
    FOR INSERT WITH CHECK (true);

-- Insert some sample data for testing
INSERT INTO apps (name, slug, description, released, background_image, platforms, genres, min_requirements, is_approved) VALUES
(
    'Sample Game 1',
    'sample-game-1',
    'A sample game for testing purposes',
    '2023-01-01',
    'https://images.rawg.io/media/games/456/456dea5e1c7e3cd07060c14e96612001.jpg',
    ARRAY['PC', 'PlayStation', 'Xbox'],
    ARRAY['Action', 'Adventure'],
    '{"os": "Windows 10", "processor": "Intel Core i5", "memory": "8 GB RAM", "graphics": "NVIDIA GTX 1060", "storage": "50 GB"}',
    true
),
(
    'Sample Game 2', 
    'sample-game-2',
    'Another sample game for testing',
    '2023-06-15',
    'https://images.rawg.io/media/games/328/3283617cb27d0e11aa95a4e2c4bae5c0.jpg',
    ARRAY['PC', 'Nintendo Switch'],
    ARRAY['RPG', 'Strategy'],
    '{"os": "Windows 11", "processor": "Intel Core i7", "memory": "16 GB RAM", "graphics": "NVIDIA RTX 3060", "storage": "100 GB"}',
    true
)
ON CONFLICT (slug) DO NOTHING;