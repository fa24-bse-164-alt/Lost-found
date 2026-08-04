export type ScreenId =
  | 'login'
  | 'chat_with_owner'
  | 'dashboard_3d'
  | 'messages_inbox'
  | 'profile'
  | 'admin_dashboard'
  | 'post_item'
  | 'my_posts'
  | 'search_results'
  | 'item_details'
  | 'add_staff'
  | 'admin_settings'
  | 'blast_message'
  | 'export_reports'
  | 'help_center'
  | 'notifications';

export type TransitionType = 'push' | 'push_back' | 'slide_up' | 'none';

export interface Item {
  id: string;
  title: string;
  category: string;
  location: string;
  date: string;
  type: 'lost' | 'found';
  timeAgo: string;
  imageUrl: string;
  description?: string;
  ownerName?: string;
  status?: string;
}

export interface ChatThread {
  id: string;
  ownerName: string;
  itemTitle: string;
  avatarUrl: string;
  itemImageUrl: string;
  lastMessage: string;
  timeAgo: string;
  unread: boolean;
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarUrl?: string;
}
