import { Item } from '../types';

const STORAGE_KEY = 'app_posted_items';
const RESOLVED_KEY = 'app_resolved_item_ids';

export const defaultItems: Item[] = [
  {
    id: 'item-1',
    title: 'Blue Hydro Flask Bottle',
    category: 'Other',
    location: 'Central Library, 2nd Floor',
    date: '2026-08-01',
    type: 'lost',
    timeAgo: '2 hours ago',
    imageUrl: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=500&auto=format&fit=crop&q=60',
    description: 'Dark blue insulated water bottle with university stickers on the side. Left near study table 4.',
    ownerName: 'Ali Khan',
  },
  {
    id: 'item-2',
    title: 'Black Leather Wallet & Student ID',
    category: 'Keys & Wallets',
    location: 'Main Cafeteria',
    date: '2026-08-02',
    type: 'found',
    timeAgo: '5 hours ago',
    imageUrl: 'https://images.unsplash.com/photo-1627123424574-724758594e93?w=500&auto=format&fit=crop&q=60',
    description: 'Found a black leather wallet containing a student ID card and cash on cafeteria table.',
    ownerName: 'Sara Ahmed',
  },
  {
    id: 'item-3',
    title: 'AirPods Pro with White Case',
    category: 'Electronics',
    location: 'Science Block Lab 3',
    date: '2026-08-02',
    type: 'found',
    timeAgo: '1 day ago',
    imageUrl: 'https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=500&auto=format&fit=crop&q=60',
    description: 'AirPods Pro 2nd Gen in a white silicone case found on computer desk in Lab 3.',
    ownerName: 'Hassan Raza',
  },
];

export const getStoredItems = (): Item[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultItems));
      return defaultItems;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.error('Failed to parse stored items:', err);
    return defaultItems;
  }
};

export const addStoredItem = (item: Item): Item[] => {
  const current = getStoredItems();
  const updated = [item, ...current];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to save item:', err);
  }
  return updated;
};

export const deleteStoredItem = (id: string): Item[] => {
  const current = getStoredItems();
  const updated = current.filter((i) => i.id !== id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to delete item:', err);
  }
  return updated;
};

export const getResolvedItemIds = (): string[] => {
  try {
    const raw = localStorage.getItem(RESOLVED_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    return [];
  }
};

export const markItemResolvedInStorage = (id: string): string[] => {
  const current = getResolvedItemIds();
  if (!current.includes(id)) {
    const updated = [...current, id];
    try {
      localStorage.setItem(RESOLVED_KEY, JSON.stringify(updated));
    } catch (err) {
      console.error('Failed to save resolved state:', err);
    }
    return updated;
  }
  return current;
};
