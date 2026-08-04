import React, { useState, useEffect } from 'react';
import { ScreenId, TransitionType, Item } from '../../types';
import { getStoredItems } from '../../data/itemsStorage';
import { fetchItemById, mapRowToItem } from '../../services/itemsService';

interface ItemDetailsScreenProps {
  itemId: string | null;
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
}

export const ItemDetailsScreen: React.FC<ItemDetailsScreenProps> = ({ itemId, onNavigate }) => {
  const [item, setItem] = useState<Item | null>(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [bookmarked, setBookmarked] = useState(false);
  const [isOwner, setIsOwner] = useState(false);

  useEffect(() => {
    if (itemId) {
      const allItems = getStoredItems();
      const found = allItems.find((i) => i.id === itemId);
      if (found) {
        setItem(found);
      }

      fetchItemById(itemId).then((dbRow) => {
        if (dbRow) {
          const currentUserEmail = localStorage.getItem('user_profile_email') || '';
          setIsOwner(Boolean(dbRow.owner_id && currentUserEmail && dbRow.owner_id.toLowerCase() === currentUserEmail.toLowerCase()));
          setItem(mapRowToItem(dbRow));
        }
      });
    }
  }, [itemId]);

  if (!item) {
    return (
      <div className="bg-[#f8f9ff] min-h-screen flex flex-col items-center justify-center gap-4 font-sans">
        <span className="material-symbols-outlined text-5xl text-[#c4c6cf]">search_off</span>
        <p className="font-bold text-lg text-[#002045]">Item not found</p>
        <button
          type="button"
          onClick={() => onNavigate('dashboard_3d', 'push_back')}
          className="px-6 py-3 bg-[#002045] text-white rounded-full font-bold text-sm cursor-pointer"
        >
          Go Back
        </button>
      </div>
    );
  }

  const images = [item.imageUrl];

  return (
    <div className="bg-[#f8f9ff] text-[#0b1c30] min-h-screen font-sans flex flex-col items-center pb-28">
      {/* TopAppBar */}
      <header className="fixed top-0 w-full z-40 backdrop-blur-xl bg-white/70 shadow-sm flex items-center justify-between px-4 h-14 border-b border-slate-200/50 max-w-2xl mx-auto">
        <button
          type="button"
          aria-label="Go back"
          onClick={() => onNavigate('dashboard_3d', 'push_back')}
          className="w-10 h-10 flex items-center justify-start text-[#002045] active:scale-95 transition-transform duration-200 cursor-pointer"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h1 className="font-semibold text-lg text-[#002045]">Item Details</h1>
        <button
          type="button"
          aria-label="Share"
          className="w-10 h-10 flex items-center justify-end text-[#002045] active:scale-95 transition-transform duration-200 cursor-pointer"
        >
          <span className="material-symbols-outlined">share</span>
        </button>
      </header>

      <main className="w-full max-w-2xl pt-14">
        {/* Image Carousel */}
        <section className="relative w-full aspect-[4/3] bg-[#e5eeff] overflow-hidden group">
          <div
            className="flex transition-transform duration-500 ease-out h-full"
            style={{ transform: `translateX(-${currentSlide * 100}%)` }}
          >
            {images.map((img, index) => (
              <div key={index} className="min-w-full h-full">
                <img
                  className="w-full h-full object-cover"
                  src={img}
                  alt={`${item.title} photo ${index + 1}`}
                  referrerPolicy="no-referrer"
                />
              </div>
            ))}
          </div>

          {images.length > 1 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
              {images.map((_, i) => (
                <div
                  key={i}
                  className={`h-2 rounded-full transition-all ${
                    i === currentSlide ? 'w-4 bg-white' : 'w-2 bg-white/40'
                  }`}
                />
              ))}
            </div>
          )}
        </section>

        {/* Content Body */}
        <article className="px-4 mt-6 space-y-4">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                  item.type === 'lost'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-green-100 text-green-700'
                }`}
              >
                {item.type}
              </span>
              <span className="text-[#43474e] text-xs font-semibold">Posted {item.timeAgo}</span>
            </div>
            <h2 className="text-2xl font-bold text-[#002045] tracking-tight">{item.title}</h2>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-[#eff4ff] p-4 rounded-xl flex items-start gap-3 border border-slate-200/50">
              <span className="material-symbols-outlined text-[#002045]">category</span>
              <div>
                <p className="text-[#43474e] text-[10px] font-bold uppercase tracking-wider">Category</p>
                <p className="font-bold text-sm text-[#002045]">{item.category}</p>
              </div>
            </div>

            <div className="bg-[#eff4ff] p-4 rounded-xl flex items-start gap-3 border border-slate-200/50">
              <span className="material-symbols-outlined text-[#002045]">location_on</span>
              <div>
                <p className="text-[#43474e] text-[10px] font-bold uppercase tracking-wider">Location</p>
                <p className="font-bold text-sm text-[#002045]">{item.location}</p>
              </div>
            </div>

            <div className="bg-[#eff4ff] p-4 rounded-xl flex items-start gap-3 border border-slate-200/50">
              <span className="material-symbols-outlined text-[#002045]">calendar_today</span>
              <div>
                <p className="text-[#43474e] text-[10px] font-bold uppercase tracking-wider">Date</p>
                <p className="font-bold text-sm text-[#002045]">{item.date}</p>
              </div>
            </div>

            <div className="bg-[#eff4ff] p-4 rounded-xl flex items-start gap-3 border border-slate-200/50">
              <span className="material-symbols-outlined text-[#002045]">person</span>
              <div>
                <p className="text-[#43474e] text-[10px] font-bold uppercase tracking-wider">Posted By</p>
                <p className="font-bold text-sm text-[#002045]">{item.ownerName || 'Student'}</p>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="pt-2 space-y-2">
            <h3 className="font-bold text-lg text-[#002045]">Description</h3>
            <p className="text-[#43474e] text-sm leading-relaxed">{item.description}</p>
          </div>

          {/* Report Post Action */}
          <div className="flex justify-center pt-4 pb-4">
            <button
              type="button"
              className="flex items-center gap-2 text-red-600 font-semibold text-sm active:scale-95 transition-all cursor-pointer hover:underline"
            >
              <span className="material-symbols-outlined text-base">report</span>
              <span>Report Post</span>
            </button>
          </div>
        </article>
      </main>

      {/* Bottom Action Bar */}
      <div className="fixed bottom-0 w-full bg-white/80 backdrop-blur-xl px-4 py-3 flex gap-3 items-center shadow-lg border-t border-slate-200/50 z-50 max-w-2xl mx-auto">
        <button
          type="button"
          onClick={() => {
            if (isOwner) {
              onNavigate('messages_inbox', 'push');
            } else {
              onNavigate('chat_with_owner', 'push');
            }
          }}
          className="flex-1 font-bold text-base h-14 rounded-xl flex items-center justify-center gap-2 active:scale-[0.98] transition-transform shadow-md bg-[#002045] hover:bg-[#1a365d] text-white cursor-pointer"
        >
          <span className="material-symbols-outlined">chat</span>
          {isOwner ? 'View Inquiries / Inbox' : 'Message Owner'}
        </button>

        <button
          type="button"
          onClick={() => setBookmarked((prev) => !prev)}
          className={`w-14 h-14 border-2 border-[#002045] text-[#002045] rounded-xl flex items-center justify-center active:scale-[0.98] transition-transform cursor-pointer ${
            bookmarked ? 'bg-[#d6e3ff]' : 'bg-white'
          }`}
          aria-label="Bookmark"
        >
          <span className={`material-symbols-outlined ${bookmarked ? 'filled' : ''}`}>
            bookmark
          </span>
        </button>
      </div>
    </div>
  );
};
