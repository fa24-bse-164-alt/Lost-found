import React, { useState, useEffect } from 'react';
import { ScreenId, TransitionType, Item } from '../../types';
import {
  getStoredItems,
  deleteStoredItem,
  getResolvedItemIds,
  markItemResolvedInStorage,
} from '../../data/itemsStorage';
import {
  fetchMyItems,
  fetchItems,
  updateItemStatus,
  deleteItem as deleteSupabaseItem,
  mapRowToItem,
  ItemRow,
} from '../../services/itemsService';
import { BottomNav } from '../BottomNav';

interface MyPostsScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
  onSelectItem: (itemId: string) => void;
}

export const MyPostsScreen: React.FC<MyPostsScreenProps> = ({ onNavigate, onSelectItem }) => {
  const [items, setItems] = useState<Item[]>([]);
  const [resolvedIds, setResolvedIds] = useState<string[]>([]);
  const [activeTab, setActiveFilter] = useState<'all' | 'resolved'>('all');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const localItems = getStoredItems();
    setItems(localItems);
    setResolvedIds(getResolvedItemIds());

    const userEmail = localStorage.getItem('user_profile_email') || localStorage.getItem('user_profile_id') || '';

    const loadUserItems = async () => {
      setIsLoading(true);
      try {
        let dbRows: ItemRow[] = [];
        if (userEmail) {
          dbRows = await fetchMyItems(userEmail);
        }
        // If no user email or no user-specific items found, try all items or fallback
        if (!dbRows || dbRows.length === 0) {
          const allRows = await fetchItems();
          if (allRows && allRows.length > 0 && userEmail) {
            dbRows = allRows.filter((r) => r.owner_id === userEmail);
          } else if (allRows && allRows.length > 0 && !userEmail) {
            dbRows = allRows;
          }
        }

        if (dbRows && dbRows.length > 0) {
          const mapped = dbRows.map(mapRowToItem);
          const resolvedFromDb = dbRows
            .filter((r) => r.status === 'resolved')
            .map((r) => r.id);
          setItems(mapped);
          setResolvedIds((prev) => Array.from(new Set([...prev, ...resolvedFromDb])));
        }
      } catch (err) {
        console.error('Error fetching my items from Supabase:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadUserItems();
  }, []);

  const handleMarkResolved = async (id: string) => {
    const updatedResolved = markItemResolvedInStorage(id);
    setResolvedIds(updatedResolved);
    await updateItemStatus(id, 'resolved');
  };

  const handleDelete = async (id: string) => {
    const updatedItems = deleteStoredItem(id);
    setItems((prev) => prev.filter((i) => i.id !== id));
    await deleteSupabaseItem(id);
  };

  const displayedItems =
    activeTab === 'all'
      ? items
      : items.filter((i) => resolvedIds.includes(i.id));

  return (
    <div className="bg-[#f8f9ff] text-[#0b1c30] min-h-screen font-sans antialiased pb-28">
      {/* Top AppBar */}
      <header className="fixed top-0 w-full z-40 bg-white/70 backdrop-blur-xl shadow-sm h-14 flex items-center justify-between px-4 border-b border-slate-200/50">
        <div className="flex items-center gap-3">
          <span className="material-symbols-outlined text-[#002045]">school</span>
          <h1 className="text-xl font-bold text-[#002045]">My Posts</h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('search_results', 'push')}
          className="active:scale-95 transition-transform p-2 rounded-full hover:bg-slate-100 text-[#43474e] cursor-pointer"
        >
          <span className="material-symbols-outlined">search</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="pt-20 px-4 max-w-2xl mx-auto">
        {/* Tab Switcher */}
        <div className="flex gap-3 mb-6 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer transition-all ${
              activeTab === 'all'
                ? 'bg-[#002045] text-white shadow-sm'
                : 'bg-[#dce9ff] text-[#43474e] hover:bg-[#d3e4fe]'
            }`}
          >
            All Active ({items.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter('resolved')}
            className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer transition-all ${
              activeTab === 'resolved'
                ? 'bg-[#002045] text-white shadow-sm'
                : 'bg-[#dce9ff] text-[#43474e] hover:bg-[#d3e4fe]'
            }`}
          >
            Resolved ({resolvedIds.length})
          </button>
        </div>

        {/* Items List */}
        <div className="grid grid-cols-1 gap-4">
          {displayedItems.map((item) => {
            const isResolved = resolvedIds.includes(item.id);
            return (
              <div
                key={item.id}
                className={`bg-white rounded-xl shadow-sm overflow-hidden border border-slate-200/60 transition-all ${
                  isResolved ? 'opacity-60 grayscale' : ''
                }`}
              >
                <div className="flex h-40">
                  <div
                    className="w-1/3 h-full cursor-pointer bg-slate-100"
                    onClick={() => {
                      onSelectItem(item.id);
                      onNavigate('item_details', 'push');
                    }}
                  >
                    <img
                      className="w-full h-full object-cover"
                      src={item.imageUrl}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="w-2/3 p-4 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            item.type === 'lost'
                              ? 'bg-red-100 text-red-600'
                              : 'bg-green-100 text-green-700'
                          }`}
                        >
                          {item.type}
                        </span>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            className="p-1 text-[#43474e] hover:text-red-600 transition-colors cursor-pointer"
                            aria-label="Delete"
                            title="Delete Item"
                          >
                            <span className="material-symbols-outlined text-[20px]">delete</span>
                          </button>
                        </div>
                      </div>
                      <h3
                        className="font-bold text-base text-[#002045] mt-1 truncate cursor-pointer hover:underline"
                        onClick={() => {
                          onSelectItem(item.id);
                          onNavigate('item_details', 'push');
                        }}
                      >
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#43474e] mt-1 line-clamp-2">{item.location}</p>
                    </div>

                    <button
                      type="button"
                      disabled={isResolved}
                      onClick={() => handleMarkResolved(item.id)}
                      className={`w-full mt-2 py-2 rounded-lg font-semibold text-xs transition-all shadow-sm cursor-pointer ${
                        isResolved
                          ? 'bg-[#dce9ff] text-[#43474e] cursor-not-allowed'
                          : 'bg-[#002045] hover:bg-[#1a365d] text-white active:scale-95'
                      }`}
                    >
                      {isResolved ? 'Resolved' : 'Mark as Resolved'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {displayedItems.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <span className="material-symbols-outlined text-5xl text-[#c4c6cf] mb-3">inventory_2</span>
              <h2 className="text-lg font-bold text-[#0b1c30]">No posts in this view</h2>
              <p className="text-xs text-[#43474e] mt-1 max-w-[240px]">
                Anything you lose or find will appear here for you to manage.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('post_item', 'slide_up')}
                className="mt-4 px-5 py-2.5 bg-[#002045] text-white rounded-full text-xs font-bold shadow-md cursor-pointer hover:bg-[#1a365d] transition-colors"
              >
                Post an Item
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Bottom Navigation */}
      <BottomNav currentScreen="my_posts" onNavigate={onNavigate} asAnchor={true} />
    </div>
  );
};
