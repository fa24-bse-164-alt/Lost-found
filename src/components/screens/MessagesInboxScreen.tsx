import React, { useState, useEffect } from 'react';
import { ScreenId, TransitionType } from '../../types';
import { BottomNav } from '../BottomNav';
import { fetchMyConversations, ConversationSummary, subscribeToConversations, deleteConversationMessages } from '../../services/chatService';

interface MessagesInboxScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
  onSelectItem?: (itemId: string) => void;
  onSelectConversation?: (itemId: string, chatId: string, threadKey: string) => void;
}

export const MessagesInboxScreen: React.FC<MessagesInboxScreenProps> = ({ onNavigate, onSelectItem, onSelectConversation }) => {
  const [searchTerm, setSearchInput] = useState('');
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const currentUserEmail = localStorage.getItem('user_profile_email') || '';

  useEffect(() => {
    let unsubscribe = () => {};

    const load = async () => {
      if (!currentUserEmail) {
        setLoading(false);
        return;
      }

      // Request notification permission
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }

      setLoading(true);
      const convos = await fetchMyConversations(currentUserEmail);
      setConversations(convos);
      setLoading(false);
    };

    load();
    unsubscribe = subscribeToConversations(currentUserEmail, async () => {
      // Silent background refresh of conversations
      const convos = await fetchMyConversations(currentUserEmail);
      setConversations(convos);

      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        new Notification('💬 New Message', { body: 'You have a new message in your inbox!', icon: '/favicon.ico' });
      }
    });

    return () => unsubscribe();
  }, [currentUserEmail]);

  const filtered = conversations.filter((c) => {
    const term = searchTerm.toLowerCase();
    return (
      c.itemTitle.toLowerCase().includes(term) ||
      c.lastMessage.toLowerCase().includes(term)
    );
  });

  const handleDeleteConversation = async (itemId: string, threadKey: string) => {
    setConversations((prev) =>
      prev.filter((c) => !(c.actualItemId === itemId && c.threadKey === threadKey))
    );
    await deleteConversationMessages(itemId, threadKey, currentUserEmail);
  };

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHrs = Math.floor(diffMins / 60);
    if (diffHrs < 24) return `${diffHrs}h ago`;
    return `${Math.floor(diffHrs / 24)}d ago`;
  };

  return (
    <div className="bg-[#f8f9ff] text-[#0b1c30] min-h-screen font-sans antialiased pb-24">
      {/* Top App Bar */}
      <header className="fixed top-0 w-full z-40 backdrop-blur-xl bg-white/70 shadow-sm flex items-center justify-between px-4 h-14 border-b border-slate-200/50">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[#002045]">school</span>
          <h1 className="text-xl font-bold text-[#002045] tracking-tight">Messages</h1>
        </div>
      </header>

      <main className="pt-20 px-4 max-w-2xl mx-auto">
        {/* Search Section */}
        <div className="mb-4 sticky top-[52px] z-30 py-2 bg-[#f8f9ff]/90 backdrop-blur-md">
          <div className="relative group">
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[#74777f] group-focus-within:text-[#002045]">
              search
            </span>
            <input
              type="text"
              className="w-full h-12 pl-12 pr-4 bg-white border border-slate-200 rounded-xl shadow-sm focus:ring-2 focus:ring-[#002045]/20 text-sm placeholder:text-[#74777f] outline-none"
              placeholder="Search conversations..."
              value={searchTerm}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
        </div>

        {/* Conversation List */}
        <div className="space-y-3">
          {loading ? (
            <div className="flex justify-center py-16">
              <span className="material-symbols-outlined animate-spin text-[#002045] text-3xl">sync</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16">
              <span className="material-symbols-outlined text-4xl text-[#74777f] mb-2 block">forum</span>
              <p className="text-sm font-semibold text-[#002045]">
                {searchTerm ? 'No conversations found' : 'No conversations yet'}
              </p>
              <p className="text-xs text-[#43474e] mt-1">
                {searchTerm
                  ? 'Try another search term.'
                  : 'When you chat about an item, it will appear here.'}
              </p>
            </div>
          ) : (
            filtered.map((convo) => (
              <div
                key={`${convo.actualItemId}-${convo.threadKey}`}
                className="bg-white rounded-xl p-4 border border-slate-200/60 shadow-sm hover:shadow-md transition-all flex items-center gap-3 active:scale-[0.98]"
              >
                {/* Item icon */}
                <div className="relative w-12 h-12 rounded-full bg-[#d6e3ff] flex items-center justify-center flex-shrink-0">
                  <span className="material-symbols-outlined text-[#002045]">chat_bubble</span>
                  {convo.unread && (
                    <div className="absolute top-0 right-0 w-3 h-3 bg-red-500 border-2 border-white rounded-full"></div>
                  )}
                </div>

                <div
                  className="flex-1 min-w-0 cursor-pointer"
                  onClick={() => {
                    if (onSelectItem) onSelectItem(convo.actualItemId);
                    if (onSelectConversation) onSelectConversation(convo.actualItemId, convo.actualItemId, convo.threadKey);
                    onNavigate('chat_with_owner', 'push');
                  }}
                >
                  <div className="flex items-center justify-between mb-1">
                    <h3 className={`text-sm truncate ${convo.unread ? 'font-extrabold text-[#002045]' : 'font-bold text-[#002045]'}`}>
                      {convo.itemTitle}
                    </h3>
                    <span className={`text-[11px] flex-shrink-0 ml-2 ${convo.unread ? 'text-red-500 font-bold' : 'text-[#74777f]'}`}>
                      {formatTime(convo.lastTime)}
                    </span>
                  </div>
                  <p className={`text-[11px] truncate ${convo.unread ? 'text-[#002045] font-extrabold' : 'text-[#002045] font-semibold'}`}>
                    {convo.participantName ? `From ${convo.participantName}` : 'Conversation'}
                  </p>
                  <p className={`text-xs truncate ${convo.unread ? 'text-[#002045] font-bold' : 'text-[#43474e] font-medium'}`}>
                    {convo.lastMessage}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteConversation(convo.actualItemId, convo.threadKey);
                  }}
                  className="text-red-600 p-2 rounded-full hover:bg-red-50"
                  aria-label="Delete conversation"
                >
                  <span className="material-symbols-outlined text-lg">delete</span>
                </button>
                <span className="material-symbols-outlined text-[#002045] opacity-30 flex-shrink-0">
                  chevron_right
                </span>
              </div>
            ))
          )}
        </div>
      </main>

      {/* FAB for new post */}
      <button
        type="button"
        onClick={() => onNavigate('post_item', 'slide_up')}
        className="fixed right-4 bottom-24 w-14 h-14 bg-[#fed65b] text-[#745c00] rounded-2xl shadow-xl flex items-center justify-center z-40 active:scale-90 transition-all duration-200 cursor-pointer"
        aria-label="Post Item"
      >
        <span className="material-symbols-outlined text-3xl">edit_square</span>
      </button>

      {/* Bottom Navigation */}
      <BottomNav currentScreen="dashboard_3d" onNavigate={onNavigate} asAnchor={true} />
    </div>
  );
};
