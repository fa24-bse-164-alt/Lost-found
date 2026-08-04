import React, { useState, useEffect, useRef } from 'react';
import { ScreenId, TransitionType, Item } from '../../types';
import {
  fetchItemMessages,
  sendChatMessage,
  subscribeToItemChats,
  buildChatId,
  ChatMessage,
  deleteConversationMessages,
  deleteSingleMessageForUser,
  markThreadAsRead,
} from '../../services/chatService';
import { fetchItemById, mapRowToItem } from '../../services/itemsService';
import { uploadItemImage, compressImage } from '../../services/storageService';

interface ChatWithOwnerScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
  itemId?: string | null;
  chatId?: string | null;
  threadKey?: string | null;
}

export const ChatWithOwnerScreen: React.FC<ChatWithOwnerScreenProps> = ({
  onNavigate,
  itemId,
  chatId,
  threadKey,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [enlargedImage, setEnlargedImage] = useState<string | null>(null);

  const [safetyBannerOpen, setSafetyBannerOpen] = useState(true);
  const [loading, setLoading] = useState(true);
  const [item, setItem] = useState<Item | null>(null);

  const currentUserEmail = localStorage.getItem('user_profile_email') || 'student@university.edu.pk';
  const currentUserName = localStorage.getItem('user_profile_name') || 'Student User';
  const currentRole = localStorage.getItem('user_profile_role') || 'Student';
  const [isOwner, setIsOwner] = useState(false);
  const [resolvedThreadKey, setResolvedThreadKey] = useState<string | null>(threadKey || null);
  const [ownerEmail, setOwnerEmail] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const activeItemId = itemId || chatId || null;
  const activeThreadKey =
    threadKey ||
    resolvedThreadKey ||
    (activeItemId ? buildChatId(activeItemId, ownerEmail || currentUserEmail) : 'general-chat');

  const isOwnerRef = React.useRef(false);

  useEffect(() => {
    let unsubscribe: () => void = () => {};

    // Request notification permission early
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }

    const loadItemAndChats = async () => {
      setLoading(true);

      let resolvedOwnerStatus = false;
      let resolvedOwnerEmail: string | null = null;

      if (activeItemId) {
        const dbRow = await fetchItemById(activeItemId);
        if (dbRow) {
          const ownerId = (dbRow.owner_id || '').trim().toLowerCase();
          const ownerMatch = Boolean(
            ownerId && currentUserEmail && ownerId === currentUserEmail.trim().toLowerCase()
          );
          setIsOwner(ownerMatch);
          isOwnerRef.current = ownerMatch;
          setItem(mapRowToItem(dbRow));
          setOwnerEmail(ownerId || null);
          resolvedOwnerStatus = ownerMatch;
          resolvedOwnerEmail = ownerId || null;

          if (!threadKey && ownerId) {
            const ownerThreadKey = buildChatId(activeItemId, currentUserEmail);
            setResolvedThreadKey(ownerThreadKey);
          }
        }
      }

      // Both owner and inquirer should only load messages for the active thread in the Chat Screen
      const existing = await fetchItemMessages(activeItemId || '', activeThreadKey, currentUserEmail);

      setMessages(existing);
      setLoading(false);
      markThreadAsRead(activeThreadKey);

      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);

      // Subscribe to the specific thread so UI only updates for the current conversation
      unsubscribe = subscribeToItemChats(
        activeItemId || '',
        activeThreadKey,
        currentUserEmail,
        (newMsg) => {
          setMessages((prev) => {
            if (prev.some((m) => m.id === newMsg.id)) return prev;
            const updated = [...prev, newMsg];
            setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
            return updated;
          });

          // Mark as read immediately since the user has the chat open
          markThreadAsRead(activeThreadKey);

          if (
            typeof window !== 'undefined' &&
            'Notification' in window &&
            Notification.permission === 'granted' &&
            newMsg.sender_email?.toLowerCase() !== currentUserEmail.toLowerCase()
          ) {
            new Notification(`💬 New message from ${newMsg.sender_name || 'Someone'}`, {
              body: newMsg.message || '📷 Sent a photo attachment.',
              icon: '/favicon.ico',
            });
          }
        },
        false // Do not bypass threadKey check for rendering on this screen
      );
    };

    loadItemAndChats();

    return () => {
      unsubscribe();
    };
  }, [activeItemId, threadKey, currentUserEmail]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedImageFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreviewUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const removeSelectedImage = () => {
    setSelectedImageFile(null);
    setImagePreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!inputText.trim() && !selectedImageFile && !imagePreviewUrl) || !activeItemId) return;

    const textToSend = inputText.trim();
    const fileToUpload = selectedImageFile;
    const initialPreview = imagePreviewUrl;

    setInputText('');
    removeSelectedImage();

    // Instant compressed data URL for 0ms UI lag
    let instantImageUrl: string | undefined = undefined;
    if (initialPreview) {
      instantImageUrl = initialPreview;
    } else if (fileToUpload) {
      instantImageUrl = await compressImage(fileToUpload, 600, 0.6);
    }

    const effectiveThreadKey =
      threadKey ||
      resolvedThreadKey ||
      buildChatId(activeItemId, isOwner ? (ownerEmail || currentUserEmail) : currentUserEmail);

    if (!resolvedThreadKey && effectiveThreadKey !== resolvedThreadKey) {
      setResolvedThreadKey(effectiveThreadKey);
    }

    const tempId = `temp-${Date.now()}`;
    const tempMessage: ChatMessage = {
      id: tempId,
      item_id: activeItemId,
      sender_email: currentUserEmail,
      sender_name: currentUserName,
      message: textToSend,
      image_url: instantImageUrl,
      created_at: new Date().toISOString(),
      thread_key: effectiveThreadKey,
    };

    // Render ON SCREEN INSTANTLY! (0ms perceived lag)
    setMessages((prev) => [...prev, tempMessage]);
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 20);

    // Asynchronous background upload & DB persist
    (async () => {
      setUploadingImage(true);
      let finalImageUrl = instantImageUrl;

      if (fileToUpload) {
        const storedUrl = await uploadItemImage(fileToUpload, 'chat');
        if (storedUrl) finalImageUrl = storedUrl;
      }

      const persisted = await sendChatMessage(
        activeItemId,
        currentUserEmail,
        currentUserName,
        textToSend,
        effectiveThreadKey,
        finalImageUrl
      );

      if (persisted) {
        setMessages((prev) => prev.map((m) => (m.id === tempId ? persisted : m)));
      }
      setUploadingImage(false);

      const refreshed = await fetchItemMessages(activeItemId, effectiveThreadKey, currentUserEmail);
      if (refreshed && refreshed.length > 0) {
        setMessages((prev) => {
          const map = new Map<string, ChatMessage>();
          refreshed.forEach((m) => map.set(m.id, m));
          prev.forEach((m) => {
            if (!map.has(m.id) && m.id.startsWith('temp-')) {
              map.set(m.id, m);
            }
          });
          return Array.from(map.values()).sort(
            (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
          );
        });
      }
    })();
  };

  const handleSingleMessageDelete = async (messageId: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== messageId));
    await deleteSingleMessageForUser(messageId, currentUserEmail);
  };

  const handleDeleteConversation = async () => {
    if (!activeItemId) {
      onNavigate('messages_inbox', 'push_back');
      return;
    }
    const effectiveThreadKey =
      threadKey ||
      resolvedThreadKey ||
      buildChatId(activeItemId, isOwner ? (ownerEmail || currentUserEmail) : currentUserEmail);

    setMessages([]);
    onNavigate('messages_inbox', 'push_back');
    await deleteConversationMessages(activeItemId, effectiveThreadKey, currentUserEmail);
  };

  return (
    <div className="bg-[#f8f9ff] text-[#0b1c30] overflow-hidden h-screen flex flex-col font-sans">
      {/* Top Navigation Bar */}
      <header className="fixed top-0 w-full z-50 backdrop-blur-xl bg-white/80 shadow-sm border-b border-slate-200/50">
        <div className="flex items-center justify-between px-4 h-[72px]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('messages_inbox', 'push_back')}
              className="active:scale-95 transition-transform p-2 -ml-2 text-[#002045] cursor-pointer"
              aria-label="Back"
            >
              <span className="material-symbols-outlined">arrow_back</span>
            </button>
            <div className="flex items-center gap-3">
              <div className="relative">
                {item?.imageUrl ? (
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-10 h-10 rounded-full object-cover border border-slate-200"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-[#d6e3ff] flex items-center justify-center">
                    <span className="material-symbols-outlined text-[#002045]">forum</span>
                  </div>
                )}
                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
              </div>
              <div className="flex flex-col flex-1 min-w-0">
                <span className="font-semibold text-sm text-[#002045] leading-tight truncate max-w-[180px]">
                  {item ? item.title : 'Campus Live Chat'}
                </span>
                <span className="text-[10px] font-medium text-green-600 font-bold uppercase tracking-wider flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-ping"></span>
                  {isOwner ? 'Your Post Inquiry' : currentRole === 'Admin' ? 'Admin Discussion' : 'Item Chat'}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDeleteConversation}
            className="text-red-600 hover:bg-red-50 text-[11px] font-semibold px-3 py-1.5 rounded-full border border-red-200 transition-colors cursor-pointer"
          >
            Delete Chat
          </button>
        </div>
      </header>

      {/* Main Chat Canvas */}
      <main className="flex-1 overflow-y-auto mt-[72px] mb-[100px] px-4 flex flex-col gap-3 pt-4 no-scrollbar">
        {/* Safety Banner */}
        {safetyBannerOpen && (
          <div className="bg-[#fed65b]/20 border border-[#fed65b]/40 rounded-xl p-4 mb-2 flex items-start gap-3">
            <span className="material-symbols-outlined text-[#735c00] text-xl">gpp_maybe</span>
            <div className="flex-1">
              <p className="font-semibold text-[#735c00] text-xs mb-1">Safe Meeting & Exchange Tips</p>
              <p className="text-[11px] leading-relaxed text-[#745c00]">
                Meet in well-lit public campus spots. Verify item ownership before handing over.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSafetyBannerOpen(false)}
              className="text-[#735c00] hover:opacity-70 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-8">
            <span className="material-symbols-outlined animate-spin text-[#002045] text-3xl">sync</span>
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-12 text-slate-400 text-xs font-semibold">
            No messages yet. Send a message or photo to start real-time chat!
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.sender_email?.toLowerCase() === currentUserEmail.toLowerCase();
            return (
              <div
                key={msg.id}
                className={`group relative flex flex-col max-w-[82%] ${
                  isMe ? 'self-end items-end' : 'self-start items-start'
                }`}
              >
                {!isMe && (
                  <span className="text-[10px] font-bold text-[#002045] mb-0.5 px-1">
                    {msg.sender_name || msg.sender_email}
                  </span>
                )}

                <div className="relative flex items-center gap-1 group">
                  {/* Single message delete button (shows on hover/tap) */}
                  <button
                    type="button"
                    onClick={() => handleSingleMessageDelete(msg.id)}
                    title="Delete for me"
                    className={`opacity-0 group-hover:opacity-100 transition-opacity p-1 text-slate-400 hover:text-red-600 rounded-full hover:bg-slate-100 cursor-pointer ${
                      isMe ? 'order-first' : 'order-last'
                    }`}
                  >
                    <span className="material-symbols-outlined text-sm">delete</span>
                  </button>

                  <div
                    className={`p-3.5 rounded-2xl shadow-sm text-sm leading-relaxed flex flex-col gap-2 ${
                      isMe
                        ? 'bg-[#002045] text-white rounded-br-none'
                        : 'bg-white text-[#0b1c30] rounded-bl-none border border-slate-200/60'
                    }`}
                  >
                    {/* Attached Image inside chat bubble */}
                    {msg.image_url && (
                      <div className="rounded-lg overflow-hidden border border-white/20 max-w-[240px]">
                        <img
                          src={msg.image_url}
                          alt="Attached media"
                          className="w-full h-auto max-h-56 object-cover cursor-pointer hover:scale-105 transition-transform"
                          onClick={() => setEnlargedImage(msg.image_url || null)}
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    )}
                    {msg.message && <span>{msg.message}</span>}
                  </div>
                </div>

                <span className="text-[9px] text-[#74777f] mt-1 px-1">
                  {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </main>

      {/* Image Preview Thumbnail Bar */}
      {imagePreviewUrl && (
        <div className="fixed bottom-[88px] left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-2 flex items-center justify-between max-w-2xl mx-auto shadow-md">
          <div className="flex items-center gap-3">
            <img
              src={imagePreviewUrl}
              alt="Selected Preview"
              className="w-12 h-12 rounded-lg object-cover border border-slate-300"
            />
            <span className="text-xs font-semibold text-[#002045]">Ready to send photo</span>
          </div>
          <button
            type="button"
            onClick={removeSelectedImage}
            className="text-red-500 hover:bg-red-50 p-1 rounded-full cursor-pointer"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
      )}

      {/* Bottom Input Area */}
      <footer className="fixed bottom-0 w-full backdrop-blur-xl bg-white/90 p-3 pb-6 z-50 border-t border-slate-200/60">
        <form onSubmit={handleSend} className="flex items-center gap-2 max-w-2xl mx-auto">
          {/* File input for images */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImageSelect}
            accept="image/*"
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-10 h-10 flex items-center justify-center text-[#002045] hover:bg-slate-100 rounded-full cursor-pointer transition-colors"
            title="Attach Image"
          >
            <span className="material-symbols-outlined">add_photo_alternate</span>
          </button>

          <div className="flex-1 relative flex items-center">
            <input
              type="text"
              className="w-full bg-[#eff4ff] border-none rounded-full px-5 py-3 pr-4 text-sm placeholder:text-[#43474e]/60 focus:ring-2 focus:ring-[#002045]/20 outline-none"
              placeholder={isOwner ? 'Reply to inquirer...' : 'Type a real-time message...'}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={uploadingImage}
            className="w-11 h-11 flex items-center justify-center rounded-full shadow-lg bg-[#002045] text-white active:scale-90 hover:bg-[#1a365d] transition-all cursor-pointer disabled:opacity-50"
          >
            {uploadingImage ? (
              <span className="material-symbols-outlined animate-spin">sync</span>
            ) : (
              <span className="material-symbols-outlined">send</span>
            )}
          </button>
        </form>
      </footer>

      {/* Enlarged Image Lightbox Modal */}
      {enlargedImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer"
          onClick={() => setEnlargedImage(null)}
        >
          <div className="relative max-w-3xl max-h-[90vh] overflow-hidden rounded-2xl shadow-2xl">
            <img src={enlargedImage} alt="Enlarged view" className="w-full h-auto max-h-[85vh] object-contain" />
            <button
              type="button"
              onClick={() => setEnlargedImage(null)}
              className="absolute top-3 right-3 bg-black/50 text-white rounded-full p-2 hover:bg-black/70"
            >
              <span className="material-symbols-outlined">close</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

