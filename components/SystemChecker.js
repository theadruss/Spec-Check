// components/SystemChecker.js
import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { SystemDetector } from '../utils/systemDetector';
import { CompatibilityEngine } from '../utils/compatibilityEngine';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function SystemChecker() {
  const router = useRouter();
  const [specs, setSpecs] = useState(null);
  const [apps, setApps] = useState([]);
  const [filteredApps, setFilteredApps] = useState([]);
  const [popularApps, setPopularApps] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('all');
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadApps();
    detectSpecs();
  }, []);

  useEffect(() => {
    filterApps();
  }, [apps, searchQuery, selectedGenre]);

  const detectSpecs = async () => {
    try {
      setError(null);
      const detectedSpecs = await SystemDetector.detectSpecs();
      setSpecs(detectedSpecs);
      
      const newSessionId = Math.random().toString(36).substring(2, 15);
      setSessionId(newSessionId);
      
      localStorage.setItem('user_system_specs', JSON.stringify(detectedSpecs));
      
      const { error: insertError } = await supabase
        .from('user_specs')
        .insert({ ...detectedSpecs, session_id: newSessionId });
      
      if (insertError) {
        console.warn('Failed to store specs:', insertError);
      }
    } catch (error) {
      console.error('Error detecting specs:', error);
      setError('Failed to detect system specifications');
    }
  };

  const loadApps = async () => {
    try {
      setError(null);
      const { data, error } = await supabase
        .from('apps')
        .select('*')
        .eq('is_approved', true)
        .order('metacritic', { ascending: false, nullsLast: true })
        .limit(100);
      
      if (error) throw error;
      
      const loadedApps = data || getDemoApps();
      setApps(loadedApps);
      
      // Set popular games (top rated ones)
      const popular = loadedApps
        .filter(app => app.metacritic && app.metacritic >= 80)
        .slice(0, 6);
      setPopularApps(popular);
      
    } catch (error) {
      console.error('Error loading apps:', error);
      setError('Failed to load games list');
      const demoApps = getDemoApps();
      setApps(demoApps);
      setPopularApps(demoApps.slice(0, 4));
    }
  };

  const filterApps = () => {
    let filtered = apps;

    if (searchQuery) {
      filtered = filtered.filter(app => 
        app.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        app.genres?.some(genre => genre.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    if (selectedGenre !== 'all') {
      filtered = filtered.filter(app => 
        app.genres?.some(genre => genre.toLowerCase() === selectedGenre.toLowerCase())
      );
    }

    setFilteredApps(filtered);
  };

  const checkCompatibility = async (appId) => {
    if (!specs) {
      setError('System specs not detected yet');
      return;
    }

    setLoading(true);
    setError(null);
    
    try {
      const app = apps.find(a => a.id === appId);
      if (!app) throw new Error('Game not found');

      const compatibility = CompatibilityEngine.calculateCompatibility(specs, app);
      
      const resultData = {
        app,
        compatibility,
        userSpecs: specs,
        timestamp: new Date().toISOString()
      };
      
      localStorage.setItem(`compatibility_result_${appId}`, JSON.stringify(resultData));
      
      if (sessionId) {
        const { error: insertError } = await supabase
          .from('compatibility_results')
          .insert({
            session_id: sessionId,
            app_id: appId,
            compatibility_score: compatibility.score,
            verdict: compatibility.verdict,
            bottlenecks: compatibility.bottlenecks,
            meets_min: compatibility.meetsMin,
            meets_recommended: compatibility.meetsRecommended
          });
        
        if (insertError) console.warn('Failed to store result:', insertError);
      }
      
      router.push(`/results/${appId}`);
      
    } catch (error) {
      console.error('Error checking compatibility:', error);
      setError('Failed to check compatibility');
    } finally {
      setLoading(false);
    }
  };

  const getDemoApps = () => [
    {
      id: 'demo-1',
      name: 'Cyberpunk 2077',
      description: 'An open-world, action-adventure RPG set in the megalopolis of Night City',
      background_image: 'https://images.rawg.io/media/games/456/456dea5e1c7e3cd07060c14e96612001.jpg',
      released: '2020-12-10',
      platforms: ['PC', 'PlayStation', 'Xbox'],
      genres: ['RPG', 'Action'],
      metacritic: 86,
      min_requirements: {
        os: 'Windows 10',
        processor: 'Intel Core i5-3570K',
        memory: '8 GB RAM',
        graphics: 'NVIDIA GTX 780',
        storage: '70 GB'
      },
      is_approved: true
    },
    {
      id: 'demo-2',
      name: 'The Witcher 3: Wild Hunt',
      description: 'A story-driven open world RPG set in a visually stunning fantasy universe',
      background_image: 'https://images.rawg.io/media/games/618/618c2031a07bbff6b4f611f10b6bcdbc.jpg',
      released: '2015-05-19',
      platforms: ['PC', 'PlayStation', 'Xbox', 'Nintendo Switch'],
      genres: ['RPG', 'Adventure'],
      metacritic: 92,
      min_requirements: {
        os: 'Windows 7/8/10',
        processor: 'Intel CPU Core i5-2500K',
        memory: '6 GB RAM',
        graphics: 'Nvidia GPU GeForce GTX 660',
        storage: '35 GB'
      },
      is_approved: true
    },
    {
      id: 'demo-3',
      name: 'Red Dead Redemption 2',
      description: 'An epic tale of life in America\'s unforgiving heartland',
      background_image: 'https://images.rawg.io/media/games/511/5118aff5091cb3efec399c808f8c598f.jpg',
      released: '2019-11-05',
      platforms: ['PC', 'PlayStation', 'Xbox'],
      genres: ['Action', 'Adventure'],
      metacritic: 93,
      min_requirements: {
        os: 'Windows 10',
        processor: 'Intel Core i7-4770K',
        memory: '12 GB RAM',
        graphics: 'NVIDIA GTX 1060',
        storage: '150 GB'
      },
      is_approved: true
    },
    {
      id: 'demo-4',
      name: 'Elden Ring',
      description: 'A new fantasy action RPG adventure',
      background_image: 'https://images.rawg.io/media/games/5f0/5f0dbfc7db6a2bb0b6b96dba21b6c6c3.jpg',
      released: '2022-02-25',
      platforms: ['PC', 'PlayStation', 'Xbox'],
      genres: ['RPG', 'Action'],
      metacritic: 96,
      min_requirements: {
        os: 'Windows 10',
        processor: 'Intel Core i5-8400',
        memory: '12 GB RAM',
        graphics: 'NVIDIA GTX 1060',
        storage: '60 GB'
      },
      is_approved: true
    }
  ];

  const genres = [...new Set(apps.flatMap(app => app.genres || []))].filter(Boolean);

  // Replace the existing error state return with:
if (error) {
  return (
    <div className="container">
      <div className="error-message">
        <div className="error-icon">⚠️</div>
        <h2>Oops! Something went wrong</h2>
        <p>{error}</p>
        <div className="error-actions">
          <button onClick={() => window.location.reload()} className="retry-btn">
            🔄 Try Again
          </button>
          <button onClick={detectSpecs} className="retry-btn secondary">
            🔍 Redetect System Specs
          </button>
        </div>
      </div>
      
      <style jsx>{`
        .error-actions {
          display: flex;
          gap: 1rem;
          justify-content: center;
          margin-top: 1.5rem;
          flex-wrap: wrap;
        }
        
        .retry-btn.secondary {
          background: rgba(255, 255, 255, 0.1);
          border: 1px solid rgba(255, 255, 255, 0.2);
        }
      `}</style>
    </div>
  );
}

  if (!specs) {
    return (
      <div className="container">
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <h2>Detecting your system specifications...</h2>
          <p>We're analyzing your hardware configuration</p>
          <div className="loading-dots">
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      {/* Header */}
      <header className="header">
        <div className="header-content">
          <h1 className="title">
            <span className="title-icon">🎮</span>
            System Specs Checker
          </h1>
          <p className="subtitle">Check if your PC can run the latest games</p>
        </div>
      </header>

      {/* System Specs Card */}
      <div className="specs-card">
        <div className="specs-header">
          <h2>Your System Specifications</h2>
          <div className="specs-badge">Detected</div>
        </div>
        <div className="specs-grid">
          <div className="spec-item">
            <div className="spec-icon">💻</div>
            <div className="spec-info">
              <label>Processor</label>
              <span>{specs.cpuCores} Cores</span>
            </div>
          </div>
          <div className="spec-item">
            <div className="spec-icon">🎮</div>
            <div className="spec-info">
              <label>Graphics</label>
              <span>{specs.gpuVram}GB VRAM</span>
            </div>
          </div>
          <div className="spec-item">
            <div className="spec-icon">💾</div>
            <div className="spec-info">
              <label>Memory</label>
              <span>{specs.ramGb}GB RAM</span>
            </div>
          </div>
          <div className="spec-item">
            <div className="spec-icon">💽</div>
            <div className="spec-info">
              <label>Storage</label>
              <span>{specs.storageGb}GB Available</span>
            </div>
          </div>
        </div>
      </div>

      {/* Popular Games Section */}
      {popularApps.length > 0 && (
        <div className="popular-section">
          <div className="section-header">
            <h2>🔥 Popular Games</h2>
            <span className="section-badge">Top Rated</span>
          </div>
          <div className="popular-grid">
            {popularApps.map(app => (
              <div key={app.id} className="popular-card" onClick={() => checkCompatibility(app.id)}>
                <div className="popular-image">
                  <img src={app.background_image} alt={app.name} />
                  <div className="popular-rating">
                    ⭐ {app.metacritic || 'N/A'}
                  </div>
                </div>
                <div className="popular-content">
                  <h3>{app.name}</h3>
                  <p>{app.genres?.join(' • ')}</p>
                  <button className="popular-btn">Check Compatibility</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search and Filters */}
      <div className="filters-section">
        <div className="search-box">
          <div className="search-icon">🔍</div>
          <input
            type="text"
            placeholder="Search games or genres..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="clear-search">
              ✕
            </button>
          )}
        </div>
        
        <div className="genre-filters">
          <select 
            value={selectedGenre} 
            onChange={(e) => setSelectedGenre(e.target.value)}
            className="genre-select"
          >
            <option value="all">All Genres</option>
            {genres.map(genre => (
              <option key={genre} value={genre}>{genre}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Games Grid */}
      <div className="games-section">
        <div className="section-header">
          <h2>All Games</h2>
          <span className="games-count">{filteredApps.length} games</span>
        </div>

        {filteredApps.length === 0 ? (
          <div className="no-games">
            <div className="no-games-icon">🎯</div>
            <h3>No games found</h3>
            <p>Try adjusting your search or filters</p>
          </div>
        ) : (
          <div className="games-grid">
            {filteredApps.map(app => (
              <div key={app.id} className="game-card">
                <div className="game-image">
                  <img 
                    src={app.background_image} 
                    alt={app.name}
                    onError={(e) => {
                      e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjMWYyOTQzIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtc2l6ZT0iMTgiIGZpbGw9IiNmZmYiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIuM2VtIj5HYW1lIEltYWdlPC90ZXh0Pjwvc3ZnPg==';
                    }}
                  />
                  <div className="game-overlay">
                    <div className="game-rating">
                      {app.metacritic ? `⭐ ${app.metacritic}` : '⭐ N/A'}
                    </div>
                  </div>
                </div>
                
                <div className="game-content">
                  <h3 className="game-title">{app.name}</h3>
                  
                  <div className="game-meta">
                    <span className="game-year">
                      {app.released ? new Date(app.released).getFullYear() : 'TBA'}
                    </span>
                    <span className="game-genres">
                      {app.genres?.slice(0, 2).join(' • ')}
                    </span>
                  </div>

                  <div className="game-platforms">
                    {app.platforms?.slice(0, 3).map(platform => (
                      <span key={platform} className="platform-tag">{platform}</span>
                    ))}
                    {app.platforms && app.platforms.length > 3 && (
                      <span className="platform-more">+{app.platforms.length - 3}</span>
                    )}
                  </div>

                  <button 
                    onClick={() => checkCompatibility(app.id)} 
                    disabled={loading}
                    className="check-btn"
                  >
                    {loading ? (
                      <>
                        <div className="btn-spinner"></div>
                        Checking...
                      </>
                    ) : (
                      <>
                        🚀 Check Compatibility
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <style jsx>{`
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        body {
          background: #0f0f23;
          color: white;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        .container {
          min-height: 100vh;
          background: linear-gradient(135deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%);
          padding: 0;
        }

        .header {
          text-align: center;
          padding: 4rem 2rem 3rem;
          background: linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%);
        }

        .title {
          font-size: 3.5rem;
          font-weight: 800;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          margin: 0 0 0.5rem;
        }

        .title-icon {
          margin-right: 0.5rem;
        }

        .subtitle {
          font-size: 1.3rem;
          color: #a0aec0;
          margin: 0;
        }

        .specs-card {
          background: rgba(255, 255, 255, 0.05);
          backdrop-filter: blur(10px);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 20px;
          padding: 2rem;
          margin: 0 2rem 3rem;
          max-width: 1200px;
          margin-left: auto;
          margin-right: auto;
        }

        .specs-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1.5rem;
        }

        .specs-header h2 {
          color: white;
          margin: 0;
          font-size: 1.5rem;
        }

        .specs-badge {
          background: linear-gradient(135deg, #48bb78, #38a169);
          color: white;
          padding: 0.25rem 0.75rem;
          border-radius: 12px;
          font-size: 0.8rem;
          font-weight: 600;
        }

        .specs-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 1rem;
        }

        .spec-item {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 1rem;
          background: rgba(255, 255, 255, 0.03);
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.05);
        }

        .spec-icon {
          font-size: 1.5rem;
        }

        .spec-info {
          display: flex;
          flex-direction: column;
        }

        .spec-info label {
          color: #a0aec0;
          font-size: 0.8rem;
          margin-bottom: 0.25rem;
        }

        .spec-info span {
          color: white;
          font-weight: 600;
        }

        .popular-section {
          margin: 0 2rem 3rem;
          max-width: 1200px;
          margin-left: auto;
          margin-right: auto;
        }

        .section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1.5rem;
        }

        .section-header h2 {
          color: white;
          margin: 0;
          font-size: 1.8rem;
        }

        .section-badge {
          background: linear-gradient(135deg, #e53e3e, #c53030);
          color: white;
          padding: 0.25rem 0.75rem;
          border-radius: 12px;
          font-size: 0.8rem;
          font-weight: 600;
        }

        .popular-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
          gap: 1.5rem;
        }

        .popular-card {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.05);
          border-radius: 16px;
          overflow: hidden;
          cursor: pointer;
          transition: all 0.3s;
        }

        .popular-card:hover {
          transform: translateY(-5px);
          border-color: rgba(102, 126, 234, 0.3);
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
        }

        .popular-image {
          position: relative;
          height: 160px;
          overflow: hidden;
        }

        .popular-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .popular-rating {
          position: absolute;
          top: 1rem;
          right: 1rem;
          background: rgba(0, 0, 0, 0.8);
          color: white;
          padding: 0.25rem 0.75rem;
          border-radius: 12px;
          font-size: 0.8rem;
          font-weight: 600;
        }

        .popular-content {
          padding: 1.5rem;
        }

        .popular-content h3 {
          color: white;
          font-size: 1.2rem;
          margin: 0 0 0.5rem;
        }

        .popular-content p {
          color: #a0aec0;
          font-size: 0.9rem;
          margin: 0 0 1rem;
        }

        .popular-btn {
          width: 100%;
          padding: 0.75rem;
          background: linear-gradient(135deg, #667eea, #764ba2);
          color: white;
          border: none;
          border-radius: 8px;
          font-weight: 600;
          cursor: pointer;
        }

        .filters-section {
          display: flex;
          gap: 1rem;
          margin: 0 2rem 2rem;
          max-width: 1200px;
          margin-left: auto;
          margin-right: auto;
          flex-wrap: wrap;
        }

        .search-box {
          position: relative;
          flex: 1;
          min-width: 300px;
        }

        .search-icon {
          position: absolute;
          left: 1rem;
          top: 50%;
          transform: translateY(-50%);
          color: #a0aec0;
        }

        .search-input {
          width: 100%;
          padding: 1rem 1rem 1rem 3rem;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 12px;
          color: white;
          font-size: 1rem;
          transition: all 0.3s;
        }

        .search-input:focus {
          outline: none;
          border-color: #667eea;
          box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }

        .search-input::placeholder {
          color: #718096;
        }

        .clear-search {
          position: absolute;
          right: 1rem;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          color: #a0aec0;
          cursor: pointer;
          padding: 0.25rem;
        }

        .genre-select {
          padding: 1rem;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 12px;
          color: white;
          min-width: 200px;
        }

        .games-section {
          margin: 0 2rem 3rem;
          max-width: 1200px;
          margin-left: auto;
          margin-right: auto;
        }

        .games-count {
          color: #a0aec0;
          font-size: 0.9rem;
        }

        .games-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
          gap: 1.5rem;
        }

        .game-card {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.05);
          border-radius: 20px;
          overflow: hidden;
          transition: all 0.3s;
        }

        .game-card:hover {
          transform: translateY(-5px);
          border-color: rgba(102, 126, 234, 0.3);
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
        }

        .game-image {
          position: relative;
          height: 200px;
          overflow: hidden;
        }

        .game-image img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.3s;
        }

        .game-card:hover .game-image img {
          transform: scale(1.05);
        }

        .game-overlay {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: linear-gradient(to bottom, transparent 50%, rgba(0,0,0,0.8) 100%);
          display: flex;
          align-items: flex-end;
          justify-content: flex-end;
          padding: 1rem;
        }

        .game-rating {
          background: rgba(0, 0, 0, 0.7);
          color: white;
          padding: 0.25rem 0.75rem;
          border-radius: 12px;
          font-size: 0.8rem;
          font-weight: 600;
        }

        .game-content {
          padding: 1.5rem;
        }

        .game-title {
          color: white;
          font-size: 1.2rem;
          font-weight: 600;
          margin: 0 0 0.5rem;
          line-height: 1.3;
        }

        .game-meta {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1rem;
        }

        .game-year {
          color: #48bb78;
          font-size: 0.9rem;
          font-weight: 600;
        }

        .game-genres {
          color: #a0aec0;
          font-size: 0.8rem;
        }

        .game-platforms {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          margin-bottom: 1.5rem;
        }

        .platform-tag {
          background: rgba(102, 126, 234, 0.2);
          color: #667eea;
          padding: 0.25rem 0.5rem;
          border-radius: 6px;
          font-size: 0.7rem;
          font-weight: 600;
        }

        .platform-more {
          background: rgba(160, 174, 192, 0.2);
          color: #a0aec0;
          padding: 0.25rem 0.5rem;
          border-radius: 6px;
          font-size: 0.7rem;
        }

        .check-btn {
          width: 100%;
          padding: 1rem;
          background: linear-gradient(135deg, #667eea, #764ba2);
          color: white;
          border: none;
          border-radius: 12px;
          font-size: 1rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
        }

        .check-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 10px 20px rgba(102, 126, 234, 0.3);
        }

        .check-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .btn-spinner {
          width: 16px;
          height: 16px;
          border: 2px solid transparent;
          border-top: 2px solid white;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        .no-games {
          text-align: center;
          padding: 3rem;
          color: #a0aec0;
        }

        .no-games-icon {
          font-size: 3rem;
          margin-bottom: 1rem;
        }

        .error-message {
          text-align: center;
          padding: 3rem;
          background: rgba(254, 215, 215, 0.1);
          border: 1px solid rgba(245, 101, 101, 0.3);
          border-radius: 20px;
          color: #fc8181;
          margin: 2rem;
        }

        .error-icon {
          font-size: 3rem;
          margin-bottom: 1rem;
        }

        .retry-btn {
          background: #e53e3e;
          color: white;
          border: none;
          padding: 0.75rem 1.5rem;
          border-radius: 8px;
          cursor: pointer;
          margin-top: 1rem;
        }

        .loading-state {
          text-align: center;
          padding: 4rem 2rem;
          color: white;
        }

        .loading-spinner {
          width: 60px;
          height: 60px;
          border: 4px solid rgba(255, 255, 255, 0.1);
          border-left: 4px solid #667eea;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin: 0 auto 2rem;
        }

        .loading-dots {
          display: flex;
          justify-content: center;
          gap: 0.5rem;
          margin-top: 1rem;
        }

        .loading-dots span {
          width: 8px;
          height: 8px;
          background: #667eea;
          border-radius: 50%;
          animation: bounce 1.4s infinite ease-in-out;
        }

        .loading-dots span:nth-child(1) { animation-delay: -0.32s; }
        .loading-dots span:nth-child(2) { animation-delay: -0.16s; }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        @keyframes bounce {
          0%, 80%, 100% { transform: scale(0); }
          40% { transform: scale(1); }
        }

        @media (max-width: 768px) {
          .container {
            padding: 0;
          }
          
          .title {
            font-size: 2.5rem;
          }
          
          .specs-card,
          .popular-section,
          .filters-section,
          .games-section {
            margin: 0 1rem 2rem;
          }
          
          .games-grid {
            grid-template-columns: 1fr;
          }
          
          .popular-grid {
            grid-template-columns: 1fr;
          }
          
          .filters-section {
            flex-direction: column;
          }
          
          .search-box {
            min-width: auto;
          }
            // Add this to the existing style section in SystemChecker.js
.loading-state h2 {
  color: white;
  margin: 0 0 0.5rem;
}

.loading-state p {
  color: #a0aec0;
  margin: 0;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

@keyframes bounce {
  0%, 80%, 100% { 
    transform: scale(0);
    opacity: 0.5;
  }
  40% { 
    transform: scale(1);
    opacity: 1;
  }
}
        }

      `}</style>
    </div>
  );
}