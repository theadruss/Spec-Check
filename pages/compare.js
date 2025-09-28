// pages/compare.js
import { useRouter } from 'next/router';
import { useState, useEffect } from 'react';
import { createClient } from "@supabase/supabase-js";
import Head from "next/head";
import Link from "next/link";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function Compare() {
  const router = useRouter();
  const { game1, game2 } = router.query;
  
  const [games, setGames] = useState([]);
  const [selectedGames, setSelectedGames] = useState([]);
  const [comparisonData, setComparisonData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadGames();
  }, []);

  useEffect(() => {
    if (game1 && game2 && games.length > 0) {
      const game1Data = games.find(g => g.rawg_id == game1);
      const game2Data = games.find(g => g.rawg_id == game2);
      if (game1Data && game2Data) {
        setSelectedGames([game1Data, game2Data]);
        compareGames(game1Data, game2Data);
      }
    }
  }, [game1, game2, games]);

  async function loadGames() {
    try {
      const { data, error } = await supabase
        .from("apps")
        .select("id, rawg_id, name, background_image, metacritic, platforms, genres, requirements")
        .eq("is_approved", true)
        .limit(50);

      if (!error && data) {
        setGames(data);
      }
    } catch (err) {
      console.error("Error loading games:", err);
    } finally {
      setLoading(false);
    }
  }

  function compareGames(game1, game2) {
    // Mock comparison logic - you would implement real comparison based on requirements
    const game1Score = calculatePerformanceScore(game1);
    const game2Score = calculatePerformanceScore(game2);
    
    setComparisonData({
      game1: { ...game1, performanceScore: game1Score },
      game2: { ...game2, performanceScore: game2Score },
      winner: game1Score > game2Score ? game1 : game2Score > game1Score ? game2 : null
    });
  }

  function calculatePerformanceScore(game) {
    // Mock performance calculation based on requirements complexity
    // In real implementation, this would compare against user specs
    const requirements = game.requirements || {};
    const minReq = requirements.minimum || "";
    const recReq = requirements.recommended || "";
    
    let score = 50; // Base score
    
    // Simple heuristic based on requirements text length and keywords
    if (minReq.includes('RTX') || recReq.includes('RTX')) score -= 20;
    if (minReq.includes('GTX 1060') || minReq.includes('RX 580')) score += 10;
    if (minReq.includes('8GB') && !minReq.includes('16GB')) score += 15;
    if (minReq.includes('i5') || minReq.includes('Ryzen 5')) score += 10;
    
    return Math.max(0, Math.min(100, score + Math.random() * 20));
  }

  const toggleGameSelection = (game) => {
    if (selectedGames.find(g => g.id === game.id)) {
      setSelectedGames(selectedGames.filter(g => g.id !== game.id));
    } else if (selectedGames.length < 2) {
      setSelectedGames([...selectedGames, game]);
    }
  };

  const handleCompare = () => {
    if (selectedGames.length === 2) {
      compareGames(selectedGames[0], selectedGames[1]);
      router.push(`/compare?game1=${selectedGames[0].rawg_id}&game2=${selectedGames[1].rawg_id}`, undefined, { shallow: true });
    }
  };

  return (
    <>
      <Head>
        <title>Compare Games - Can I Run It</title>
      </Head>

      <main className="container" style={{ maxWidth: "1200px", margin: "0 auto" }}>
        <div style={{ marginBottom: '2rem' }}>
          <Link href="/" className="btn btn-ghost" style={{ marginBottom: '1rem' }}>
            ← Back to Home
          </Link>
          <h1 className="page-title">Compare Games</h1>
          <p className="page-sub">See which game will run better on your system</p>
        </div>

        {/* Game Selection */}
        <div className="comparison-section">
          <h3>Select Two Games to Compare</h3>
          <div className="comparison-grid">
            {games.map((game) => (
              <div
                key={game.id}
                className={`comparison-card ${selectedGames.find(g => g.id === game.id) ? 'selected' : ''}`}
                onClick={() => toggleGameSelection(game)}
              >
                <div className="game-image" style={{ height: '120px', marginBottom: '12px' }}>
                  <img src={game.background_image} alt={game.name} />
                </div>
                <h4 style={{ margin: '0 0 8px 0', fontSize: '1rem' }}>{game.name}</h4>
                <div style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>
                  {(game.genres || []).slice(0, 2).join(', ')}
                </div>
              </div>
            ))}
          </div>

          {selectedGames.length === 2 && (
            <div className="comparison-actions">
              <button className="btn btn-primary" onClick={handleCompare}>
                Compare Selected Games
              </button>
            </div>
          )}
        </div>

        {/* Comparison Results */}
        {comparisonData && (
          <div className="comparison-section">
            <h3>Comparison Results</h3>
            
            <div className="score-comparison">
              <div className="comparison-score">
                <h4>{comparisonData.game1.name}</h4>
                <div className="score-wrap" style={{ width: '100px', height: '100px' }}>
                  <div 
                    className="score-ring"
                    style={{ '--score': comparisonData.game1.performanceScore, '--ring-color': 'var(--accent-1)' }}
                  >
                    <div className="score-inner">
                      <span style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                        {Math.round(comparisonData.game1.performanceScore)}
                      </span>
                    </div>
                  </div>
                </div>
                {comparisonData.winner?.id === comparisonData.game1.id && (
                  <div className="winner-badge">Better Performance</div>
                )}
              </div>

              <div style={{ fontSize: '2rem', color: 'var(--muted)' }}>VS</div>

              <div className="comparison-score">
                <h4>{comparisonData.game2.name}</h4>
                <div className="score-wrap" style={{ width: '100px', height: '100px' }}>
                  <div 
                    className="score-ring"
                    style={{ '--score': comparisonData.game2.performanceScore, '--ring-color': 'var(--accent-2)' }}
                  >
                    <div className="score-inner">
                      <span style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                        {Math.round(comparisonData.game2.performanceScore)}
                      </span>
                    </div>
                  </div>
                </div>
                {comparisonData.winner?.id === comparisonData.game2.id && (
                  <div className="winner-badge">Better Performance</div>
                )}
              </div>
            </div>

            <div className="requirements-comparison">
              <div className="comparison-column">
                <h4>{comparisonData.game1.name} Requirements</h4>
                {/* Add actual requirement comparison here */}
                <div className="requirement-item">
                  <span className="requirement-label">CPU:</span>
                  <span className="requirement-value">Intel i5-8400</span>
                </div>
                <div className="requirement-item">
                  <span className="requirement-label">GPU:</span>
                  <span className="requirement-value">GTX 1060</span>
                </div>
                <div className="requirement-item">
                  <span className="requirement-label">RAM:</span>
                  <span className="requirement-value">8GB</span>
                </div>
              </div>

              <div className="comparison-column">
                <h4>{comparisonData.game2.name} Requirements</h4>
                <div className="requirement-item">
                  <span className="requirement-label">CPU:</span>
                  <span className="requirement-value">Intel i5-9400</span>
                </div>
                <div className="requirement-item">
                  <span className="requirement-label">GPU:</span>
                  <span className="requirement-value">GTX 1660</span>
                </div>
                <div className="requirement-item">
                  <span className="requirement-label">RAM:</span>
                  <span className="requirement-value">12GB</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </>
  );
}