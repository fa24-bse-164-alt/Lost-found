import { supabase } from '../lib/supabase';
import { fetchItemById } from './itemsService';

export interface ChatMessage {
  id: string;
  item_id: string;
  sender_email: string;
  sender_name: string;
  message: string;
  image_url?: string | null;
  created_at: string;
  thread_key?: string;
  deleted_by?: string | null;
  deleted_by_users?: string[] | null;
}

export interface ConversationSummary {
  chatId: string;
  actualItemId: string;
  itemTitle: string;
  lastMessage: string;
  lastTime: string;
  unread: boolean;
  participantName?: string;
  threadKey: string;
}

// ── Check if a message is soft-deleted for a specific user ────
export const isDeletedForUser = (msg: ChatMessage, email?: string): boolean => {
  if (!email) return false;
  const norm = email.trim().toLowerCase();

  // Legacy single string check
  if (msg.deleted_by && msg.deleted_by.trim().toLowerCase() === norm) return true;

  // Multi-user string array check
  if (msg.deleted_by_users && Array.isArray(msg.deleted_by_users)) {
    return msg.deleted_by_users.some(
      (u) => typeof u === 'string' && u.trim().toLowerCase() === norm
    );
  }

  return false;
};

// ── Build a thread key for an inquiry conversation between an inquirer and owner ──
export const buildChatId = (itemId: string, inquirerEmail: string): string => {
  const sanitized = (inquirerEmail || 'user').replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
  return `${itemId}:${sanitized}`;
};

// ── Fetch messages for a specific item/thread ──────────────────
export const fetchItemMessages = async (
  itemId: string,
  threadKey?: string,
  currentUserEmail?: string
): Promise<ChatMessage[]> => {
  if (!itemId) return [];

  const { data, error } = await supabase
    .from('chats')
    .select('*')
    .eq('item_id', itemId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('fetchItemMessages error:', error);
    return [];
  }

  const allRows = (data ?? []) as ChatMessage[];

  let filtered = allRows;
  if (threadKey) {
    const threadMatches = allRows.filter((r) => r.thread_key === threadKey);
    if (threadMatches.length > 0) {
      filtered = threadMatches;
    }
  }

  const visibleMessages = filtered.filter((row: ChatMessage) => {
    return !isDeletedForUser(row, currentUserEmail);
  });

  return visibleMessages;
};

// ── Send a message (text + optional image) to a chat channel ───
export const sendChatMessage = async (
  itemId: string,
  senderEmail: string,
  senderName: string,
  message: string,
  threadKey?: string,
  imageUrl?: string
): Promise<ChatMessage | null> => {
  const payload: Record<string, any> = {
    item_id: itemId,
    sender_email: senderEmail,
    sender_name: senderName,
    message: message || (imageUrl ? 'Attached photo' : '...'),
    thread_key: threadKey || itemId,
  };

  if (imageUrl) {
    payload.image_url = imageUrl;
  }

  let { data, error } = await supabase
    .from('chats')
    .insert([payload])
    .select()
    .single();

  if (error && imageUrl) {
    console.warn('sendChatMessage with image_url column failed, attempting fallback insert:', error.message);
    const fallbackPayload = {
      item_id: itemId,
      sender_email: senderEmail,
      sender_name: senderName,
      message: message ? `${message}\n[Photo: ${imageUrl}]` : `[Photo: ${imageUrl}]`,
      thread_key: threadKey || itemId,
    };
    const retry = await supabase
      .from('chats')
      .insert([fallbackPayload])
      .select()
      .single();

    if (!retry.error) {
      data = retry.data;
      error = null;
    }
  }

  if (error) {
    console.error('sendChatMessage error:', error);
    if (typeof window !== 'undefined') {
      alert(`Database Error (chat not saved):\n${error.message}\n\nPlease run the full SQL schema in Supabase to fix table permissions or missing columns.`);
    }
    return null;
  }
  return data;
};

