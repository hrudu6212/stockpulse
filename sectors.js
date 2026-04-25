import supabase from './_supabase.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('indian_stocks')
        .select('sector')
        .order('sector');
      if (error) throw error;
      const sectors = [...new Set(data.map(d => d.sector).filter(Boolean))];
      return res.status(200).json(sectors);
    }
    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Sectors API error:', err);
    res.status(500).json({ error: err.message });
  }
}