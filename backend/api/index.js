const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://bxzuwioickdmbvifurqm.supabase.co';
const SUPABASE_SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE || 'sb_secret_Yua9Z2SQcsx-LoLbvmGs9w_C3npQxB-';

const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE);

// ── Health Check ──────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── Items API ─────────────────────────────────────────────────
app.get('/api/items', async (req, res) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('items')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json({ success: true, items: data || [] });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/items', async (req, res) => {
  try {
    const itemData = req.body;
    const { data, error } = await supabaseAdmin
      .from('items')
      .insert([itemData])
      .select()
      .single();

    if (error) throw error;
    res.json({ success: true, item: data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.delete('/api/items/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabaseAdmin
      .from('items')
      .delete()
      .eq('id', id);

    if (error) throw error;
    res.json({ success: true, message: 'Item deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ── Chat API ──────────────────────────────────────────────────
app.get('/api/chats/:itemId', async (req, res) => {
  try {
    const { itemId } = req.params;
    const { data, error } = await supabaseAdmin
      .from('chats')
      .select('*')
      .eq('item_id', itemId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    res.json({ success: true, chats: data || [] });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/chats', async (req, res) => {
  try {
    const { item_id, sender_email, sender_name, message } = req.body;
    const { data, error } = await supabaseAdmin
      .from('chats')
      .insert([{ item_id, sender_email, sender_name, message }])
      .select()
      .single();

    if (error) throw error;
    res.json({ success: true, chat: data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Export Express App for Vercel Serverless
module.exports = app;

if (process.env.NODE_ENV !== 'production' && require.main === module) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`Backend server running on port ${PORT}`);
  });
}
