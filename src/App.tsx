import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ScreenId, TransitionType } from './types';

// Import all screen components
import { LoginScreen } from './components/screens/LoginScreen';
import { ChatWithOwnerScreen } from './components/screens/ChatWithOwnerScreen';
import { Dashboard3DScreen } from './components/screens/Dashboard3DScreen';
import { MessagesInboxScreen } from './components/screens/MessagesInboxScreen';
import { ProfilePageScreen } from './components/screens/ProfilePageScreen';
import { AdminDashboardScreen } from './components/screens/AdminDashboardScreen';
import { PostItemScreen } from './components/screens/PostItemScreen';
import { MyPostsScreen } from './components/screens/MyPostsScreen';
import { SearchResultsScreen } from './components/screens/SearchResultsScreen';
import { ItemDetailsScreen } from './components/screens/ItemDetailsScreen';
import { AddStaffScreen } from './components/screens/AddStaffScreen';
import { AdminSettingsScreen } from './components/screens/AdminSettingsScreen';
import { BlastMessageScreen } from './components/screens/BlastMessageScreen';
import { ExportReportsScreen } from './components/screens/ExportReportsScreen';
import { HelpCenterScreen } from './components/screens/HelpCenterScreen';
import { NotificationsScreen } from './components/screens/NotificationsScreen';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<ScreenId>('login');
  const [transition, setTransition] = useState<TransitionType>('none');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [selectedThreadKey, setSelectedThreadKey] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => undefined);
    }
  }, []);

  const handleNavigate = (nextScreen: ScreenId, trans: TransitionType = 'none') => {
    setTransition(trans);
    setCurrentScreen(nextScreen);
  };

  // Define variants based on transition type
  const getVariants = () => {
    switch (transition) {
      case 'push':
        return {
          initial: { x: '100%', opacity: 1 },
          animate: { x: 0, opacity: 1 },
          exit: { x: '-20%', opacity: 0.8 },
        };
      case 'push_back':
        return {
          initial: { x: '-100%', opacity: 1 },
          animate: { x: 0, opacity: 1 },
          exit: { x: '20%', opacity: 0.8 },
        };
      case 'slide_up':
        return {
          initial: { y: '100%', opacity: 1 },
          animate: { y: 0, opacity: 1 },
          exit: { y: '100%', opacity: 1 },
        };
      case 'none':
      default:
        return {
          initial: { opacity: 0.95 },
          animate: { opacity: 1 },
          exit: { opacity: 0.95 },
        };
    }
  };

  const variants = getVariants();

  const renderScreen = () => {
    switch (currentScreen) {
      case 'login':
        return <LoginScreen onNavigate={handleNavigate} />;
      case 'chat_with_owner': {
        const validThreadKey =
          selectedThreadKey &&
          selectedItemId &&
          (selectedThreadKey === selectedItemId || selectedThreadKey.startsWith(`${selectedItemId}:`))
            ? selectedThreadKey
            : null;
        return <ChatWithOwnerScreen onNavigate={handleNavigate} itemId={selectedItemId} chatId={selectedChatId} threadKey={validThreadKey} />;
      }
      case 'dashboard_3d':
        return <Dashboard3DScreen onNavigate={handleNavigate} onSelectItem={setSelectedItemId} />;
      case 'messages_inbox':
        return <MessagesInboxScreen onNavigate={handleNavigate} onSelectItem={setSelectedItemId} onSelectConversation={(itemId, chatId, threadKey) => { setSelectedItemId(itemId); setSelectedChatId(chatId); setSelectedThreadKey(threadKey); }} />;
      case 'profile':
        return <ProfilePageScreen onNavigate={handleNavigate} />;
      case 'admin_dashboard':
        return <AdminDashboardScreen onNavigate={handleNavigate} />;
      case 'post_item':
        return <PostItemScreen onNavigate={handleNavigate} />;
      case 'my_posts':
        return <MyPostsScreen onNavigate={handleNavigate} onSelectItem={setSelectedItemId} />;
      case 'search_results':
        return <SearchResultsScreen onNavigate={handleNavigate} onSelectItem={setSelectedItemId} />;
      case 'item_details':
        return <ItemDetailsScreen itemId={selectedItemId} onNavigate={handleNavigate} />;
      case 'add_staff':
        return <AddStaffScreen onNavigate={handleNavigate} />;
      case 'admin_settings':
        return <AdminSettingsScreen onNavigate={handleNavigate} />;
      case 'blast_message':
        return <BlastMessageScreen onNavigate={handleNavigate} />;
      case 'export_reports':
        return <ExportReportsScreen onNavigate={handleNavigate} />;
      case 'help_center':
        return <HelpCenterScreen onNavigate={handleNavigate} />;
      case 'notifications':
        return <NotificationsScreen onNavigate={handleNavigate} />;
      default:
        return <Dashboard3DScreen onNavigate={handleNavigate} onSelectItem={setSelectedItemId} />;
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#f8f9ff] text-[#0b1c30] overflow-x-hidden relative">
      <AnimatePresence mode="wait">
        <motion.div
          key={currentScreen}
          initial={variants.initial}
          animate={variants.animate}
          exit={variants.exit}
          transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
          className="w-full min-h-screen"
        >
          {renderScreen()}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
