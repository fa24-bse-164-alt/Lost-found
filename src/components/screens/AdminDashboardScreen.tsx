import React, { useEffect, useMemo, useState } from 'react';
import { ScreenId, TransitionType } from '../../types';
import { deleteItem, fetchItems } from '../../services/itemsService';
import { supabase } from '../../lib/supabase';

interface AdminDashboardScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
}

export const AdminDashboardScreen: React.FC<AdminDashboardScreenProps> = ({ onNavigate }) => {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadItems = async () => {
    setLoading(true);
    const data = await fetchItems();
    setItems(data);
    setLoading(false);
  };

  useEffect(() => {
    loadItems();

    const channel = supabase
      .channel('admin-items-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'items' },
        () => loadItems()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const totals = useMemo(() => {
    const activeCount = items.filter((item) => item.status !== 'resolved').length;
    const foundToday = items.filter((item) => item.type === 'found').length;
    const resolvedCount = items.filter((item) => item.status === 'resolved').length;

    return {
      activeCount,
      foundToday,
      resolvedCount,
    };
  }, [items]);

  const recentItems = useMemo(() => items.slice(0, 4), [items]);

  const handleRemovePost = async (id: string) => {
    const success = await deleteItem(id);
    if (success) {
      loadItems();
    }
  };

  return (
    <div className="bg-[#f8f9ff] text-[#0b1c30] min-h-screen font-sans antialiased pb-24">
      {/* TopAppBar */}
      <header className="fixed top-0 w-full z-40 backdrop-blur-xl bg-white/70 shadow-sm flex items-center justify-between px-4 h-14 border-b border-slate-200/50">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[#002045] text-[28px]">school</span>
          <h1 className="text-xl font-bold text-[#002045]">Admin Panel</h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('admin_settings', 'push')}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors active:scale-95 text-[#43474e] cursor-pointer"
            aria-label="Admin Settings"
          >
            <span className="material-symbols-outlined">settings</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('login', 'push_back')}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-red-50 text-red-600 transition-colors active:scale-95 cursor-pointer"
            aria-label="Logout"
            title="Logout"
          >
            <span className="material-symbols-outlined">logout</span>
          </button>
          <div
            onClick={() => onNavigate('profile', 'none')}
            className="w-8 h-8 rounded-full bg-[#d6e3ff] flex items-center justify-center border border-[#c4c6cf] cursor-pointer"
          >
            <span className="material-symbols-outlined text-[#002045] text-base">person</span>
          </div>
        </div>
      </header>

      <main className="pt-20 px-4 max-w-5xl mx-auto space-y-6">
        {/* Stats Section */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-[#002045]">Dashboard Overview</h2>
            <span className="text-xs font-semibold text-[#43474e] bg-[#e5eeff] px-3 py-1 rounded-full">
              Live Updates
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white p-4 rounded-xl shadow-sm border border-[#e5eeff]">
              <p className="text-xs font-semibold text-[#43474e]">Total Active Posts</p>
              <div className="flex items-end justify-between mt-2">
                <span className="text-3xl font-extrabold text-[#002045]">{loading ? '...' : totals.activeCount}</span>
                <span className="text-green-600 text-xs font-bold flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">trending_up</span>
                  {loading ? '...' : `${totals.activeCount}%`}
                </span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm border border-[#e5eeff]">
              <p className="text-xs font-semibold text-[#43474e]">Items Found Today</p>
              <div className="flex items-end justify-between mt-2">
                <span className="text-3xl font-extrabold text-[#002045]">{loading ? '...' : totals.foundToday}</span>
                <span className="text-[#574500] text-xs font-bold flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">schedule</span>
                  {loading ? '...' : `${totals.foundToday} new`}
                </span>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-sm border border-[#e5eeff]">
              <p className="text-xs font-semibold text-[#43474e]">Resolved This Week</p>
              <div className="flex items-end justify-between mt-2">
                <span className="text-3xl font-extrabold text-[#002045]">{loading ? '...' : totals.resolvedCount}</span>
                <span className="text-blue-600 text-xs font-bold flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">check_circle</span>
                  {loading ? '...' : `Target ${totals.resolvedCount}`}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Main Content Area */}
        <div className="flex flex-col md:grid md:grid-cols-12 gap-6">
          {/* Flagged Posts */}
          <section className="md:col-span-8 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-[#002045]">Recent Reports</h2>
              <button
                type="button"
                onClick={() => onNavigate('export_reports', 'push')}
                className="text-[#002045] text-xs font-semibold flex items-center gap-1 hover:underline cursor-pointer"
              >
                View All <span className="material-symbols-outlined text-[14px]">chevron_right</span>
              </button>
            </div>

            <div className="space-y-3">
              {loading ? (
                <div className="bg-white p-4 rounded-xl shadow-sm border border-[#e5eeff] flex flex-col items-center justify-center py-12 text-center">
                  <span className="material-symbols-outlined text-4xl text-[#c4c6cf] mb-2">sync</span>
                  <p className="text-sm font-semibold text-[#002045]">Loading live items...</p>
                </div>
              ) : recentItems.length === 0 ? (
                <div className="bg-white p-4 rounded-xl shadow-sm border border-[#e5eeff] flex flex-col items-center justify-center py-12 text-center">
                  <span className="material-symbols-outlined text-4xl text-[#c4c6cf] mb-2">inbox</span>
                  <p className="text-sm font-semibold text-[#002045]">No reports yet</p>
                  <p className="text-xs text-[#43474e] mt-1">Flagged posts will appear here.</p>
                </div>
              ) : (
                recentItems.map((item) => (
                  <div key={item.id} className="bg-white p-4 rounded-xl shadow-sm border border-[#e5eeff] flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-[#002045]">{item.title}</p>
                      <p className="text-xs text-[#43474e] mt-1">{item.type === 'found' ? 'Found item' : 'Lost item'} • {item.location}</p>
                      <p className="text-[11px] text-[#74777f] mt-1">{item.description || 'No description provided'}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${item.status === 'resolved' ? 'bg-green-100 text-green-700' : 'bg-[#eff4ff] text-[#002045]'}`}>
                        {item.status === 'resolved' ? 'Resolved' : 'Active'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemovePost(item.id)}
                        className="text-red-600 hover:bg-red-50 rounded-full p-2 transition-colors cursor-pointer"
                        aria-label={`Remove ${item.title}`}
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Quick Actions Sidebar */}
          <aside className="md:col-span-4 space-y-6">
            {/* Campus Hotspots */}
            <div className="bg-[#1a365d] text-white p-5 rounded-2xl shadow-sm space-y-4">
              <h3 className="text-base font-bold text-white">Campus Hotspots</h3>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1 opacity-90">
                    <span>Library West</span>
                    <span>85%</span>
                  </div>
                  <div className="w-full bg-white/20 h-2 rounded-full overflow-hidden">
                    <div className="bg-[#fed65b] h-full w-[85%] rounded-full"></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1 opacity-90">
                    <span>Student Union</span>
                    <span>60%</span>
                  </div>
                  <div className="w-full bg-white/20 h-2 rounded-full overflow-hidden">
                    <div className="bg-[#fed65b] h-full w-[60%] rounded-full"></div>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('export_reports', 'push')}
                className="w-full mt-2 bg-white/10 hover:bg-white/20 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                Download Full Report
              </button>
            </div>

            {/* Admin Quick Actions Grid */}
            <div className="bg-white p-5 rounded-2xl border border-[#e5eeff] shadow-sm">
              <h3 className="font-bold text-base mb-4 text-[#002045]">Quick Actions</h3>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('add_staff', 'push')}
                  className="flex flex-col items-center justify-center p-4 bg-[#eff4ff] hover:bg-[#dce9ff] rounded-xl transition-colors cursor-pointer group active:scale-95"
                >
                  <span className="material-symbols-outlined text-[#002045] mb-1 group-hover:scale-110 transition-transform">
                    person_add
                  </span>
                  <span className="text-[11px] font-bold text-[#002045]">Add Staff</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('admin_settings', 'push')}
                  className="flex flex-col items-center justify-center p-4 bg-[#eff4ff] hover:bg-[#dce9ff] rounded-xl transition-colors cursor-pointer group active:scale-95"
                >
                  <span className="material-symbols-outlined text-[#002045] mb-1 group-hover:scale-110 transition-transform">
                    settings
                  </span>
                  <span className="text-[11px] font-bold text-[#002045]">Settings</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('export_reports', 'push')}
                  className="flex flex-col items-center justify-center p-4 bg-[#eff4ff] hover:bg-[#dce9ff] rounded-xl transition-colors cursor-pointer group active:scale-95"
                >
                  <span className="material-symbols-outlined text-[#002045] mb-1 group-hover:scale-110 transition-transform">
                    analytics
                  </span>
                  <span className="text-[11px] font-bold text-[#002045]">Export</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('blast_message', 'push')}
                  className="flex flex-col items-center justify-center p-4 bg-[#eff4ff] hover:bg-[#dce9ff] rounded-xl transition-colors cursor-pointer group active:scale-95"
                >
                  <span className="material-symbols-outlined text-[#002045] mb-1 group-hover:scale-110 transition-transform">
                    mail
                  </span>
                  <span className="text-[11px] font-bold text-[#002045]">Blast Msg</span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* Bottom Nav to go Home */}
      <nav className="fixed bottom-0 w-full z-40 rounded-t-xl backdrop-blur-xl bg-white/70 shadow-[0_-4px_12px_rgba(0,0,0,0.05)] flex justify-around items-center px-4 py-2">
        <button
          type="button"
          onClick={() => onNavigate('dashboard_3d', 'none')}
          className="flex flex-col items-center justify-center text-[#002045] font-semibold cursor-pointer active:scale-90 transition-all"
        >
          <span className="material-symbols-outlined">home</span>
          <span className="text-[12px]">Home</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('post_item', 'slide_up')}
          className="flex flex-col items-center justify-center text-[#43474e] hover:opacity-80 cursor-pointer active:scale-90 transition-all"
        >
          <span className="material-symbols-outlined">add_circle</span>
          <span className="text-[12px]">Post</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('my_posts', 'none')}
          className="flex flex-col items-center justify-center text-[#43474e] hover:opacity-80 cursor-pointer active:scale-90 transition-all"
        >
          <span className="material-symbols-outlined">inventory_2</span>
          <span className="text-[12px]">My Items</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('profile', 'none')}
          className="flex flex-col items-center justify-center bg-[#fed65b] text-[#745c00] rounded-full px-4 py-1 cursor-pointer active:scale-90 transition-all"
        >
          <span className="material-symbols-outlined filled">person</span>
          <span className="text-[12px]">Profile</span>
        </button>
      </nav>
    </div>
  );
};
