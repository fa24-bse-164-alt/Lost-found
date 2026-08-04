import React, { useState } from 'react';
import { ScreenId, TransitionType } from '../../types';

interface BlastMessageScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
}

export const BlastMessageScreen: React.FC<BlastMessageScreenProps> = ({ onNavigate }) => {
  const [subject, setSubject] = useState('');
  const [audience, setAudience] = useState('All Registered Students');
  const [message, setMessage] = useState('');
  const [pushEnabled, setPushEnabled] = useState(true);
  const [sending, setSending] = useState(false);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setTimeout(() => {
      setSending(false);
      onNavigate('admin_dashboard', 'push_back');
    }, 1200);
  };

  return (
    <div className="bg-[#f8f9ff] text-[#0b1c30] min-h-screen font-sans antialiased pb-28">
      {/* Top App Bar */}
      <header className="fixed top-0 w-full z-40 backdrop-blur-xl bg-white/70 shadow-sm flex items-center justify-between px-4 h-14 border-b border-slate-200/50 max-w-2xl mx-auto">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('admin_dashboard', 'push_back')}
            className="p-1 text-[#002045] cursor-pointer hover:bg-slate-100 rounded-full"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <span className="material-symbols-outlined text-[#002045]">school</span>
          <h1 className="text-xl font-bold text-[#002045]">Broadcast Alert</h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('profile', 'none')}
          className="w-8 h-8 rounded-full overflow-hidden border border-[#c4c6cf] cursor-pointer"
        >
          <img
            className="w-full h-full object-cover"
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuBE_COychmChRE1ZC_jyFoL863EhMsajHKJi_F1il1jLtYtv5lCODjcPCVjLjJJMOZuqeTbCmRkdr4brnx5gLG_zdJDrUz15oJCl-hgxVCyR7rwrJWi3tDQqZln9y49FMroIG35yn292dBB6Wa-fHniRz40RrZ5dwZqS3xfQ4XzPGBo6lCC9Sa54vb6HusZ3Rpmf8lQijazuyEFzFwHPijo1kGhFuWeGD_l6tiqcj4KSvkCO1us2U6zCw"
            alt="Admin"
            referrerPolicy="no-referrer"
          />
        </button>
      </header>

      <main className="pt-20 px-4 max-w-2xl mx-auto space-y-6">
        <section>
          <h2 className="text-2xl font-bold text-[#002045] mb-1">Campus Announcement</h2>
          <p className="text-sm text-[#43474e]">
            Send an urgent notification or broadcast message to students across campus.
          </p>
        </section>

        <form className="space-y-4" onSubmit={handleSend}>
          {/* Target Audience */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/60 shadow-sm space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#43474e] block">Target Audience</label>
              <select
                className="w-full h-12 bg-[#eff4ff] border border-[#c4c6cf] rounded-xl px-4 text-sm text-[#0b1c30] outline-none"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
              >
                <option>All Registered Students (12,450)</option>
                <option>Science & Tech Faculty Only</option>
                <option>Dormitories & Housing Resident Group</option>
                <option>Library Active Users</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#43474e] block">Announcement Subject</label>
              <input
                type="text"
                className="w-full h-12 bg-[#eff4ff] border border-[#c4c6cf] rounded-xl px-4 text-sm text-[#0b1c30] outline-none"
                placeholder="e.g. Major Lost Item Audit - Check Library Storage"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#43474e] block">Message Content</label>
              <textarea
                className="w-full p-4 bg-[#eff4ff] border border-[#c4c6cf] rounded-xl text-sm text-[#0b1c30] outline-none resize-none"
                rows={5}
                placeholder="Write your campus broadcast announcement here..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <div>
                <p className="font-bold text-sm text-[#0b1c30]">Send Push Notification</p>
                <p className="text-xs text-[#43474e]">Trigger immediate phone alert to active mobile apps.</p>
              </div>
              <input
                type="checkbox"
                checked={pushEnabled}
                onChange={(e) => setPushEnabled(e.target.checked)}
                className="w-5 h-5 accent-[#002045] cursor-pointer"
              />
            </div>
          </div>

          {/* Action Send Button with XPATH target: //button[span[contains(text(), 'send')]] */}
          <button
            type="submit"
            disabled={sending}
            className="w-full h-14 bg-[#002045] hover:bg-[#1a365d] text-white rounded-xl font-bold text-base shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-all cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">send</span>
            <span>{sending ? 'Sending Broadcast...' : 'Send Broadcast'}</span>
          </button>
        </form>
      </main>

      {/* Bottom Nav */}
      <nav className="fixed bottom-0 w-full z-40 rounded-t-xl backdrop-blur-xl bg-white/70 shadow-[0_-4px_12px_rgba(0,0,0,0.05)] flex justify-around items-center px-4 py-2">
        <button
          type="button"
          onClick={() => onNavigate('dashboard_3d', 'none')}
          className="flex flex-col items-center justify-center text-[#43474e] hover:opacity-80 cursor-pointer"
        >
          <span className="material-symbols-outlined">home</span>
          <span className="text-[12px] font-semibold">Home</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('post_item', 'slide_up')}
          className="flex flex-col items-center justify-center text-[#43474e] hover:opacity-80 cursor-pointer"
        >
          <span className="material-symbols-outlined">add_circle</span>
          <span className="text-[12px] font-semibold">Post</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('my_posts', 'none')}
          className="flex flex-col items-center justify-center text-[#43474e] hover:opacity-80 cursor-pointer"
        >
          <span className="material-symbols-outlined">inventory_2</span>
          <span className="text-[12px] font-semibold">My Items</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('profile', 'none')}
          className="flex flex-col items-center justify-center bg-[#fed65b] text-[#745c00] rounded-full px-4 py-1 cursor-pointer"
        >
          <span className="material-symbols-outlined filled">person</span>
          <span className="text-[12px] font-semibold">Profile</span>
        </button>
      </nav>
    </div>
  );
};
