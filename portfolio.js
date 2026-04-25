import supabase from './_supabase.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('portfolio')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return res.status(200).json(data || []);
    }

    if (req.method === 'POST') {
      const { symbol, name, quantity, buy_price, exchange } = req.body;
      if (!symbol || !quantity || !buy_price) {
        return res.status(400).json({ error: 'symbol, quantity, buy_price required' });
      }
      const { data, error } = await supabase
        .from('portfolio')
        .insert({ symbol, name: name || symbol, quantity, buy_price, exchange: exchange || 'NSE' })
        .select()
        .single();
      if (error) throw error;
      return res.status(201).json(data);
    }

    if (req.method === 'PUT') {
      const { id, quantity, buy_price } = req.body;
      if (!id) return res.status(400).json({ error: 'id required' });
      const updates = {};
      if (quantity != null) updates.quantity = quantity;
      if (buy_price != null) updates.buy_price = buy_price;
      const { data, error } = await supabase
        .from('portfolio')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return res.status(200).json(data);
    }

    if (req.method === 'DELETE') {
      const { id } = req.body;
      if (!id) return res.status(400).json({ error: 'id required' });
      const { error } = await supabase
        .from('portfolio')
        .delete()
        .eq('id', id);
      if (error) throw error;
      return res.status(200).json({ ok: true });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Portfolio API error:', err);
    res.status(500).json({ error: err.message });
  }
}