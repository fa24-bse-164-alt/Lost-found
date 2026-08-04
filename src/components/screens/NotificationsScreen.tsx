import React, { useState } from 'react';
import { ScreenId, TransitionType } from '../../types';
import { BottomNav } from '../BottomNav';

interface NotificationsScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
}

export const NotificationsScreen: React.FC<NotificationsScreenProps> = ({ onNavigate }) => {
  const [activeFilter, setActiveFilter] = useState('All');
  const notifications: any[] = []; // Currently blank as requested

  return (
    <div className="bg-[#f8f9ff] text-[#0b1c30] min-h-screen font-sans antialiased pb-28">
      {/* Top Header */}
      <header className="fixed top-0 w-full z-40 bg-white/80 backdrop-blur-xl shadow-sm h-14 flex items-center justify-between px-4 border-b border-slate-200/50 max-w-2xl left-1/2 -translate-x-1/2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('dashboard_3d', 'push_back')}
            className="p-1 rounded-full text-[#002045] hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Back"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <span className="material-symbols-outlined text-[#002045]">notifications</span>
          <h1 className="text-lg font-bold text-[#002045]">Notifications</h1>
        </div>
        <button
          type="button"
          className="text-xs font-semibold text-[#74777f] hover:text-[#002045] transition-colors cursor-pointer"
        >
          Mark all read
        </button>
      </header>

      <main className="pt-20 px-4 max-w-2xl mx-auto space-y-6">
        {/* Filter Pills */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar py-1">
          {['All', 'Unread', 'System Alerts'].map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveFilter(filter)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition-all ${
                activeFilter === filter
                  ? 'bg-[#002045] text-white shadow-sm'
                  : 'bg-white border border-[#c4c6cf] text-[#43474e] hover:bg-slate-50'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        {/* Notifications List / Empty State */}
        {notifications.length > 0 ? (
          <div className="space-y-3">
            {/* List items if any */}
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-10 border border-slate-200/60 shadow-sm flex flex-col items-center justify-center text-center my-8">
            <div className="w-20 h-20 rounded-full bg-[#d6e3ff]/60 flex items-center justify-center text-[#002045] mb-4 shadow-inner">
              <span className="material-symbols-outlined text-4xl">notifications_none</span>
            </div>
            <h2 className="text-xl font-bold text-[#002045] mb-1">No Notifications Yet</h2>
            <p className="text-xs text-[#43474e] max-w-sm leading-relaxed mb-6">
              You're all caught up! When there are updates regarding lost & found items, claim requests, or messages, they will appear here.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('dashboard_3d', 'push_back')}
              className="px-6 py-3 bg-[#002045] hover:bg-[#1a365d] text-white rounded-full font-bold text-xs shadow-md active:scale-95 transition-all cursor-pointer flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-base">home</span>
              <span>Back to Home</span>
            </button>
          </div>
        )}
      </main>

      {/* Bottom Navigation */}
      <BottomNav currentScreen="profile" onNavigate={onNavigate} asAnchor={true} />
    </div>
  );
};
