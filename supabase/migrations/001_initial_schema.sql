-- supabase/migrations/001_initial_schema.sql

-- Apps/Games table
CREATE TABLE apps (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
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
    min_requirements JSONB,
    recommended_requirements JSONB,
    is_approved BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- User system specs (anonymous storage)
CREATE TABLE user_specs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    session_id TEXT,
    gpu TEXT,
    gpu_vram INTEGER,
    cpu_cores INTEGER,
    ram_gb INTEGER,
    storage_gb INTEGER,
    os TEXT,
    browser TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Compatibility results
CREATE TABLE compatibility_results (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    session_id TEXT,
    app_id UUID REFERENCES apps(id),
    user_specs_id UUID REFERENCES user_specs(id),
    compatibility_score INTEGER,
    verdict TEXT,
    bottlenecks TEXT[],
    meets_min BOOLEAN,
    meets_recommended BOOLEAN,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_apps_rawg_id ON apps(rawg_id);
CREATE INDEX idx_apps_slug ON apps(slug);
CREATE INDEX idx_apps_approved ON apps(is_approved);
CREATE INDEX idx_user_specs_session ON user_specs(session_id);
CREATE INDEX idx_compatibility_session ON compatibility_results(session_id);