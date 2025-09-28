// pages/results/[appId].js
import { useRouter } from "next/router";
import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";
import Head from "next/head";
import Link from "next/link";
import GameSuggestions from "../../components/GameSuggestions";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function ResultsPage() {
  const router = useRouter();
  const { appId } = router.query;
  const [result, setResult] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [currentGame, setCurrentGame] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (appId) {
      loadResult(appId);
      // Load user specs from localStorage for suggestions
      const savedSpecs = localStorage.getItem('userSystemSpecs');
      if (savedSpecs) {
        setUserSpecs(JSON.parse(savedSpecs));
      }
    }
  }, [appId]);

  const [userSpecs, setUserSpecs] = useState(null);

  const loadResult = async (id) => {
    setLoading(true);
    try {
      const stored = localStorage.getItem(`compatibility_result_${id}`);
      if (stored) {
        const resultData = JSON.parse(stored);
        setResult(resultData);
        setCurrentGame(resultData.app);
        loadSuggestions(resultData.app);
      } else {
        setError("Results not found. Please run compatibility check.");
      }
    } catch (err) {
      console.error(err);
      setError("Failed to load compatibility results.");
    } finally {
      setLoading(false);
    }
  };

  async function loadSuggestions(game) {
    try {
      const { data, error } = await supabase
        .from("apps")
        .select("id, rawg_id, name, background_image, genres, requirements, metacritic")
        .eq("is_approved", true)
        .neq("id", game.id)
        .limit(6);

      if (!error && data) {
        setSuggestions(data);
      }
    } catch (err) {
      console.error("Error loading suggestions:", err);
    }
  }

  if (loading)
    return (
      <div className="container">
        <div style={{ padding: "6rem 0", textAlign: "center" }}>
          <div className="card card-sm">
            <h3 className="page-title">Loading compatibility...</h3>
            <p className="page-sub">Fetching your saved results</p>
          </div>
        </div>
      </div>
    );

  if (error || !result)
    return (
      <div className="container">
        <div className="card" style={{ textAlign: "center" }}>
          <h2 className="page-title">No Results</h2>
          <p className="page-sub">{error || "No compatibility result found."}</p>
          <div style={{ marginTop: "1rem" }}>
            <Link href="/" className="btn btn-ghost">← Back</Link>
          </div>
        </div>
      </div>
    );

  return (
    <>
      <Head>
        <title>{result.app.name} — Compatibility</title>
        <meta name="description" content={`Compatibility results for ${result.app.name}`} />
      </Head>

      <main className="container">
        {/* Back Navigation */}
        <div style={{ marginBottom: '2rem' }}>
          <Link href="/" className="btn btn-ghost" style={{ marginBottom: '1rem' }}>
            ← Back to Home
          </Link>
        </div>

        <div className="page-header">
          <div>
            <div className="page-title">{result.app.name}</div>
            <div className="page-sub">Detailed compatibility analysis & recommendations</div>
          </div>
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: 'wrap' }}>
            <Link href="/compare" className="btn btn-ghost">Compare Games</Link>
            <button onClick={() => window.print()} className="btn btn-primary">Print</button>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "1rem" }}>
          <div className="card grid-2">
            {/* Left: Image */}
            <div>
              <div className="game-image">
                <img src={result.app.background_image} alt={result.app.name} />
              </div>

              <div style={{ marginTop: 12 }}>
                <div className="kv">
                  <div className="p-sm">Release</div>
                  <div>{result.app.released || "TBA"}</div>
                </div>
                <div style={{ height: 8 }} />
                <div className="kv">
                  <div className="p-sm">Platforms</div>
                  <div>{result.app.platforms?.join(", ") || "Unknown"}</div>
                </div>
                <div style={{ height: 8 }} />
                <div className="kv">
                  <div className="p-sm">Genres</div>
                  <div>{result.app.genres?.join(", ") || "—"}</div>
                </div>
              </div>

              {/* Compare Section */}
              <div style={{ marginTop: '2rem', padding: '1rem', background: 'var(--bg-200)', borderRadius: 'var(--radius-md)' }}>
                <h4 style={{ margin: '0 0 1rem 0' }}>Compare with Similar Games</h4>
                <div style={{ display: 'flex', gap: '0.5rem', flexDirection: 'column' }}>
                  <Link 
                    href={`/compare?game1=${result.app.rawg_id || result.app.id}&game2=${suggestions[0]?.rawg_id || suggestions[0]?.id}`}
                    className="btn btn-primary"
                    style={{ justifyContent: 'center', fontSize: '0.9rem' }}
                  >
                    Compare with Top Alternative
                  </Link>
                  <Link 
                    href="/compare"
                    className="btn btn-ghost"
                    style={{ justifyContent: 'center', fontSize: '0.9rem' }}
                  >
                    Compare Multiple Games
                  </Link>
                </div>
              </div>
            </div>

            {/* Right: Score + info */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
                <ScoreCircle score={result.compatibility.score} verdict={result.compatibility.verdict} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <h2 style={{ margin:0 }}>{result.app.name}</h2>
                    <div className="badge">{result.compatibility.verdict}</div>
                  </div>

                  <div style={{ height: 8 }} />
                  <div className="status-grid">
                    <div className="status">
                      <div style={{ width: 44, textAlign:"center" }}>{result.compatibility.meetsMin ? "✅" : "❌"}</div>
                      <div>
                        <div className="label p-sm">Minimum Requirements</div>
                        <div className="value">{result.compatibility.meetsMin ? "Met" : "Not Met"}</div>
                      </div>
                    </div>
                    <div className="status">
                      <div style={{ width: 44, textAlign:"center" }}>{result.compatibility.meetsRecommended ? "✅" : "⚠️"}</div>
                      <div>
                        <div className="label p-sm">Recommended Requirements</div>
                        <div className="value">{result.compatibility.meetsRecommended ? "Met" : "Not Met"}</div>
                      </div>
                    </div>
                  </div>

                </div>
              </div>

              <div className="card card-sm">
                <h4 style={{ margin: "0 0 .5rem 0" }}>Recommendations</h4>
                <RecommendationsList compatibility={result.compatibility} appName={result.app.name} />
              </div>

              <div style={{ marginTop: "auto", display: 'flex', gap: '0.5rem', flexDirection: 'column' }}>
                <Link href="/" className="btn btn-primary">Check another game</Link>
                {suggestions.length > 0 && (
                  <Link 
                    href={`/results/${suggestions[0].rawg_id || suggestions[0].id}`}
                    className="btn btn-ghost"
                  >
                    Try: {suggestions[0].name}
                  </Link>
                )}
              </div>
            </div>
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0 }}>System Requirements Comparison</h3>

            <div className="req-table" style={{ marginTop: 12 }}>
              <div className="req-row header">
                <div className="req-cell">Component</div>
                <div className="req-cell">Your System</div>
                <div className="req-cell">Minimum</div>
                <div className="req-cell">Recommended</div>
              </div>

              <RequirementsRows result={result} />
            </div>
          </div>

          {/* Game Suggestions Component */}
          {currentGame && suggestions.length > 0 && (
            <GameSuggestions 
              currentGame={currentGame}
              suggestions={suggestions}
              userSpecs={userSpecs}
            />
          )}

          {/* Direct Comparison Cards */}
          {suggestions.length > 0 && (
            <div className="card">
              <h3 style={{ marginTop: 0 }}>Compare with Similar Games</h3>
              <p style={{ color: "var(--muted)", marginBottom: "1.5rem" }}>
                See how {result.app.name} compares to other games in your library
              </p>
              
              <div className="recs-grid">
                {suggestions.slice(0, 4).map((game) => (
                  <div key={game.id} className="card card-sm" style={{ textAlign: 'center' }}>
                    <div className="game-image" style={{ height: '100px', marginBottom: '12px', borderRadius: '8px' }}>
                      <img 
                        src={game.background_image} 
                        alt={game.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </div>
                    <h4 style={{ margin: '0 0 8px 0', fontSize: '0.9rem' }}>{game.name}</h4>
                    <div style={{ color: 'var(--muted)', fontSize: '0.7rem', marginBottom: '12px' }}>
                      {(game.genres || []).slice(0, 2).join(', ')}
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem', flexDirection: 'column' }}>
                      <Link 
                        href={`/results/${game.rawg_id || game.id}`}
                        className="btn btn-primary"
                        style={{ padding: '0.4rem 0.8rem', fontSize: '0.7rem' }}
                      >
                        Check Compatibility
                      </Link>
                      <Link 
                        href={`/compare?game1=${result.app.rawg_id || result.app.id}&game2=${game.rawg_id || game.id}`}
                        className="btn btn-ghost"
                        style={{ padding: '0.4rem 0.8rem', fontSize: '0.7rem' }}
                      >
                        Compare
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="card">
            <h3 style={{ marginTop: 0 }}>Game Details</h3>
            <p style={{ color: "var(--muted)", lineHeight: 1.6 }}>{result.app.description || "No description available."}</p>
          </div>
        </div>
      </main>
    </>
  );
}

/* ---------- Helpers ---------- */

function ScoreCircle({ score = 0, verdict = "Unknown" }) {
  // pick a color
  const color = score >= 90 ? "var(--success)" : score >= 75 ? "var(--accent-1)" : score >= 60 ? "var(--warning)" : "var(--danger)";
  const style = { ["--score"]: score, ["--ring-color"]: color };
  return (
    <div className="score-wrap">
      <div className="score-ring" data-score={score} style={style}>
        <div className="score-inner">
          <div style={{ fontSize: 30 }}>{score}</div>
          <div style={{ fontSize: 13, opacity: .9 }}>{verdict}</div>
        </div>
      </div>
    </div>
  );
}

function RecommendationsList({ compatibility, appName }) {
  const recs = [];
  if (!compatibility.meetsMin) {
    recs.push({ title: "System Upgrade Recommended", text: `Your system does not meet the minimum requirements for ${appName}. Consider upgrading critical hardware.` , tone: "danger"});
  } else if (!compatibility.meetsRecommended) {
    recs.push({ title: "Optimization Suggested", text: `You meet minimums but not recommended—consider lowering settings or upgrading a component.`, tone: "warning"});
  } else {
    recs.push({ title: "Ready to Play", text: `Your system exceeds recommended requirements — enjoy!`, tone: "success"});
  }

  compatibility.bottlenecks.forEach(b => {
    const map = {
      cpu: "CPU upgrade will help CPU-bound workloads.",
      gpu: "GPU upgrade will boost graphics and frame rate.",
      ram: "Add RAM to improve multitasking and large scenes.",
      storage: "Ensure you have an SSD and free space for game installs.",
      os: "Your OS may need updating to the version required by the game."
    };
    recs.push({ title: `${b.toUpperCase()} improvement`, text: map[b] || `Consider upgrading ${b}.`, tone: "info"});
  });

  return (
    <div className="recs-grid">
      {recs.map((r, i) => (
        <div key={i} className="status" style={{ borderLeft: `4px solid ${r.tone === "success" ? "var(--success)" : r.tone === "warning" ? "var(--warning)" : r.tone === "danger" ? "var(--danger)" : "var(--accent-1)"}` }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700 }}>{r.title}</div>
            <div style={{ color: "var(--muted)", marginTop: 4 }}>{r.text}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function RequirementsRows({ result }) {
  const { app, userSpecs } = result;
  const min = app.min_requirements || {};
  const rec = app.recommended_requirements || {};

  const reqs = [
    { component: "OS", user: userSpecs.os, min: min.os || "Not specified", rec: rec.os || "Not specified" },
    { component: "Processor", user: `${userSpecs.cpuCores} cores`, min: min.processor || "Not specified", rec: rec.processor || "Not specified" },
    { component: "Memory", user: `${userSpecs.ramGb} GB`, min: min.memory || "Not specified", rec: rec.memory || "Not specified" },
    { component: "Graphics", user: `${userSpecs.gpuVram} GB (${userSpecs.gpu})`, min: min.graphics || "Not specified", rec: rec.graphics || "Not specified" },
    { component: "Storage", user: `${userSpecs.storageGb} GB available`, min: min.storage || "Not specified", rec: rec.storage || "Not specified" },
  ];

  return reqs.map((r, i) => (
    <div className="req-row" key={i}>
      <div className="req-cell comp">{r.component}</div>
      <div className="req-cell user">{r.user}</div>
      <div className="req-cell min">{r.min}</div>
      <div className="req-cell recommended">{r.rec}</div>
    </div>
  ));
}