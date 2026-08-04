import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ScreenId, TransitionType, Item } from '../../types';
import { getStoredItems, getResolvedItemIds } from '../../data/itemsStorage';
import { fetchItems, mapRowToItem } from '../../services/itemsService';
import { checkAnyUnreadMessages, subscribeToConversations } from '../../services/chatService';
import { BottomNav } from '../BottomNav';

interface Dashboard3DScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
  onSelectItem: (itemId: string) => void;
}

export const Dashboard3DScreen: React.FC<Dashboard3DScreenProps> = ({ onNavigate, onSelectItem }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [resolvedCount, setResolvedCount] = useState(0);
  const [hasUnread, setHasUnread] = useState(false);

  const currentUserEmail = localStorage.getItem('user_profile_email') || '';

  useEffect(() => {
    // Check unread messages status
    const checkUnread = async () => {
      const unread = await checkAnyUnreadMessages(currentUserEmail);
      setHasUnread(unread);
    };
    checkUnread();

    const unsubscribeChats = subscribeToConversations(currentUserEmail, () => {
      checkUnread();
    });

    // Load stored items immediately for fast render
    const loaded = getStoredItems();
    setItems(loaded);
    const resIds = getResolvedItemIds();
    setResolvedCount(resIds.length);

    // Fetch live items from Supabase DB so everyone sees newly added items
    fetchItems().then((dbRows) => {
      if (dbRows && dbRows.length > 0) {
        const mappedItems = dbRows
          .filter((row) => row.status !== 'resolved')
          .map(mapRowToItem);
        const resolvedDbCount = dbRows.filter((row) => row.status === 'resolved').length;
        setItems(mappedItems);
        setResolvedCount(resolvedDbCount);
      }
    });

    return () => {
      unsubscribeChats();
    };
  }, [currentUserEmail]);

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });

    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Central hub sphere
    const geometry = new THREE.IcosahedronGeometry(1.2, 1);
    const material = new THREE.MeshPhongMaterial({
      color: 0x002045,
      wireframe: true,
      transparent: true,
      opacity: 0.25,
    });
    const hub = new THREE.Mesh(geometry, material);
    scene.add(hub);

    // Floating items around the hub
    const itemGeometry = new THREE.BoxGeometry(0.25, 0.25, 0.25);
    const floatingItems: { mesh: THREE.Mesh; angle: number; speed: number }[] = [];

    for (let i = 0; i < 12; i++) {
      const itemMaterial = new THREE.MeshPhongMaterial({
        color: i % 2 === 0 ? 0xfed65b : 0x002045,
        transparent: true,
        opacity: 0.8,
      });
      const itemMesh = new THREE.Mesh(itemGeometry, itemMaterial);

      const angle = (i / 12) * Math.PI * 2;
      itemMesh.position.x = Math.cos(angle) * 3;
      itemMesh.position.z = Math.sin(angle) * 3;
      itemMesh.position.y = (Math.random() - 0.5) * 4;

      scene.add(itemMesh);
      floatingItems.push({ mesh: itemMesh, angle, speed: 0.002 + Math.random() * 0.004 });
    }

    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(5, 5, 5);
    scene.add(light);
    scene.add(new THREE.AmbientLight(0xffffff, 0.6));

    camera.position.z = 6;

    let animationFrameId: number;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      hub.rotation.y += 0.002;
      hub.rotation.x += 0.001;

      floatingItems.forEach((item) => {
        item.angle += item.speed;
        item.mesh.position.x = Math.cos(item.angle) * 3;
        item.mesh.position.z = Math.sin(item.angle) * 3;
        item.mesh.rotation.x += 0.01;
        item.mesh.rotation.y += 0.01;
      });

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
    };
  }, []);

  const lostCount = items.filter((i) => i.type === 'lost').length;
  const foundCount = items.filter((i) => i.type === 'found').length;
  const totalCount = items.length;
  const returnRatePercent = totalCount > 0 ? Math.round((resolvedCount / totalCount) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#f8f9ff] text-[#0b1c30] relative font-sans pb-32">
      {/* Three.js Background Canvas */}
      <canvas
        ref={canvasRef}
        className="fixed top-0 left-0 w-full h-full pointer-events-none z-0"
      />

      {/* TopAppBar */}
      <header className="fixed top-0 w-full z-40 backdrop-blur-xl bg-white/70 shadow-sm flex items-center justify-between px-4 h-14 border-b border-slate-200/50">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[#002045] text-2xl">school</span>
          <h1 className="text-xl font-extrabold text-[#002045] tracking-tight">Lost & Found</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('messages_inbox', 'push')}
            className="w-10 h-10 relative flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors active:scale-95 cursor-pointer text-[#43474e]"
            aria-label="Messages"
          >
            <span className="material-symbols-outlined">forum</span>
            {hasUnread && (
              <div className="absolute top-2 right-2 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></div>
            )}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('notifications', 'push')}
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors active:scale-95 cursor-pointer text-[#43474e]"
            aria-label="Notifications"
          >
            <span className="material-symbols-outlined">notifications</span>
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
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-20 px-4 max-w-2xl mx-auto space-y-6 relative z-10">
        {/* Search & Filters */}
        <section className="space-y-3">
          <div className="relative group cursor-pointer" onClick={() => onNavigate('search_results', 'push')}>
            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-[#74777f]">
              search
            </span>
            <input
              className="w-full h-12 pl-12 pr-4 bg-white/70 backdrop-blur-md border border-slate-200 rounded-xl shadow-sm focus:ring-2 focus:ring-[#002045]/20 text-base placeholder:text-[#74777f] transition-shadow cursor-pointer"
              placeholder="Search for lost & found items..."
              type="text"
              readOnly
            />
          </div>

          <div className="flex gap-2 overflow-x-auto no-scrollbar py-1">
            <button type="button" onClick={() => onNavigate('search_results', 'push')} className="flex-none px-4 py-2 bg-[#002045] text-white rounded-full text-xs font-semibold shadow-sm cursor-pointer">
              All
            </button>
            <button type="button" onClick={() => onNavigate('search_results', 'push')} className="flex-none px-4 py-2 bg-white/80 backdrop-blur-md text-[#43474e] rounded-full text-xs font-semibold shadow-sm border border-slate-200/50 hover:bg-slate-50 cursor-pointer">
              Electronics
            </button>
            <button type="button" onClick={() => onNavigate('search_results', 'push')} className="flex-none px-4 py-2 bg-white/80 backdrop-blur-md text-[#43474e] rounded-full text-xs font-semibold shadow-sm border border-slate-200/50 hover:bg-slate-50 cursor-pointer">
              ID/Cards
            </button>
            <button type="button" onClick={() => onNavigate('search_results', 'push')} className="flex-none px-4 py-2 bg-white/80 backdrop-blur-md text-[#43474e] rounded-full text-xs font-semibold shadow-sm border border-slate-200/50 hover:bg-slate-50 cursor-pointer">
              Bags
            </button>
            <button type="button" onClick={() => onNavigate('search_results', 'push')} className="flex-none px-4 py-2 bg-white/80 backdrop-blur-md text-[#43474e] rounded-full text-xs font-semibold shadow-sm border border-slate-200/50 hover:bg-slate-50 cursor-pointer">
              Books
            </button>
          </div>
        </section>

        {/* Active Stats Section */}
        <section className="relative overflow-hidden bg-[#1a365d]/90 backdrop-blur-xl rounded-2xl p-6 shadow-lg border border-white/10 text-white">
          <div className="relative z-10 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[#adc7f7] font-semibold text-lg">Campus Activity</h2>
              <span className="bg-[#fed65b] text-[#745c00] px-3 py-1 rounded-full text-xs font-semibold">
                Live Feed
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/10">
                <p className="text-[#adc7f7] text-xs font-semibold uppercase tracking-wider">Lost Reports</p>
                <p className="text-white text-3xl font-extrabold mt-1">{lostCount}</p>
              </div>
              <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 border border-white/10">
                <p className="text-[#adc7f7] text-xs font-semibold uppercase tracking-wider">Found Items</p>
                <p className="text-[#ffe088] text-3xl font-extrabold mt-1">{foundCount}</p>
              </div>
            </div>
            <div className="pt-1">
              <div className="w-full bg-white/20 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-[#ffe088] h-full rounded-full shadow-[0_0_8px_rgba(255,224,136,0.5)] transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(10, returnRatePercent))}%` }}
                ></div>
              </div>
              <p className="text-[#adc7f7] text-[11px] mt-2 font-medium">
                {resolvedCount} items returned ({returnRatePercent}% resolution rate)
              </p>
            </div>
          </div>
        </section>

        {/* Recent Posts Feed */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[#0b1c30] font-bold text-lg">Recent Posts</h3>
            <button
              type="button"
              onClick={() => onNavigate('search_results', 'push')}
              className="text-[#002045] font-semibold text-xs hover:underline cursor-pointer"
            >
              View All ({items.length})
            </button>
          </div>

          <div className="space-y-3">
            {items.slice(0, 5).map((item) => (
              <article
                key={item.id}
                onClick={() => {
                  onSelectItem(item.id);
                  onNavigate('item_details', 'push');
                }}
                className="bg-white/80 backdrop-blur-xl rounded-2xl p-3 shadow-sm border border-slate-200/60 flex gap-4 active:scale-[0.98] transition-transform cursor-pointer hover:shadow-md"
              >
                <div className="w-24 h-24 rounded-xl overflow-hidden flex-shrink-0 bg-slate-100">
                  <img
                    className="w-full h-full object-cover"
                    src={item.imageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="flex-grow flex flex-col justify-between py-0.5">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          item.type === 'lost'
                            ? 'bg-red-100 text-red-600'
                            : 'bg-amber-100 text-[#735c00]'
                        }`}
                      >
                        {item.type}
                      </span>
                      <span className="text-[#74777f] text-[11px]">{item.timeAgo}</span>
                    </div>
                    <h4 className="text-[#0b1c30] font-bold text-base leading-tight truncate">
                      {item.title}
                    </h4>
                    <div className="flex items-center gap-1 text-[#43474e]">
                      <span className="material-symbols-outlined text-[14px]">location_on</span>
                      <span className="text-xs truncate">{item.location}</span>
                    </div>
                  </div>
                </div>
              </article>
            ))}

            {items.length === 0 && (
              <div className="bg-white/80 backdrop-blur-xl p-8 rounded-2xl text-center border border-slate-200">
                <span className="material-symbols-outlined text-4xl text-[#c4c6cf]">inventory_2</span>
                <p className="font-bold text-sm text-[#002045] mt-2">No posts available yet</p>
                <p className="text-xs text-[#43474e] mt-1">Be the first to post a lost or found item!</p>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* FAB */}
      <button
        type="button"
        onClick={() => onNavigate('post_item', 'slide_up')}
        className="fixed bottom-24 right-4 w-14 h-14 bg-[#002045] hover:bg-[#1a365d] text-white rounded-2xl shadow-xl flex items-center justify-center z-40 active:scale-90 transition-transform cursor-pointer"
        aria-label="Post an Item"
      >
        <span className="material-symbols-outlined text-3xl">add</span>
      </button>

      {/* Bottom Navigation */}
      <BottomNav currentScreen="dashboard_3d" onNavigate={onNavigate} />
    </div>
  );
};
