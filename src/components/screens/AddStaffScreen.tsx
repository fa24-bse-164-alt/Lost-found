import React, { useState, useEffect } from 'react';
import { ScreenId, TransitionType, StaffMember } from '../../types';
import { mockStaff } from '../../data/mockData';
import { syncProfileToSupabase, fetchStaffProfiles } from '../../services/profileService';

interface AddStaffScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
}

const STAFF_STORAGE_KEY = 'app_staff_members';

export const AddStaffScreen: React.FC<AddStaffScreenProps> = ({ onNavigate }) => {
  const [staffList, setStaffList] = useState<StaffMember[]>(() => {
    try {
      const stored = localStorage.getItem(STAFF_STORAGE_KEY);
      return stored ? JSON.parse(stored) : mockStaff;
    } catch {
      return mockStaff;
    }
  });

  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Moderator');
  const [invited, setInvited] = useState(false);

  useEffect(() => {
    // Fetch staff profiles from Supabase DB to keep synced
    fetchStaffProfiles().then((dbProfiles) => {
      if (dbProfiles && dbProfiles.length > 0) {
        const mappedDbStaff: StaffMember[] = dbProfiles.map((p) => ({
          id: p.id || p.email,
          name: p.name || p.email.split('@')[0],
          email: p.email,
          role: p.role || 'Moderator',
          avatarUrl: p.avatar_url,
        }));

        setStaffList((prev) => {
          const merged = [...prev];
          mappedDbStaff.forEach((dbItem) => {
            if (!merged.some((m) => m.email.toLowerCase() === dbItem.email.toLowerCase())) {
              merged.push(dbItem);
            }
          });
          try {
            localStorage.setItem(STAFF_STORAGE_KEY, JSON.stringify(merged));
          } catch {}
          return merged;
        });
      }
    });
  }, []);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    const trimmedEmail = email.trim();
    const name = trimmedEmail.split('@')[0].replace('.', ' ');

    const newStaff: StaffMember = {
      id: Date.now().toString(),
      name,
      email: trimmedEmail,
      role,
      avatarUrl: undefined,
    };

    const updatedList = [newStaff, ...staffList.filter((s) => s.email.toLowerCase() !== trimmedEmail.toLowerCase())];
    setStaffList(updatedList);
    try {
      localStorage.setItem(STAFF_STORAGE_KEY, JSON.stringify(updatedList));
    } catch {}

    // Sync to Supabase profiles table
    await syncProfileToSupabase({
      email: trimmedEmail,
      name,
      role,
    });

    setEmail('');
    setInvited(true);
    setTimeout(() => setInvited(false), 2500);
  };

  const handleRemove = async (id: string) => {
    const targetMember = staffList.find((s) => s.id === id);
    const updatedList = staffList.filter((s) => s.id !== id);
    setStaffList(updatedList);
    try {
      localStorage.setItem(STAFF_STORAGE_KEY, JSON.stringify(updatedList));
    } catch {}

    if (targetMember) {
      // Reset role in Supabase profiles table to Student
      await syncProfileToSupabase({
        email: targetMember.email,
        name: targetMember.name,
        role: 'Student',
      });
    }
  };

  return (
    <div className="bg-[#f8f9ff] text-[#0b1c30] min-h-screen font-sans antialiased pb-28">
      {/* TopAppBar - XPATH target for header h1 */}
      <header className="fixed top-0 w-full z-40 backdrop-blur-xl bg-white/70 shadow-sm flex items-center justify-between px-4 h-14 border-b border-slate-200/50">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[#002045]">school</span>
          <h1
            onClick={() => onNavigate('admin_dashboard', 'push_back')}
            className="text-xl font-bold text-[#002045] cursor-pointer hover:underline flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-base">arrow_back</span>
            Manage Access
          </h1>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('profile', 'none')}
          className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-100 transition-colors text-[#43474e] cursor-pointer"
        >
          <span className="material-symbols-outlined">account_circle</span>
        </button>
      </header>

      <main className="pt-20 px-4 max-w-2xl mx-auto space-y-6">
        {/* Header Section */}
        <section>
          <h2 className="text-2xl font-bold text-[#002045] mb-1">Manage Staff</h2>
          <p className="text-sm text-[#43474e]">
            Grant or revoke administrative access for university personnel and student moderators.
          </p>
        </section>

        {/* Invite Form Card */}
        <section className="bg-white rounded-xl p-5 shadow-sm border border-slate-200/60">
          <div className="flex items-center gap-3 mb-4">
            <span className="material-symbols-outlined text-[#002045] bg-[#d6e3ff] p-2 rounded-lg">
              person_add
            </span>
            <h3 className="font-bold text-lg text-[#0b1c30]">Add New Staff</h3>
          </div>

          <form className="space-y-4" onSubmit={handleInvite}>
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#43474e]" htmlFor="email">
                University Email Address
              </label>
              <input
                className="w-full h-11 px-4 rounded-lg bg-[#eff4ff] border border-slate-200 focus:ring-2 focus:ring-[#002045]/20 text-sm outline-none text-[#0b1c30]"
                id="email"
                placeholder="name@university.edu"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#43474e]" htmlFor="role">
                Assign Role
              </label>
              <select
                className="w-full h-11 px-4 rounded-lg bg-[#eff4ff] border border-slate-200 focus:ring-2 focus:ring-[#002045]/20 text-sm outline-none text-[#0b1c30]"
                id="role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="Moderator">Moderator (Manage items & reports)</option>
                <option value="Admin">Admin (Full system control)</option>
                <option value="Viewer">Viewer (Read-only access)</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full h-11 bg-[#002045] hover:bg-[#1a365d] text-white rounded-lg font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-md cursor-pointer active:scale-95"
            >
              <span className="material-symbols-outlined text-sm">send</span>
              {invited ? 'Invitation Sent!' : 'Send Invitation'}
            </button>
          </form>
        </section>

        {/* Current Staff List */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-lg text-[#0b1c30]">Active Members</h3>
            <span className="bg-[#dce9ff] text-[#2d476f] px-3 py-1 rounded-full text-xs font-bold">
              {staffList.length} Staff Members
            </span>
          </div>

          <div className="space-y-2">
            {staffList.map((member) => (
              <div
                key={member.id}
                className="bg-white p-3 rounded-xl border border-slate-200/60 flex items-center justify-between hover:shadow-sm transition-shadow"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full overflow-hidden border border-slate-100 bg-[#d6e3ff] flex items-center justify-center flex-shrink-0">
                    {member.avatarUrl ? (
                      <img
                        className="w-full h-full object-cover"
                        src={member.avatarUrl}
                        alt={member.name}
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span className="material-symbols-outlined text-[#002045]">person</span>
                    )}
                  </div>
                  <div>
                    <p className="font-bold text-sm text-[#0b1c30]">{member.name}</p>
                    <p className="text-xs text-[#74777f]">{member.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold px-3 py-1 bg-[#fed65b] text-[#745c00] rounded-full">
                    {member.role}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemove(member.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                    title="Remove Member"
                  >
                    <span className="material-symbols-outlined">person_remove</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Security Notice */}
        <div className="p-4 bg-[#1a365d] text-white rounded-xl flex items-start gap-3 shadow-sm">
          <span className="material-symbols-outlined mt-0.5 text-[#adc7f7]">verified_user</span>
          <div>
            <p className="font-bold text-sm">Audit Log Active</p>
            <p className="text-xs text-[#adc7f7] mt-0.5 leading-relaxed">
              All changes to platform staff are recorded in the security audit log for compliance.
            </p>
          </div>
        </div>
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
