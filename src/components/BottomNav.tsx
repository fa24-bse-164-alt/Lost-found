import React from 'react';
import { ScreenId, TransitionType } from '../types';

interface BottomNavProps {
  currentScreen: ScreenId;
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
  asAnchor?: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentScreen, onNavigate, asAnchor = false }) => {
  const navItems = [
    { id: 'dashboard_3d' as ScreenId, icon: 'home', label: 'Home', transition: 'none' as TransitionType },
    { id: 'post_item' as ScreenId, icon: 'add_circle', label: 'Post', transition: 'slide_up' as TransitionType },
    { id: 'my_posts' as ScreenId, icon: 'inventory_2', label: 'My Items', transition: 'none' as TransitionType },
    { id: 'profile' as ScreenId, icon: 'person', label: 'Profile', transition: 'none' as TransitionType },
  ];

  return (
    <nav className="fixed bottom-0 w-full z-50 rounded-t-xl glass-header bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl shadow-[0_-4px_12px_rgba(0,0,0,0.05)] border-t border-slate-200/50">
      <div className="flex justify-around items-center px-3 py-2 max-w-2xl mx-auto">
        {navItems.map((item) => {
          const isActive = currentScreen === item.id;
          const buttonClass = isActive
            ? 'flex flex-col items-center justify-center bg-[#fed65b] text-[#745c00] rounded-full px-4 py-1.5 transition-all duration-200 cursor-pointer'
            : 'flex flex-col items-center justify-center text-[#43474e] hover:opacity-80 active:scale-90 transition-all duration-200 cursor-pointer';

          if (asAnchor) {
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.id, item.transition);
                }}
                className={buttonClass}
              >
                <span className={`material-symbols-outlined text-[20px] ${isActive ? 'filled' : ''}`}>
                  {item.icon}
                </span>
                <span className="text-[12px] font-semibold tracking-wider mt-0.5">{item.label}</span>
              </a>
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id, item.transition)}
              className={buttonClass}
            >
              <span className={`material-symbols-outlined text-[20px] ${isActive ? 'filled' : ''}`}>
                {item.icon}
              </span>
              <span className="text-[12px] font-semibold tracking-wider mt-0.5">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