export const fetchItemThreadKeys = async (
  itemId: string
): Promise<Array<{ thread_key: string | null; sender_email: string | null }>> => {
  const { data, error } = await supabase
    .from('chats')
    .select('thread_key, sender_email')
    .eq('item_id', itemId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('fetchItemThreadKeys error:', error);
    return [];
  }

  return (data as Array<{ thread_key: string | null; sender_email: string | null }>) || [];
};

// ── Local Storage Unread Tracking ──────────────────────────────
export const markThreadAsRead = (threadKey: string) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(`read_chat_${threadKey}`, Date.now().toString());
  }
};

export const getThreadUnreadStatus = (
  threadKey: string,
  lastMessageTime: string,
  senderEmail: string,
  currentUserEmail: string
): boolean => {
  if (senderEmail.trim().toLowerCase() === currentUserEmail.trim().toLowerCase()) return false;
  if (typeof window === 'undefined') return false;

  const lastReadStr = localStorage.getItem(`read_chat_${threadKey}`);
  // If never opened, consider unread only if the message is less than 30 days old (to avoid old spam)
  if (!lastReadStr) {
    const msgTime = new Date(lastMessageTime).getTime();
    const thirtyDays = 30 * 24 * 60 * 60 * 1000;
    return (Date.now() - msgTime) < thirtyDays;
  }

  const lastReadTime = parseInt(lastReadStr, 10);
  const msgTime = new Date(lastMessageTime).getTime();

  return msgTime > lastReadTime;
};

// ── Fetch all conversations for the current user from Supabase ──
export const fetchMyConversations = async (
  userEmail: string
): Promise<ConversationSummary[]> => {
  const { data, error } = await supabase
    .from('chats')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('fetchMyConversations error:', error);
    return [];
  }

  if (!data || data.length === 0) return [];

  const normalizedEmail = (userEmail || '').trim().toLowerCase();
  const seen = new Set<string>();
  const summaries: ConversationSummary[] = [];

  for (const row of data as ChatMessage[]) {
    if (isDeletedForUser(row, normalizedEmail)) continue;

    const actualItemId = row.item_id;
    const itemRow = await fetchItemById(actualItemId);
    const ownerIdCleaned = (itemRow?.owner_id || '').trim().toLowerCase();
    const ownerMatches = ownerIdCleaned === normalizedEmail;
    const isSender = row.sender_email?.trim().toLowerCase() === normalizedEmail;

    if (!ownerMatches && !isSender) continue;

    const threadKey = row.thread_key || row.item_id;
    const uniqueKey = `${actualItemId}:${threadKey}`;
    if (seen.has(uniqueKey)) continue;
    seen.add(uniqueKey);

    const displayMsg = row.image_url && !row.message
      ? '📷 Photo'
      : row.image_url
      ? `📷 ${row.message}`
      : row.message;

    let participantName = 'User';
    if (ownerMatches) {
      participantName = isSender ? 'You (Owner)' : (row.sender_name || row.sender_email || 'Inquirer');
    } else {
      participantName = itemRow?.owner_name || 'Item Owner';
    }

    const unread = getThreadUnreadStatus(threadKey, row.created_at, row.sender_email, normalizedEmail);

    summaries.push({
      chatId: threadKey,
      actualItemId,
      itemTitle: itemRow?.title ?? 'Item Inquiry',
      lastMessage: displayMsg,
      lastTime: row.created_at,
      unread,
      participantName,
      threadKey,
    });
  }

  return summaries;
};

// ── Check if the user has any unread messages globally ──────────
export const checkAnyUnreadMessages = async (userEmail: string): Promise<boolean> => {
  if (!userEmail) return false;
  const convos = await fetchMyConversations(userEmail);
  return convos.some((c) => c.unread);
};

