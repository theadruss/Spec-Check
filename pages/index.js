// pages/index.js
import Head from 'next/head';
import SystemChecker from '../components/SystemChecker';
import AdSense from '../components/AdSense';

export default function Home() {
  return (
    <>
      <Head>
        <title>System Specs Checker - Check Game Compatibility</title>
        <meta name="description" content="Check if your PC can run games and applications. Compare system requirements and get compatibility scores." />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
        <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX" crossOrigin="anonymous"></script>
      </Head>

      <main>
        <SystemChecker />
        <div className="ad-container">
          <AdSense slot="1234567890" />
        </div>

        {/* Example area for app cards / admin UI — keep markup here if used */}
        <section className="apps-grid" aria-label="apps grid">
          {/* App cards would be rendered here by your existing logic (if any) */}
        </section>
      </main>

      {/* Scoped styles only: converted to a cohesive light theme */}
      <style jsx>{`
        /* small ad container */
        .ad-container {
          margin: 2rem auto;
          max-width: 728px;
          text-align: center;
        }

        /* SPECIFIC: Specs panel (page-local) */
        .specs-panel {
          background: #ffffff;
          padding: 1.5rem;
          border-radius: 10px;
          box-shadow: 0 6px 18px rgba(16, 24, 40, 0.06);
          margin-bottom: 2rem;
          border: 1px solid #eef2ff; /* subtle edge */
        }

        .specs-panel h2 {
          margin-bottom: 1rem;
          color: #374151; /* slate-700 */
          font-weight: 600;
          font-size: 1.05rem;
        }

        .specs-panel pre {
          background: #f8fafc;
          padding: 1rem;
          border-radius: 8px;
          overflow-x: auto;
          font-size: 0.9rem;
          border: 1px solid #eef2ff;
        }

        /* Apps grid & cards — scoped; keeps visual card behavior without touching global .card */
        .apps-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
          gap: 1.5rem;
          margin: 2rem 0;
        }

        .app-card {
          background: #ffffff;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 8px 24px rgba(16, 24, 40, 0.04);
          transition: transform 0.18s ease, box-shadow 0.18s ease;
          display: flex;
          flex-direction: column;
          border: 1px solid #f1f5f9; /* light border */
        }

        .app-card:hover {
          transform: translateY(-6px);
          box-shadow: 0 18px 40px rgba(16, 24, 40, 0.06);
        }

        .app-card img {
          width: 100%;
          height: 200px;
          object-fit: cover;
          display: block;
          background: linear-gradient(180deg,#eef2ff,#ffffff);
        }

        .app-card h3 {
          padding: 1rem;
          font-size: 1.05rem;
          color: #111827; /* gray-900 */
          margin: 0;
        }

        /* Button inside card: keep scoped so it doesn't override .btn styles in globals */
        .app-card button {
          width: 100%;
          padding: 0.75rem;
          background: linear-gradient(90deg, #6366f1, #8b5cf6); /* indigo-violet */
          color: white;
          border: none;
          border-radius: 0 0 12px 12px;
          cursor: pointer;
          font-size: 1rem;
          transition: filter 0.12s ease, transform 0.12s ease;
        }
        .app-card button:hover:not(:disabled) {
          filter: brightness(0.96);
          transform: translateY(-2px);
        }
        .app-card button:disabled {
          background: #cbd5e1;
          cursor: not-allowed;
        }

        /* Result panel (scoped) */
        .result-panel {
          background: #ffffff;
          padding: 2rem;
          border-radius: 12px;
          box-shadow: 0 12px 30px rgba(16, 24, 40, 0.05);
          margin-top: 2rem;
          border: 1px solid #eef2ff;
        }

        .result-panel h2 {
          margin-bottom: 1.25rem;
          color: #0f172a; /* near-black slate */
          font-size: 1.15rem;
        }

        /* Score badges scoped (keeps different color buckets local to this page) */
        .score {
          font-size: 1.5rem;
          font-weight: 700;
          text-align: center;
          padding: 0.75rem;
          border-radius: 8px;
          margin-bottom: 1rem;
        }

        .score-90 { background: #d1fae5; color: #065f46; } /* green */
        .score-75 { background: #fff7ed; color: #7c2d12; } /* warm */
        .score-60 { background: #fffbeb; color: #713f12; } /* amber */
        .score-40 { background: #eef2ff; color: #3730a3; } /* indigo */
        .score-0  { background: #fff1f2; color: #7f1d1d; } /* red-tint */

        /* Bottleneck box (scoped) */
        .bottlenecks {
          background: #fff7f7;
          padding: 1rem;
          border-radius: 8px;
          border-left: 4px solid #ef4444; /* red */
          color: #7f1d1d;
        }

        /* Admin / apps-list scoped layout (kept from original) */
        .admin-container {
          max-width: 1000px;
          margin: 0 auto;
          padding: 2rem;
        }

        .apps-list {
          display: flex;
          flex-direction: column;
          gap: 1.25rem;
        }

        .app-item {
          background: #ffffff;
          padding: 1.25rem;
          border-radius: 10px;
          box-shadow: 0 8px 20px rgba(16, 24, 40, 0.04);
          border: 1px solid #f1f5f9;
        }

        .app-item h3 {
          margin-bottom: 0.5rem;
          color: #0f172a;
        }

        .app-item p {
          color: #6b7280;
          margin-bottom: 0.75rem;
        }

        .app-item button {
          margin-right: 0.5rem;
          padding: 0.45rem 0.9rem;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-size: 0.9rem;
        }

        .app-item button:first-of-type {
          background: #10b981;
          color: white;
        }

        .app-item button:last-of-type {
          background: linear-gradient(90deg, #6366f1, #8b5cf6);
          color: white;
        }

        /* Requirements editor (scoped) */
        .requirements-editor {
          margin-top: 1rem;
          padding: 1rem;
          background: #f8fafc;
          border-radius: 8px;
          border: 1px solid #eef2ff;
        }

        .requirements-editor h4 {
          margin-bottom: 0.75rem;
          color: #374151;
        }

        .requirements-editor input {
          display: block;
          width: 100%;
          padding: 0.5rem;
          margin-bottom: 0.5rem;
          border: 1px solid #e6eefc;
          border-radius: 8px;
        }

        .requirements-editor button {
          margin-right: 0.5rem;
          padding: 0.45rem 0.9rem;
          border: none;
          border-radius: 8px;
          cursor: pointer;
        }

        .requirements-editor button:first-of-type {
          background: #10b981;
          color: white;
        }

        .requirements-editor button:last-of-type {
          background: #9ca3af;
          color: white;
        }

        /* small responsive tweaks */
        @media (max-width: 720px) {
          .apps-grid {
            grid-template-columns: 1fr;
          }
          .app-card img {
            height: 160px;
          }
        }
      `}</style>
    </>
  );
}
