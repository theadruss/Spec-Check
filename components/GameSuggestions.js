// components/GameSuggestions.js
import Link from "next/link";

export default function GameSuggestions({ currentGame, suggestions, userSpecs }) {
  if (!suggestions || suggestions.length === 0) return null;

  const getPerformanceLevel = (game) => {
    // This would be calculated based on user specs vs game requirements
    // For now, using mock data
    const performanceScore = game.performance_score || Math.random();
    
    if (performanceScore > 0.7) return 'better';
    if (performanceScore > 0.4) return 'similar';
    return 'worse';
  };

  const getPerformanceColor = (level) => {
    switch (level) {
      case 'better': return 'performance-better';
      case 'similar': return 'performance-similar';
      default: return 'performance-worse';
    }
  };

  const getPerformanceText = (level) => {
    switch (level) {
      case 'better': return 'Better Performance';
      case 'similar': return 'Similar Performance';
      default: return 'Lower Performance';
    }
  };

  return (
    <div className="comparison-section">
      <h3 style={{ marginBottom: '1rem' }}>Alternative Games That Might Run Better</h3>
      <p style={{ color: 'var(--muted)', marginBottom: '1.5rem' }}>
        Based on your system specs, these games should perform well:
      </p>
      
      <div className="suggestions-grid">
        {suggestions.slice(0, 4).map((game) => {
          const performance = getPerformanceLevel(game);
          return (
            <div
              key={game.id}
              className={`suggestion-card ${performance === 'better' ? 'better-performance' : 'similar-performance'}`}
            >
              <div className={`performance-badge ${getPerformanceColor(performance)}`}>
                {getPerformanceText(performance)}
              </div>
              
              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <div className="game-image" style={{ width: '80px', height: '80px', borderRadius: '8px', flexShrink: 0 }}>
                  <img
                    src={game.background_image}
                    alt={game.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
                
                <div style={{ flex: 1 }}>
                  <h4 style={{ margin: '0 0 4px 0', fontSize: '0.95rem' }}>{game.name}</h4>
                  <p style={{ color: 'var(--muted)', fontSize: '0.8rem', margin: '0 0 8px 0' }}>
                    {(game.genres || []).slice(0, 2).join(', ')}
                  </p>
                  
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <Link
                      href={`/results/${game.rawg_id || game.id}`}
                      className="btn btn-primary"
                      style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                    >
                      Check Compatibility
                    </Link>
                    <button
                      className="btn btn-ghost"
                      style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
                      onClick={() => window.location.href = `/compare?game1=${currentGame.rawg_id}&game2=${game.rawg_id}`}
                    >
                      Compare
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}