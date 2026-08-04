import React, { useState, useRef } from 'react';
import { ScreenId, TransitionType, Item } from '../../types';
import { addStoredItem } from '../../data/itemsStorage';
import { addItem as addSupabaseItem } from '../../services/itemsService';
import { uploadItemImage } from '../../services/storageService';
import { BottomNav } from '../BottomNav';

interface PostItemScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
}

export const PostItemScreen: React.FC<PostItemScreenProps> = ({ onNavigate }) => {
  const [mode, setMode] = useState<'lost' | 'found'>('lost');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Electronics');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [privacyHidePhone, setPrivacyHidePhone] = useState(true);

  const [images, setImages] = useState<string[]>([]);
  const [isPublishing, setIsPublishing] = useState(false);
  const [published, setPublished] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    const files: File[] = Array.from(e.target.files);
    const remaining = 3 - images.length;
    const toAdd = files.slice(0, remaining);
    toAdd.forEach((file: File) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) {
          setImages((prev) => [...prev, ev.target!.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const handleImageRemove = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!title.trim()) {
      setErrorMsg('Item title is required.');
      return;
    }
    if (!description.trim()) {
      setErrorMsg('Description is required.');
      return;
    }

    const savePost = async () => {
      setIsPublishing(true);
      try {
        let finalImgUrl = images[0] || '';

        // Upload to Supabase Storage if user selected an image
        if (images[0] && images[0].startsWith('data:')) {
          const uploadedUrl = await uploadItemImage(images[0], mode);
          if (uploadedUrl) {
            finalImgUrl = uploadedUrl;
          }
        }

        const defaultImg =
          mode === 'lost'
            ? 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=500&auto=format&fit=crop&q=60'
            : 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=500&auto=format&fit=crop&q=60';

        const userEmail = localStorage.getItem('user_profile_email') || localStorage.getItem('user_profile_id') || 'student@university.edu';
        const userName = localStorage.getItem('user_profile_name') || 'Student User';

        const newItem: Item = {
          id: `item-${Date.now()}`,
          title: title.trim(),
          category,
          description: description.trim(),
          location: location.trim() || 'University Campus',
          date: date || new Date().toISOString().split('T')[0],
          type: mode,
          timeAgo: 'Just now',
          imageUrl: finalImgUrl || defaultImg,
          ownerName: userName,
        };

        // Save to Supabase DB
        const dbResult = await addSupabaseItem({
          title: newItem.title,
          category: newItem.category,
          type: newItem.type,
          location: newItem.location,
          date: newItem.date,
          description: newItem.description ?? '',
          image_url: newItem.imageUrl,
          status: 'active',
          owner_id: userEmail,
          owner_name: userName,
        });

        if (dbResult) {
          newItem.id = dbResult.id;
        }

        // Also save item locally as backup
        addStoredItem(newItem);

        setPublished(true);

        setTimeout(() => {
          onNavigate('my_posts', 'none');
        }, 1000);
      } catch (err) {
        console.error('Failed to publish item:', err);
        setErrorMsg('Failed to publish post. Please try again.');
      } finally {
        setIsPublishing(false);
      }
    };

    savePost();
  };

  return (
    <div className="bg-[#f8f9ff] text-[#0b1c30] min-h-screen font-sans antialiased pb-32">
      {/* TopAppBar */}
      <header className="fixed top-0 w-full z-40 backdrop-blur-xl bg-white/70 shadow-sm flex items-center justify-between px-4 h-14 border-b border-slate-200/50">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[#002045]">school</span>
          <h1 className="text-xl font-bold text-[#002045] tracking-tight">Lost & Found</h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('dashboard_3d', 'push_back')}
          className="material-symbols-outlined text-[#43474e] hover:bg-slate-100 transition-colors p-2 rounded-full active:scale-95 cursor-pointer"
        >
          close
        </button>
      </header>

      <main className="pt-20 px-4 max-w-2xl mx-auto">
        <form className="space-y-6" onSubmit={handleSubmit}>
          {/* Header Section: Toggle */}
          <section className="space-y-4">
            <div className="bg-[#eff4ff] rounded-xl p-1 flex items-center border border-slate-200/60">
              <button
                type="button"
                id="btnLost"
                onClick={() => setMode('lost')}
                className={`flex-1 py-3 px-4 rounded-lg font-semibold text-sm transition-all duration-200 cursor-pointer ${
                  mode === 'lost'
                    ? 'bg-[#002045] text-white shadow-sm'
                    : 'text-[#43474e] hover:bg-slate-200/50'
                }`}
              >
                Lost
              </button>
              <button
                type="button"
                id="btnFound"
                onClick={() => setMode('found')}
                className={`flex-1 py-3 px-4 rounded-lg font-semibold text-sm transition-all duration-200 cursor-pointer ${
                  mode === 'found'
                    ? 'bg-[#002045] text-white shadow-sm'
                    : 'text-[#43474e] hover:bg-slate-200/50'
                }`}
              >
                Found
              </button>
            </div>

            <div className="text-center">
              <h2 className="text-2xl font-bold text-[#002045]">
                {mode === 'lost' ? 'Report a Lost Item' : 'Report a Found Item'}
              </h2>
              <p className="text-[#43474e] text-sm mt-1">Fill in the details to help the community find it.</p>
            </div>
          </section>

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-xl text-xs font-semibold flex items-center gap-2">
              <span className="material-symbols-outlined text-sm">error</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Image Upload Grid */}
          <section className="space-y-2">
            <label className="text-xs font-semibold text-[#43474e] uppercase tracking-wider block">
              Photos (Max 3)
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleImageAdd}
            />
            <div className="grid grid-cols-3 gap-3">
              {images.length < 3 && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="aspect-square rounded-xl bg-[#d3e4fe]/50 border-2 border-dashed border-[#c4c6cf] flex flex-col items-center justify-center cursor-pointer hover:bg-[#d3e4fe] transition-colors active:scale-95"
                >
                  <span className="material-symbols-outlined text-[#002045]">add_a_photo</span>
                  <span className="text-[10px] font-semibold mt-1 text-[#002045]">Upload</span>
                </button>
              )}
              {images.map((src, idx) => (
                <div key={idx} className="aspect-square rounded-xl overflow-hidden relative border border-slate-200">
                  <img className="w-full h-full object-cover" src={src} alt={`Preview ${idx + 1}`} />
                  <button
                    type="button"
                    onClick={() => handleImageRemove(idx)}
                    className="absolute top-1 right-1 bg-black/60 text-white w-6 h-6 rounded-full flex items-center justify-center hover:bg-black/80 transition-colors cursor-pointer"
                    aria-label="Remove image"
                  >
                    <span className="material-symbols-outlined text-[14px]">close</span>
                  </button>
                </div>
              ))}
              {Array.from({ length: Math.max(0, 2 - images.length) }).map((_, idx) => (
                <div key={`empty-${idx}`} className="aspect-square rounded-xl bg-[#eff4ff] border border-dashed border-[#c4c6cf]" />
              ))}
            </div>
          </section>

          {/* Form Fields */}
          <div className="space-y-4 bg-white p-6 rounded-2xl shadow-sm border border-slate-200/60">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#43474e] block">Title</label>
              <input
                className="w-full h-12 px-4 rounded-lg border border-[#c4c6cf] bg-[#f8f9ff] focus:border-[#002045] focus:ring-1 focus:ring-[#002045] text-sm outline-none transition-all"
                placeholder="e.g. Blue Water Bottle, Black Leather Wallet"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#43474e] block">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-12 px-4 rounded-lg border border-[#c4c6cf] bg-[#f8f9ff] focus:border-[#002045] text-sm outline-none transition-all"
              >
                <option value="Electronics">Electronics</option>
                <option value="Books & Study Material">Books & Study Material</option>
                <option value="Clothing & Accessories">Clothing & Accessories</option>
                <option value="Keys & Wallets">Keys & Wallets</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#43474e] block">Detailed Description</label>
              <textarea
                className="w-full p-4 rounded-lg border border-[#c4c6cf] bg-[#f8f9ff] focus:border-[#002045] text-sm outline-none transition-all resize-none"
                placeholder="Describe unique features, stickers, brand names..."
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#43474e] block">Location</label>
                <div className="relative">
                  <input
                    className="w-full h-12 pl-10 pr-4 rounded-lg border border-[#c4c6cf] bg-[#f8f9ff] focus:border-[#002045] text-sm outline-none transition-all"
                    placeholder="e.g. Library 2nd Floor"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#43474e] text-sm">
                    location_on
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#43474e] block">Date</label>
                <div className="relative">
                  <input
                    className="w-full h-12 pl-10 pr-4 rounded-lg border border-[#c4c6cf] bg-[#f8f9ff] focus:border-[#002045] text-sm outline-none transition-all"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#43474e] text-sm">
                    calendar_today
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Privacy Protection */}
          <section className="bg-white p-4 rounded-2xl border border-slate-200/60 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#fed65b]/30 flex items-center justify-center">
                <span className="material-symbols-outlined text-[#735c00]">shield</span>
              </div>
              <div>
                <p className="font-bold text-sm text-[#0b1c30]">Privacy Protection</p>
                <p className="text-xs text-[#43474e]">Hide my phone number (In-app chat only)</p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={privacyHidePhone}
              onChange={(e) => setPrivacyHidePhone(e.target.checked)}
              className="w-5 h-5 accent-[#002045] cursor-pointer"
            />
          </section>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isPublishing || published}
            className={`w-full py-4 rounded-xl font-bold text-base shadow-lg active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer ${
              published
                ? 'bg-green-600 text-white'
                : 'bg-[#002045] text-white hover:bg-[#1a365d]'
            }`}
          >
            {isPublishing ? (
              <>
                <span className="material-symbols-outlined animate-spin text-[20px]">sync</span>
                <span>Publishing Post...</span>
              </>
            ) : published ? (
              <>
                <span className="material-symbols-outlined text-[20px]">check_circle</span>
                <span>Post Published!</span>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[20px]">send</span>
                <span>Publish Post</span>
              </>
            )}
          </button>
        </form>
      </main>

      {/* Bottom Navigation */}
      <BottomNav currentScreen="post_item" onNavigate={onNavigate} asAnchor={true} />
    </div>
  );
};
