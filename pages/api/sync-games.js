// pages/api/sync-games.js
import { RAWGSync } from '../../scripts/sync-rawg';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Simple authentication (you might want to enhance this)
  const authHeader = req.headers.authorization;
  if (authHeader !== `Bearer ${process.env.API_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const sync = new RAWGSync();
    await sync.syncGames();
    
    res.status(200).json({ 
      success: true, 
      added: sync.addedCount, 
      updated: sync.updatedCount 
    });
  } catch (error) {
    console.error('API sync error:', error);
    res.status(500).json({ error: 'Sync failed' });
  }
}