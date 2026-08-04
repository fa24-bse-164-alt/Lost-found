import React, { useState, useEffect } from 'react';
import { ScreenId, TransitionType, Item } from '../../types';
import { getStoredItems } from '../../data/itemsStorage';
import { fetchItems, mapRowToItem } from '../../services/itemsService';
import { BottomNav } from '../BottomNav';

interface SearchResultsScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
  onSelectItem: (itemId: string) => void;
}

export const SearchResultsScreen: React.FC<SearchResultsScreenProps> = ({ onNavigate, onSelectItem }) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All Results');
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    setItems(getStoredItems());

    fetchItems().then((dbRows) => {
      if (dbRows && dbRows.length > 0) {
        const mappedItems = dbRows
          .filter((row) => row.status !== 'resolved')
          .map(mapRowToItem);
        setItems(mappedItems);
      }
    });
  }, []);

  const searchItems = items.filter((item) => {
    const matchesQuery =
      item.title.toLowerCase().includes(query.toLowerCase()) ||
      item.description?.toLowerCase().includes(query.toLowerCase()) ||
      item.category.toLowerCase().includes(query.toLowerCase()) ||
      item.location.toLowerCase().includes(query.toLowerCase());

    if (!matchesQuery) return false;

    if (filter === 'Lost') return item.type === 'lost';
    if (filter === 'Found') return item.type === 'found';
    if (filter === 'Today') return item.timeAgo.includes('hour') || item.timeAgo.includes('Just now');
    return true;
  });

  return (
    <div className="bg-[#f8f9ff] text-[#0b1c30] min-h-screen font-sans antialiased pb-24">
      {/* Top Search Header */}
      <header className="fixed top-0 w-full z-40 bg-white/80 backdrop-blur-xl shadow-sm h-14 flex items-center px-4 border-b border-slate-200/50">
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-3 flex-1 mr-4">
            <button
              type="button"
              aria-label="Back"
              onClick={() => onNavigate('dashboard_3d', 'push_back')}
              className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-slate-100 transition-colors active:scale-95 text-[#002045] cursor-pointer"
            >
              <span className="material-symbols-outlined">arrow_back</span>
            </button>

            <div className="flex-1 bg-[#eff4ff] rounded-full px-4 h-10 flex items-center gap-2 border border-[#c4c6cf]/40">
              <span className="material-symbols-outlined text-[#43474e] text-[20px]">search</span>
              <input
                type="text"
                className="w-full bg-transparent border-none outline-none text-sm text-[#0b1c30]"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search items..."
              />
            </div>
          </div>

          <button
            type="button"
            aria-label="Filters"
            className="flex items-center justify-center w-10 h-10 rounded-full bg-[#1a365d] text-white active:scale-95 transition-transform cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">tune</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-16 pb-20 min-h-screen px-4 max-w-2xl mx-auto">
        {/* Filter Pills */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar py-4">
          {['All Results', 'Lost', 'Found', 'Today'].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`flex-none px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all ${
                filter === f
                  ? 'bg-[#002045] text-white'
                  : 'bg-white border border-[#c4c6cf] text-[#43474e] hover:bg-slate-50'
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="flex justify-between items-center mb-4">
          <h2 className="font-semibold text-lg text-[#002045]">
            {searchItems.length} items found
          </h2>
          <div className="flex items-center gap-1 text-[#43474e] text-xs font-semibold">
            <span>Sort by: Recent</span>
            <span className="material-symbols-outlined text-[16px]">expand_more</span>
          </div>
        </div>

        {/* Grid of Results */}
        <div className="grid grid-cols-2 gap-4">
          {searchItems.map((item) => (
            <div
              key={item.id}
              onClick={() => {
                onSelectItem(item.id);
                onNavigate('item_details', 'push');
              }}
              className="bg-white rounded-xl shadow-sm overflow-hidden active:scale-[0.98] transition-transform flex flex-col border border-slate-200/60 cursor-pointer hover:shadow-md"
            >
              <div className="relative aspect-square bg-slate-100">
                <img
                  className="w-full h-full object-cover"
                  src={item.imageUrl}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                />
                <div
                  className={`absolute top-2 left-2 px-2 py-0.5 font-bold text-[10px] rounded uppercase tracking-wider ${
                    item.type === 'lost'
                      ? 'bg-red-100/90 text-red-700'
                      : 'bg-green-100/90 text-green-700'
                  }`}
                >
                  {item.type}
                </div>
              </div>

              <div className="p-3">
                <h3 className="font-bold text-sm text-[#002045] line-clamp-1">{item.title}</h3>
                <p className="text-xs text-[#43474e] mt-0.5 truncate">{item.location}</p>
                <div className="mt-2 flex items-center text-[10px] text-[#74777f] font-semibold">
                  <span className="material-symbols-outlined text-[14px] mr-1">schedule</span>
                  {item.timeAgo}
                </div>
              </div>
            </div>
          ))}
        </div>

        {searchItems.length === 0 && (
          <div className="py-16 flex flex-col items-center justify-center text-center">
            <span className="material-symbols-outlined text-[#74777f] text-[56px] mb-3">search_off</span>
            <h3 className="font-bold text-lg text-[#002045] mb-1">No items found</h3>
            <p className="text-xs text-[#43474e] max-w-xs mb-6">
              We couldn't find anything matching "{query}". Try adjusting your filters or search terms.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('post_item', 'slide_up')}
              className="px-6 py-3 bg-[#002045] text-white rounded-full font-bold text-xs active:scale-95 transition-transform cursor-pointer"
            >
              Post an Item
            </button>
          </div>
        )}
      </main>

      {/* Bottom Navigation */}
      <BottomNav currentScreen="dashboard_3d" onNavigate={onNavigate} asAnchor={true} />
    </div>
  );
};
