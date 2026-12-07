import { useEffect, useState } from 'react';
import { Loader2, Save, X } from 'lucide-react';
import axiosClient from '../../utils/axiosClient';

export default function ProfileEditModal({ isOpen, onClose, initialData, onSaved }) {
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    username: '',
    headline: '',
    bio: '',
    location: '',
    company: '',
    school: '',
    avatarUrl: '',
    githubUrl: '',
    linkedinUrl: '',
    websiteUrl: '',
    preferredLanguage: 'c++',
    profileVisibility: 'public'
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !initialData) return;
    setForm({
      firstName: initialData.user?.firstName || '',
      lastName: initialData.user?.lastName || '',
      username: initialData.user?.username || '',
      headline: initialData.profile?.headline || '',
      bio: initialData.user?.bio || '',
      location: initialData.user?.location || '',
      company: initialData.profile?.company || '',
      school: initialData.profile?.school || '',
      avatarUrl: initialData.user?.avatarUrl || '',
      githubUrl: initialData.user?.githubUrl || initialData.profile?.socialLinks?.github || '',
      linkedinUrl: initialData.profile?.socialLinks?.linkedin || '',
      websiteUrl: initialData.user?.websiteUrl || initialData.profile?.socialLinks?.website || '',
      preferredLanguage: initialData.profile?.preferredLanguage || 'c++',
      profileVisibility: initialData.user?.profileVisibility || 'public'
    });
    setError('');
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const { data } = await axiosClient.put('/profile/me', form);
      onSaved?.(data);
      onClose?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition-shadow';

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full max-w-2xl rounded-xl border border-zinc-800 bg-zinc-950 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800 bg-zinc-900/60">
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">Edit Profile</h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Update your Strike profile details
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[78vh] overflow-y-auto">
          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-400">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">First Name *</label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={20}
                value={form.firstName}
                onChange={handleChange('firstName')}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Last Name</label>
              <input
                type="text"
                maxLength={20}
                value={form.lastName}
                onChange={handleChange('lastName')}
                placeholder="Optional (3-20 chars)"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Username</label>
              <input
                type="text"
                value={form.username}
                onChange={handleChange('username')}
                placeholder="e.g. _55prince"
                className={inputClass}
              />
              <p className="text-[11px] text-zinc-500 mt-1">
                Lowercase letters, numbers, and underscores only
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Headline</label>
              <input
                type="text"
                maxLength={120}
                value={form.headline}
                onChange={handleChange('headline')}
                placeholder="e.g. Competitive Programmer"
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Bio</label>
            <textarea
              rows={3}
              maxLength={280}
              value={form.bio}
              onChange={handleChange('bio')}
              placeholder="Tell others what you are working on..."
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Location</label>
              <input
                type="text"
                value={form.location}
                onChange={handleChange('location')}
                placeholder="India"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Company</label>
              <input
                type="text"
                value={form.company}
                onChange={handleChange('company')}
                placeholder="Company or team"
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">School / College</label>
              <input
                type="text"
                value={form.school}
                onChange={handleChange('school')}
                placeholder="University"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Avatar Image URL</label>
              <input
                type="url"
                value={form.avatarUrl}
                onChange={handleChange('avatarUrl')}
                placeholder="https://..."
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">GitHub URL</label>
              <input
                type="url"
                value={form.githubUrl}
                onChange={handleChange('githubUrl')}
                placeholder="https://github.com/username"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">LinkedIn URL</label>
              <input
                type="url"
                value={form.linkedinUrl}
                onChange={handleChange('linkedinUrl')}
                placeholder="https://linkedin.com/in/..."
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Website URL</label>
              <input
                type="url"
                value={form.websiteUrl}
                onChange={handleChange('websiteUrl')}
                placeholder="https://yoursite.dev"
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Preferred Language</label>
              <select
                value={form.preferredLanguage}
                onChange={handleChange('preferredLanguage')}
                className={inputClass}
              >
                <option value="c++">C++</option>
                <option value="java">Java</option>
                <option value="javascript">JavaScript</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Profile Visibility</label>
              <select
                value={form.profileVisibility}
                onChange={handleChange('profileVisibility')}
                className={inputClass}
              >
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-zinc-700 text-xs font-medium text-zinc-300 hover:bg-zinc-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold disabled:opacity-60 transition-colors"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
