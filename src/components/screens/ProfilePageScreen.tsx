import React, { useState, useRef } from 'react';
import { ScreenId, TransitionType } from '../../types';
import { BottomNav } from '../BottomNav';

interface ProfilePageScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
}

export const ProfilePageScreen: React.FC<ProfilePageScreenProps> = ({ onNavigate }) => {
  // State for user profile with localStorage persistence
  const [name, setName] = useState<string>(() => localStorage.getItem('user_profile_name') || 'Your Name');
  const [role, setRole] = useState<string>(() => localStorage.getItem('user_profile_role') || 'Student');
  const [idNumber, setIdNumber] = useState<string>(() => localStorage.getItem('user_profile_id') || '');
  const [email, setEmail] = useState<string>(() => localStorage.getItem('user_profile_email') || '');
  const [avatarUrl, setAvatarUrl] = useState<string>(() => localStorage.getItem('user_profile_avatar') || '');

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editRole, setEditRole] = useState('Student');
  const [editIdNumber, setEditIdNumber] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editAvatarUrl, setEditAvatarUrl] = useState('');
  const [toastMessage, setToastMessage] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleOpenEditModal = () => {
    setEditName(name === 'Your Name' ? '' : name);
    setEditRole(role);
    setEditIdNumber(idNumber);
    setEditEmail(email);
    setEditAvatarUrl(avatarUrl);
    setIsEditModalOpen(true);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setEditAvatarUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = editName.trim() || 'Your Name';
    const finalRole = editRole.trim() || 'Student';
    const finalId = editIdNumber.trim();
    const finalEmail = editEmail.trim();
    const finalAvatar = editAvatarUrl.trim();

    setName(finalName);
    setRole(finalRole);
    setIdNumber(finalId);
    setEmail(finalEmail);
    setAvatarUrl(finalAvatar);

    localStorage.setItem('user_profile_name', finalName);
    localStorage.setItem('user_profile_role', finalRole);
    localStorage.setItem('user_profile_id', finalId);
    localStorage.setItem('user_profile_email', finalEmail);
    localStorage.setItem('user_profile_avatar', finalAvatar);

    setIsEditModalOpen(false);
    setToastMessage('Profile updated successfully!');
    setTimeout(() => setToastMessage(''), 3000);
  };

  return (
    <div className="bg-[#f8f9ff] text-[#0b1c30] min-h-screen font-sans antialiased pb-28 relative">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-[#002045] text-white px-5 py-2.5 rounded-full shadow-lg text-xs font-semibold flex items-center gap-2 animate-in fade-in slide-in-from-top-4 duration-200">
          <span className="material-symbols-outlined text-green-400 text-base">check_circle</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* TopAppBar */}
      <header className="fixed top-0 w-full z-40 bg-white/70 backdrop-blur-xl shadow-sm flex items-center justify-between px-4 h-14 border-b border-slate-200/50">
        <div className="flex items-center gap-3">
          <span className="material-symbols-outlined text-[#002045]">school</span>
          <h1 className="text-xl font-bold text-[#002045]">Lost & Found</h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('notifications', 'push')}
          className="material-symbols-outlined text-[#43474e] p-2 hover:bg-slate-100 transition-colors rounded-full active:scale-95 cursor-pointer"
          aria-label="Notifications"
        >
          notifications
        </button>
      </header>

      <main className="pt-20 px-4 max-w-2xl mx-auto">
        {/* Profile Hero Section */}
        <section className="mb-6">
          <div className="bg-white rounded-xl p-6 shadow-sm flex flex-col items-center text-center border border-slate-200/60 relative">
            <div className="relative mb-4 group">
              <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-[#dce9ff] ring-2 ring-[#002045]/10 bg-[#d6e3ff] flex items-center justify-center">
                {avatarUrl ? (
                  <img src={avatarUrl} alt={name} className="w-full h-full object-cover" />
                ) : (
                  <span className="material-symbols-outlined text-[#002045] text-5xl">person</span>
                )}
              </div>
              <button
                type="button"
                onClick={handleOpenEditModal}
                className="absolute bottom-0 right-0 bg-[#002045] text-white p-2 rounded-full shadow-lg border-2 border-white hover:scale-110 active:scale-95 transition-transform cursor-pointer"
                title="Edit Profile"
                aria-label="Edit Profile"
              >
                <span className="material-symbols-outlined text-sm block">edit</span>
              </button>
            </div>

            <h2 className="text-2xl font-bold text-[#002045]">{name}</h2>
            <p className="text-sm text-[#43474e] mt-1 font-medium">{role}</p>

            <button
              type="button"
              onClick={handleOpenEditModal}
              className="mt-3 px-4 py-1.5 bg-[#eff4ff] hover:bg-[#dce9ff] text-[#002045] rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border border-[#c4c6cf]/40"
            >
              <span className="material-symbols-outlined text-sm">edit</span>
              <span>Edit Profile</span>
            </button>

            <div className="mt-4 flex flex-col gap-2 w-full">
              <div className="flex items-center justify-between bg-[#eff4ff] px-4 py-2.5 rounded-lg">
                <span className="text-xs font-semibold text-[#74777f]">ID NUMBER</span>
                <span className="text-sm text-[#002045] font-semibold">{idNumber || '—'}</span>
              </div>
              <div className="flex items-center justify-between bg-[#eff4ff] px-4 py-2.5 rounded-lg">
                <span className="text-xs font-semibold text-[#74777f]">UNIVERSITY EMAIL</span>
                <span className="text-sm text-[#002045] font-semibold">{email || '—'}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Notification Preferences */}
        <section className="space-y-2 mb-6">
          <h3 className="text-xs font-semibold text-[#74777f] px-2 uppercase tracking-widest">Notifications</h3>
          <div className="bg-white rounded-xl overflow-hidden shadow-sm border border-slate-200/60">
            <div className="flex items-center justify-between p-4">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-[#fed65b] flex items-center justify-center text-[#745c00]">
                  <span className="material-symbols-outlined">notifications_active</span>
                </div>
                <div>
                  <p className="font-semibold text-base text-[#0b1c30]">Push Notifications</p>
                  <p className="text-xs text-[#43474e]">Instant alerts for found items</p>
                </div>
              </div>
              <input type="checkbox" defaultChecked className="w-5 h-5 accent-[#002045] cursor-pointer" />
            </div>
          </div>
        </section>

        {/* Support Section */}
        <section className="space-y-2 mb-6">
          <h3 className="text-xs font-semibold text-[#74777f] px-2 uppercase tracking-widest">Support</h3>
          <div className="bg-white rounded-xl overflow-hidden shadow-sm border border-slate-200/60">
            <button
              type="button"
              onClick={() => onNavigate('help_center', 'push')}
              className="w-full flex items-center justify-between p-4 hover:bg-[#eff4ff] transition-colors group cursor-pointer"
            >
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-[#dce9ff] flex items-center justify-center text-[#0b1c30]">
                  <span className="material-symbols-outlined">help</span>
                </div>
                <div className="text-left">
                  <p className="font-semibold text-base text-[#0b1c30]">Help Center</p>
                  <p className="text-xs text-[#43474e]">Guides, FAQs & Support</p>
                </div>
              </div>
              <span className="material-symbols-outlined text-[#74777f] group-hover:translate-x-1 transition-transform">
                chevron_right
              </span>
            </button>
          </div>
        </section>

        {/* Logout */}
        <button
          type="button"
          onClick={() => onNavigate('login', 'push_back')}
          className="w-full py-4 px-4 flex items-center justify-center gap-2 text-red-600 font-semibold bg-white rounded-xl shadow-sm border border-red-100 hover:bg-red-50 active:scale-[0.98] transition-all cursor-pointer mb-6"
        >
          <span className="material-symbols-outlined">logout</span>
          Logout
        </button>

        <p className="text-center text-xs font-medium text-[#74777f] pb-4">Version 2.4.0 (Build 882)</p>
      </main>

      {/* Edit Profile Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#dce9ff] flex items-center justify-center text-[#002045]">
                  <span className="material-symbols-outlined text-lg">edit</span>
                </div>
                <h3 className="font-bold text-lg text-[#002045]">Edit Profile</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsEditModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-[#43474e] cursor-pointer"
              >
                <span className="material-symbols-outlined text-xl">close</span>
              </button>
            </div>

            {/* Profile Picture Upload Section */}
            <div className="flex flex-col items-center gap-3 py-1">
              <div className="relative group">
                <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-[#dce9ff] ring-2 ring-[#002045]/10 bg-[#d6e3ff] flex items-center justify-center shadow-inner">
                  {editAvatarUrl ? (
                    <img src={editAvatarUrl} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <span className="material-symbols-outlined text-[#002045] text-5xl">person</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-0 right-0 bg-[#002045] text-white p-2 rounded-full shadow-lg border-2 border-white hover:scale-110 active:scale-95 transition-transform cursor-pointer"
                  title="Upload Picture"
                >
                  <span className="material-symbols-outlined text-sm block">photo_camera</span>
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
              />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3 py-1 bg-[#eff4ff] hover:bg-[#dce9ff] text-[#002045] text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-sm">upload</span>
                  <span>Upload Image</span>
                </button>
                {editAvatarUrl && (
                  <button
                    type="button"
                    onClick={() => setEditAvatarUrl('')}
                    className="px-3 py-1 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-sm">delete</span>
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>

            {/* Form Fields */}
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#002045] block">Full Name</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#74777f]">
                    <span className="material-symbols-outlined text-[20px]">person</span>
                  </span>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full h-11 pl-10 pr-4 bg-[#f8f9ff] border border-[#c4c6cf] rounded-lg focus:ring-2 focus:ring-[#002045] focus:border-[#002045] text-sm outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#002045] block">Role / Status</label>
                <select
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value)}
                  className="w-full h-11 px-4 bg-[#f8f9ff] border border-[#c4c6cf] rounded-lg focus:ring-2 focus:ring-[#002045] text-sm outline-none text-[#0b1c30]"
                >
                  <option value="Student">Student</option>
                  <option value="Faculty">Faculty</option>
                  <option value="Staff">Staff</option>
                  <option value="Visitor">Visitor</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#002045] block">Student / ID Number</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#74777f]">
                    <span className="material-symbols-outlined text-[20px]">badge</span>
                  </span>
                  <input
                    type="text"
                    value={editIdNumber}
                    onChange={(e) => setEditIdNumber(e.target.value)}
                    placeholder="e.g. 2024-BS-092"
                    className="w-full h-11 pl-10 pr-4 bg-[#f8f9ff] border border-[#c4c6cf] rounded-lg focus:ring-2 focus:ring-[#002045] focus:border-[#002045] text-sm outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#002045] block">University Email</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-[#74777f]">
                    <span className="material-symbols-outlined text-[20px]">mail</span>
                  </span>
                  <input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    placeholder="student@university.edu.pk"
                    className="w-full h-11 pl-10 pr-4 bg-[#f8f9ff] border border-[#c4c6cf] rounded-lg focus:ring-2 focus:ring-[#002045] focus:border-[#002045] text-sm outline-none"
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="flex-1 h-11 border border-slate-300 hover:bg-slate-50 font-semibold text-sm rounded-lg text-[#43474e] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 h-11 bg-[#002045] hover:bg-[#1a365d] text-white font-semibold text-sm rounded-lg shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95"
                >
                  <span className="material-symbols-outlined text-[18px]">save</span>
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bottom Navigation with anchor elements */}
      <BottomNav currentScreen="profile" onNavigate={onNavigate} asAnchor={true} />
    </div>
  );
};
