import { supabase } from '../lib/supabase';

export interface ItemRow {
  id: string;
  title: string;
  category: string;
  type: 'lost' | 'found';
  location: string;
  date: string;
  description: string;
  image_url: string | null;
  status: string;
  owner_id: string | null;
  owner_name: string | null;
  created_at: string;
}

// ── Fetch all items ──────────────────────────────────────
export const fetchItems = async (): Promise<ItemRow[]> => {
  const { data, error } = await supabase
    .from('items')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) { console.error('fetchItems error:', error); return []; }
  return data ?? [];
};

// ── Fetch items by owner ─────────────────────────────────
export const fetchMyItems = async (ownerId: string): Promise<ItemRow[]> => {
  const { data, error } = await supabase
    .from('items')
    .select('*')
    .eq('owner_id', ownerId)
    .order('created_at', { ascending: false });
  if (error) { console.error('fetchMyItems error:', error); return []; }
  return data ?? [];
};

// ── Add item ─────────────────────────────────────────────
export const addItem = async (item: Omit<ItemRow, 'id' | 'created_at'>): Promise<ItemRow | null> => {
  const { data, error } = await supabase
    .from('items')
    .insert([item])
    .select()
    .single();
  if (error) { console.error('addItem error:', error); return null; }
  return data;
};

// ── Update item status ────────────────────────────────────
export const updateItemStatus = async (id: string, status: string): Promise<boolean> => {
  const { error } = await supabase
    .from('items')
    .update({ status })
    .eq('id', id);
  if (error) { console.error('updateItemStatus error:', error); return false; }
  return true;
};

// ── Delete item ───────────────────────────────────────────
export const deleteItem = async (id: string): Promise<boolean> => {
  const { error } = await supabase
    .from('items')
    .delete()
    .eq('id', id);
  if (error) { console.error('deleteItem error:', error); return false; }
  return true;
};

// ── Search items ──────────────────────────────────────────
export const searchItems = async (query: string, type?: string): Promise<ItemRow[]> => {
  let q = supabase
    .from('items')
    .select('*')
    .or(`title.ilike.%${query}%,description.ilike.%${query}%,location.ilike.%${query}%`);
  if (type && type !== 'all') q = q.eq('type', type);
  const { data, error } = await q.order('created_at', { ascending: false });
  if (error) { console.error('searchItems error:', error); return []; }
  return data ?? [];
};

// ── Fetch item by ID ─────────────────────────────────────
export const fetchItemById = async (id: string): Promise<ItemRow | null> => {
  const { data, error } = await supabase
    .from('items')
    .select('*')
    .eq('id', id)
    .single();
  if (error) { console.error('fetchItemById error:', error); return null; }
  return data;
};

// ── Helper to format time ago ────────────────────────────
export const formatTimeAgo = (createdAt: string): string => {
  if (!createdAt) return 'Recently';
  const diffMs = Date.now() - new Date(createdAt).getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
};

// ── Helper to map DB row to frontend Item type ─────────
export const mapRowToItem = (row: ItemRow): import('../types').Item => ({
  id: row.id,
  title: row.title,
  category: row.category,
  location: row.location,
  date: row.date,
  type: row.type,
  timeAgo: formatTimeAgo(row.created_at),
  imageUrl: row.image_url || (row.type === 'lost'
    ? 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=500&auto=format&fit=crop&q=60'
    : 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=500&auto=format&fit=crop&q=60'),
  description: row.description || '',
  ownerName: row.owner_name || 'Student User',
  status: row.status || 'active',
});

