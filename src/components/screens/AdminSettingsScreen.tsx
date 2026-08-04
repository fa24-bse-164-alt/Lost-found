import React, { useState, useEffect } from 'react';
import { ScreenId, TransitionType } from '../../types';
import { fetchStaffSsoSettings, saveStaffSsoSettings } from '../../services/profileService';

interface AdminSettingsScreenProps {
  onNavigate: (screen: ScreenId, transition?: TransitionType) => void;
}

export const AdminSettingsScreen: React.FC<AdminSettingsScreenProps> = ({ onNavigate }) => {
  const [allowSignups, setAllowSignups] = useState(true);
  const [autoApproval, setAutoApproval] = useState(false);
  const [saved, setSaved] = useState(false);

  // Staff SSO Password State
  const [ssoPassword, setSsoPassword] = useState<string>(() => {
    return localStorage.getItem('staff_sso_pass') || 'wasishah';
  });
  const [newSsoPassword, setNewSsoPassword] = useState('');
  const [confirmSsoPassword, setConfirmSsoPassword] = useState('');
  const [showSsoPass, setShowSsoPass] = useState(false);
  const [ssoPassMessage, setSsoPassMessage] = useState('');
  const [ssoPassError, setSsoPassError] = useState('');

  const [staffEmails, setStaffEmails] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem('staff_sso_emails');
      return stored ? JSON.parse(stored) : ['staff@university.edu.pk'];
    } catch {
      return ['staff@university.edu.pk'];
    }
  });
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [staffEmailMessage, setStaffEmailMessage] = useState('');
  const [staffEmailError, setStaffEmailError] = useState('');

  useEffect(() => {
    const loadSettings = async () => {
      const settings = await fetchStaffSsoSettings();
      if (settings) {
        setSsoPassword(settings.password || 'wasishah');
        localStorage.setItem('staff_sso_pass', settings.password || 'wasishah');
        const emails = settings.allowed_emails || [];
        setStaffEmails(emails.length ? emails : ['staff@university.edu.pk']);
        localStorage.setItem('staff_sso_emails', JSON.stringify(emails.length ? emails : ['staff@university.edu.pk']));
      }
    };

    loadSettings();
  }, []);

  useEffect(() => {
    localStorage.setItem('staff_sso_emails', JSON.stringify(staffEmails));
  }, [staffEmails]);

  const handleUpdateSsoPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSsoPassword.trim()) {
      setSsoPassError('Password cannot be empty.');
      return;
    }
    if (newSsoPassword !== confirmSsoPassword) {
      setSsoPassError('Passwords do not match.');
      return;
    }
    setSsoPassError('');
    const nextPassword = newSsoPassword.trim();
    localStorage.setItem('staff_sso_pass', nextPassword);
    await saveStaffSsoSettings({ password: nextPassword, allowed_emails: staffEmails });
    setSsoPassword(nextPassword);
    setNewSsoPassword('');
    setConfirmSsoPassword('');
    setSsoPassMessage('Staff SSO password updated successfully!');
    setTimeout(() => setSsoPassMessage(''), 3000);
  };

  const handleAddStaffEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newStaffEmail.trim().toLowerCase();

    if (!trimmed) {
      setStaffEmailError('Please enter a staff email.');
      return;
    }

    if (!trimmed.includes('@')) {
      setStaffEmailError('Please enter a valid email address.');
      return;
    }

    if (staffEmails.includes(trimmed)) {
      setStaffEmailError('This staff email is already allowed.');
      return;
    }

    const updated = [...staffEmails, trimmed];
    setStaffEmails(updated);
    await saveStaffSsoSettings({ password: ssoPassword, allowed_emails: updated });
    setNewStaffEmail('');
    setStaffEmailError('');
    setStaffEmailMessage('Staff email added successfully.');
    setTimeout(() => setStaffEmailMessage(''), 2500);
  };

  const handleRemoveStaffEmail = async (emailToRemove: string) => {
    const updated = staffEmails.filter((email) => email !== emailToRemove);
    setStaffEmails(updated);
    await saveStaffSsoSettings({ password: ssoPassword, allowed_emails: updated });
    setStaffEmailMessage('Staff email removed.');
    setTimeout(() => setStaffEmailMessage(''), 2500);
  };

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="bg-[#f8f9ff] text-[#0b1c30] min-h-screen font-sans antialiased pb-28">
      {/* Top App Bar */}
      <header className="fixed top-0 w-full z-40 backdrop-blur-xl bg-white/70 shadow-sm flex items-center justify-between px-4 h-14 border-b border-slate-200/50 max-w-4xl mx-auto">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('admin_dashboard', 'push_back')}
            className="p-1 text-[#002045] cursor-pointer hover:bg-slate-100 rounded-full"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
          <span className="material-symbols-outlined text-[#002045]">school</span>
          <h1 className="text-xl font-bold text-[#002045]">Lost & Found</h1>
        </div>
        <div className="flex items-center gap-2">
          <div
            onClick={() => onNavigate('profile', 'none')}
            className="w-8 h-8 rounded-full bg-[#d6e3ff] flex items-center justify-center border border-[#c4c6cf] cursor-pointer"
          >
            <span className="material-symbols-outlined text-[#002045] text-base">person</span>
          </div>
        </div>
      </header>

      <main className="pt-20 px-4 max-w-4xl mx-auto space-y-6">
        {/* Page Header */}
        <section className="py-2">
          <h2 className="text-2xl font-bold text-[#002045]">Admin Settings</h2>
          <p className="text-sm text-[#43474e] mt-1">
            Configure platform rules, manage notifications, and set compliance policies.
          </p>
        </section>

        {/* Platform Configuration */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-slate-200/60">
          <div className="p-4 border-b border-slate-100 flex items-center gap-3">
            <span className="material-symbols-outlined text-[#002045]">settings</span>
            <h3 className="font-bold text-lg text-[#002045]">Platform Configuration</h3>
          </div>

          <div className="divide-y divide-slate-100">
            {/* Toggle Item */}
            <div className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
              <div>
                <p className="font-semibold text-base text-[#0b1c30]">Allow New Signups</p>
                <p className="text-xs text-[#43474e]">Enable university members to create new accounts.</p>
              </div>
              <input
                type="checkbox"
                checked={allowSignups}
                onChange={(e) => setAllowSignups(e.target.checked)}
                className="w-5 h-5 accent-[#002045] cursor-pointer"
              />
            </div>

            {/* Toggle Item */}
            <div className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
              <div>
                <p className="font-semibold text-base text-[#0b1c30]">Auto-Approval for Posts</p>
                <p className="text-xs text-[#43474e]">New reports go live immediately without moderator review.</p>
              </div>
              <input
                type="checkbox"
                checked={autoApproval}
                onChange={(e) => setAutoApproval(e.target.checked)}
                className="w-5 h-5 accent-[#002045] cursor-pointer"
              />
            </div>

            {/* Action Item - XPATH target: //button[contains(., 'Manage')] */}
            <div className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
              <div>
                <p className="font-semibold text-base text-[#0b1c30]">Moderator Access List</p>
                <p className="text-xs text-[#43474e]">Currently 12 administrators assigned.</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('add_staff', 'push')}
                className="text-[#002045] font-semibold text-sm flex items-center gap-1 active:scale-95 transition-transform cursor-pointer hover:underline"
              >
                Manage <span className="material-symbols-outlined text-[18px]">chevron_right</span>
              </button>
            </div>
          </div>
        </div>

        {/* Staff SSO Security & Password Settings */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-slate-200/60">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#fed65b]/30 flex items-center justify-center text-[#745c00]">
                <span className="material-symbols-outlined text-lg">key</span>
              </div>
              <div>
                <h3 className="font-bold text-lg text-[#002045]">Staff SSO Password</h3>
                <p className="text-xs text-[#43474e]">Set and change authentication password for Staff SSO login.</p>
              </div>
            </div>
            <div className="bg-[#eff4ff] px-3 py-1 rounded-lg border border-[#c4c6cf]/40 flex items-center gap-2">
              <span className="text-xs font-semibold text-[#74777f]">Current:</span>
              <span className="text-xs font-mono font-bold text-[#002045]">
                {showSsoPass ? ssoPassword : '••••••••'}
              </span>
              <button
                type="button"
                onClick={() => setShowSsoPass(!showSsoPass)}
                className="text-[#74777f] hover:text-[#002045] cursor-pointer"
                title={showSsoPass ? 'Hide Password' : 'Show Password'}
              >
                <span className="material-symbols-outlined text-[16px]">
                  {showSsoPass ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          <form onSubmit={handleUpdateSsoPassword} className="p-4 space-y-4">
            {ssoPassMessage && (
              <div className="p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-xs font-semibold flex items-center gap-2">
                <span className="material-symbols-outlined text-sm">check_circle</span>
                {ssoPassMessage}
              </div>
            )}
            {ssoPassError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-xs font-semibold flex items-center gap-2">
                <span className="material-symbols-outlined text-sm">error</span>
                {ssoPassError}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#43474e] block">
                  New SSO Password
                </label>
                <input
                  type="password"
                  className="w-full h-11 bg-[#eff4ff] border border-[#c4c6cf] rounded-lg px-4 text-sm text-[#0b1c30] outline-none focus:ring-2 focus:ring-[#002045]"
                  placeholder="Enter new password"
                  value={newSsoPassword}
                  onChange={(e) => setNewSsoPassword(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#43474e] block">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  className="w-full h-11 bg-[#eff4ff] border border-[#c4c6cf] rounded-lg px-4 text-sm text-[#0b1c30] outline-none focus:ring-2 focus:ring-[#002045]"
                  placeholder="Confirm new password"
                  value={confirmSsoPassword}
                  onChange={(e) => setConfirmSsoPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                className="px-6 h-11 font-bold text-xs bg-[#002045] hover:bg-[#1a365d] text-white rounded-lg shadow-md active:scale-95 transition-all cursor-pointer flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-sm">lock_reset</span>
                <span>Update SSO Password</span>
              </button>
            </div>
          </form>

          <div className="border-t border-slate-100 p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-sm text-[#002045]">Allowed Staff Emails</h4>
                <p className="text-xs text-[#43474e]">These emails can use the Staff SSO login flow.</p>
              </div>
            </div>

            {staffEmailMessage && (
              <div className="p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-xs font-semibold flex items-center gap-2">
                <span className="material-symbols-outlined text-sm">check_circle</span>
                {staffEmailMessage}
              </div>
            )}
            {staffEmailError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-xs font-semibold flex items-center gap-2">
                <span className="material-symbols-outlined text-sm">error</span>
                {staffEmailError}
              </div>
            )}

            <form onSubmit={handleAddStaffEmail} className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                className="flex-1 h-11 bg-[#eff4ff] border border-[#c4c6cf] rounded-lg px-4 text-sm text-[#0b1c30] outline-none focus:ring-2 focus:ring-[#002045]"
                placeholder="staff@university.edu.pk"
                value={newStaffEmail}
                onChange={(e) => setNewStaffEmail(e.target.value)}
              />
              <button
                type="submit"
                className="h-11 px-4 font-semibold text-xs bg-[#fed65b] text-[#745c00] rounded-lg shadow-sm active:scale-95 transition-all cursor-pointer"
              >
                Add Staff Email
              </button>
            </form>

            <div className="space-y-2">
              {staffEmails.map((email) => (
                <div key={email} className="flex items-center justify-between rounded-lg border border-slate-200 bg-[#f8f9ff] px-3 py-2">
                  <span className="text-sm font-medium text-[#002045]">{email}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveStaffEmail(email)}
                    className="text-red-600 text-xs font-semibold hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-slate-200/60">
          <div className="p-4 border-b border-slate-100 flex items-center gap-3">
            <span className="material-symbols-outlined text-[#002045]">mail</span>
            <h3 className="font-bold text-lg text-[#002045]">Email Templates</h3>
          </div>

          <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg border border-slate-200 bg-[#eff4ff] hover:border-[#002045]/40 transition-all cursor-pointer group">
              <div className="flex items-center justify-between mb-2">
                <span className="bg-[#fed65b] text-[#745c00] text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded">
                  Notification
                </span>
                <span className="material-symbols-outlined text-[#43474e] group-hover:text-[#002045]">
                  edit_square
                </span>
              </div>
              <p className="font-bold text-sm text-[#0b1c30]">Item Matched Alert</p>
              <p className="text-xs text-[#43474e] mt-1">Sent when a potential match is found for a lost item.</p>
            </div>

            <div className="p-4 rounded-lg border border-slate-200 bg-[#eff4ff] hover:border-[#002045]/40 transition-all cursor-pointer group">
              <div className="flex items-center justify-between mb-2">
                <span className="bg-[#d3e4fe] text-[#002045] text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded">
                  Security
                </span>
                <span className="material-symbols-outlined text-[#43474e] group-hover:text-[#002045]">
                  edit_square
                </span>
              </div>
              <p className="font-bold text-sm text-[#0b1c30]">Welcome Email</p>
              <p className="text-xs text-[#43474e] mt-1">Standard onboarding message for new student accounts.</p>
            </div>

            <div className="p-4 rounded-lg border border-dashed border-[#c4c6cf] flex flex-col items-center justify-center text-[#43474e] hover:bg-slate-50 transition-colors cursor-pointer">
              <span className="material-symbols-outlined mb-1">add</span>
              <p className="text-xs font-semibold">Create Custom Template</p>
            </div>
          </div>
        </div>

        {/* Data Retention */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-slate-200/60 mb-8">
          <div className="p-4 border-b border-slate-100 flex items-center gap-3">
            <span className="material-symbols-outlined text-[#002045]">database</span>
            <h3 className="font-bold text-lg text-[#002045]">Data Retention</h3>
          </div>

          <div className="p-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#43474e] block">Keep "Lost" Posts For</label>
                <select className="w-full h-11 bg-[#eff4ff] border border-[#c4c6cf] rounded-lg px-4 text-sm text-[#0b1c30] outline-none">
                  <option>90 Days</option>
                  <option>180 Days (Semester)</option>
                  <option>365 Days (Full Year)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#43474e] block">Archive "Claimed" Items After</label>
                <select className="w-full h-11 bg-[#eff4ff] border border-[#c4c6cf] rounded-lg px-4 text-sm text-[#0b1c30] outline-none">
                  <option>30 Days</option>
                  <option>60 Days</option>
                  <option>90 Days</option>
                </select>
              </div>
            </div>

            <div className="bg-red-50 p-4 rounded-lg border border-red-200 flex gap-3 items-start">
              <span className="material-symbols-outlined text-red-600">info</span>
              <div>
                <p className="font-bold text-xs text-red-600">Compliance Note</p>
                <p className="text-xs text-red-900 mt-0.5">
                  The university policy requires holding physical high-value items for at least 180 days.
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 flex justify-end gap-3 border-t border-slate-100">
            <button
              type="button"
              className="px-5 h-11 font-semibold text-xs text-[#43474e] hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Reset Defaults
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-6 h-11 font-bold text-xs bg-[#002045] hover:bg-[#1a365d] text-white rounded-lg shadow-md active:scale-95 transition-all cursor-pointer"
            >
              {saved ? 'Saved!' : 'Save Changes'}
            </button>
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