// ── Subscribe to realtime messages for a specific thread ─────────
// For inquirers: matches exact threadKey.
// For item owners: matches all inserts on item_id so they receive ALL inquirer messages.
export const subscribeToItemChats = (
  itemId: string,
  threadKey: string,
  currentUserEmail: string,
  onNewMessage: (msg: ChatMessage) => void,
  isOwner: boolean = false
) => {
  const channelName = `item_chat_${itemId}_${Date.now()}`;

  const channel = supabase
    .channel(channelName)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'chats',
        filter: `item_id=eq.${itemId}`,
      },
      (payload) => {
        const msg = payload.new as ChatMessage;
        if (msg.item_id !== itemId) return;

        // Owners receive ALL messages for their item regardless of threadKey
        // Inquirers only receive messages matching their threadKey
        if (!isOwner && threadKey && msg.thread_key && msg.thread_key !== threadKey) return;

        if (isDeletedForUser(msg, currentUserEmail)) return;
        onNewMessage(msg);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
};

// ── Soft Delete a Single Message for Current User only ────────
export const deleteSingleMessageForUser = async (
  messageId: string,
  currentUserEmail: string
): Promise<boolean> => {
  if (!messageId || !currentUserEmail) return false;
  const norm = currentUserEmail.trim().toLowerCase();

  try {
    const { data: msg, error: fetchErr } = await supabase
      .from('chats')
      .select('*')
      .eq('id', messageId)
      .single();

    if (fetchErr || !msg) return false;

    const existingUsers: string[] = Array.isArray(msg.deleted_by_users) ? [...msg.deleted_by_users] : [];
    if (!existingUsers.includes(norm)) {
      existingUsers.push(norm);
    }

    const { error: updateErr } = await supabase
      .from('chats')
      .update({
        deleted_by_users: existingUsers,
        deleted_by: existingUsers.join(','),
      })
      .eq('id', messageId);

    if (updateErr) {
      console.error('deleteSingleMessageForUser DB update error:', updateErr);
      await supabase.from('chats').update({ deleted_by: norm }).eq('id', messageId);
    }
    return true;
  } catch (err) {
    console.error('deleteSingleMessageForUser catch:', err);
    return false;
  }
};

// ── Delete Conversation for Current User (hard delete if both parties deleted) ──
export const deleteConversationMessages = async (
  itemId: string,
  threadKey: string | undefined,
  currentUserEmail: string
): Promise<boolean> => {
  if (!itemId || !currentUserEmail) return true;
  const norm = currentUserEmail.trim().toLowerCase();

  try {
    const { data, error } = await supabase.from('chats').select('*').eq('item_id', itemId);

    if (error || !data || data.length === 0) {
      return true;
    }

    const allRows = data as ChatMessage[];
    let targetRows = allRows;

    if (threadKey) {
      const threadMatches = allRows.filter((r) => r.thread_key === threadKey);
      if (threadMatches.length > 0) {
        targetRows = threadMatches;
      }
    }

    for (const row of targetRows) {
      const existingUsers: string[] = Array.isArray(row.deleted_by_users) ? [...row.deleted_by_users] : [];

      // Mark current user as deleted
      if (!existingUsers.includes(norm)) {
        existingUsers.push(norm);
      }

      // Determine if both participants (sender + any other unique user) have deleted
      // We collect all participants from sender_email and deleted_by_users
      const sender = (row.sender_email || '').trim().toLowerCase();
      const allParticipantsDeleted = existingUsers.includes(sender);

      if (allParticipantsDeleted && existingUsers.length >= 2) {
        // Both sides deleted — hard delete from DB
        await supabase.from('chats').delete().eq('id', row.id);
      } else {
        // Soft delete — mark for current user only
        await supabase
          .from('chats')
          .update({
            deleted_by_users: existingUsers,
            deleted_by: existingUsers.join(','),
          })
          .eq('id', row.id);
      }
    }

    return true;
  } catch (err) {
    console.error('deleteConversationMessages catch:', err);
    return true;
  }
};

export const subscribeToConversations = (
  userEmail: string,
  onRefresh: () => void
) => {
  const channel = supabase
    .channel(`user_conversations_${userEmail}_${Date.now()}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'chats',
      },
      () => {
        onRefresh();
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
};

