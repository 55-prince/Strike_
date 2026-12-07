import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Check,
  Code2,
  Github,
  Globe,
  GraduationCap,
  Linkedin,
  LogOut,
  MapPin,
  Pencil,
  RefreshCw,
  Settings,
  Share2,
  ShieldCheck,
  UserCheck,
  UserCircle,
  UserPlus
} from 'lucide-react';
import axiosClient from '../utils/axiosClient';
import { logoutUser, updateAuthUser } from '../authSlice';
import { clearProblemState } from '../store/problemSlice';
import OverviewStatsCard from '../components/profile/OverviewStatsCard';
import SolvedProgressCard from '../components/profile/SolvedProgressCard';
import SubmissionHeatmap from '../components/profile/SubmissionHeatmap';
import SkillsCard from '../components/profile/SkillsCard';
import RecentActivityTabs from '../components/profile/RecentActivityTabs';
import ProfileEditModal from '../components/profile/ProfileEditModal';

export default function ProfilePage({ defaultEditOpen = false }) {
  const { username } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user: authUser } = useSelector((state) => state.auth);

  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedYear, setSelectedYear] = useState('current');
  const [editModalOpen, setEditModalOpen] = useState(defaultEditOpen);
  const [copiedShare, setCopiedShare] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const loadProfile = useCallback(async (yearParam = selectedYear) => {
    setLoading(true);
    setError('');
    try {
      const endpoint = username
        ? `/profile/${encodeURIComponent(username)}`
        : '/profile/me';
      const { data } = await axiosClient.get(endpoint, {
        params: { year: yearParam }
      });
      setProfileData(data);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load profile data right now.'
      );
    } finally {
      setLoading(false);
    }
  }, [username, selectedYear]);

  useEffect(() => {
    loadProfile(selectedYear);
  }, [loadProfile, selectedYear]);

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    if (defaultEditOpen || searchParams.get('edit') === 'true') {
      setEditModalOpen(true);
    }
  }, [defaultEditOpen, location.search]);

  const handleLogout = async () => {
    setMenuOpen(false);
    await dispatch(logoutUser());
    dispatch(clearProblemState());
    navigate('/login');
  };

  const handleShareProfile = async () => {
    const handle = profileData?.user?.username || profileData?.user?._id;
    const shareUrl = handle
      ? `${window.location.origin}/profile/${handle}`
      : window.location.href;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      window.setTimeout(() => setCopiedShare(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleToggleFollow = async () => {
    const targetId = profileData?.user?.username || profileData?.user?._id;
    if (!targetId || followLoading) return;
    setFollowLoading(true);
    try {
      const { data } = await axiosClient.post(`/profile/${encodeURIComponent(targetId)}/follow`);
      setProfileData((prev) =>
        prev
          ? {
              ...prev,
              isFollowing: data.isFollowing,
              profile: {
                ...prev.profile,
                followersCount: data.followersCount
              }
            }
          : prev
      );
    } catch (err) {
      console.error('Failed to update follow status:', err);
    } finally {
      setFollowLoading(false);
    }
  };

  const handleProfileSaved = (updatedPayload) => {
    setProfileData(updatedPayload);
    if (updatedPayload?.authUser) {
      dispatch(updateAuthUser(updatedPayload.authUser));
    }
  };

  const pUser = profileData?.user;
  const profile = profileData?.profile;
  const stats = profileData?.stats;
  const isOwner = Boolean(profileData?.isOwner);

  const fullName = pUser
    ? [pUser.firstName, pUser.lastName].filter(Boolean).join(' ')
    : authUser?.firstName || 'Coder';
  const avatarLetter = (pUser?.firstName?.[0] || authUser?.firstName?.[0] || 'U').toUpperCase();

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      {/* Top bar matching ProblemPage.jsx */}
      <header className="sticky top-0 z-40 flex items-center justify-between px-4 py-2 border-b border-zinc-800 bg-zinc-900/60 backdrop-blur-md gap-4">
        <div className="flex items-center gap-3 shrink-0">
          <NavLink to="/" className="flex items-center gap-2 group">
            <span className="w-7 h-7 rounded-md bg-blue-600 flex items-center justify-center">
              <Code2 size={16} className="text-white" />
            </span>
            <span className="text-sm font-bold tracking-wide text-zinc-100 group-hover:text-blue-400 transition-colors">
              STRIKE
            </span>
          </NavLink>

          <span className="text-zinc-700">/</span>

          <nav className="hidden sm:flex items-center gap-4 text-xs font-medium text-zinc-400">
            <NavLink to="/" className="hover:text-zinc-100 transition-colors">
              Home
            </NavLink>
            <NavLink to="/practice" className="hover:text-zinc-100 transition-colors">
              Practice
            </NavLink>
            <span className="text-blue-400 font-semibold">Profile</span>
            {authUser?.role === 'admin' && (
              <NavLink to="/admin" className="hover:text-zinc-100 transition-colors">
                Admin
              </NavLink>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/practice')}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-zinc-300 hover:text-zinc-100 bg-zinc-800/70 hover:bg-zinc-800 border border-zinc-700 transition-colors"
          >
            <ArrowLeft size={13} /> Problems
          </button>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="w-8 h-8 rounded-full bg-blue-600 hover:bg-blue-500 flex items-center justify-center text-sm font-semibold text-white overflow-hidden transition-colors"
            >
              {authUser?.avatarUrl ? (
                <img
                  src={authUser.avatarUrl}
                  alt={authUser.firstName || 'User'}
                  className="w-full h-full object-cover"
                />
              ) : authUser?.firstName ? (
                authUser.firstName[0].toUpperCase()
              ) : (
                <UserCircle size={18} />
              )}
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-xl border border-zinc-800 bg-zinc-900 shadow-xl py-2 z-50">
                <div className="px-4 py-2 border-b border-zinc-800">
                  <p className="text-sm font-semibold text-zinc-100">
                    Welcome, {authUser?.firstName || 'there'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    navigate('/profile');
                  }}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800 transition-colors"
                >
                  <UserCircle size={15} /> Profile
                </button>
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setEditModalOpen(true);
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800 transition-colors"
                  >
                    <Settings size={15} /> Edit Profile
                  </button>
                )}
                {authUser?.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('/admin');
                    }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800 transition-colors"
                  >
                    <ShieldCheck size={15} /> Admin
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-rose-400 hover:bg-zinc-800 transition-colors"
                >
                  <LogOut size={15} /> Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
        {loading && !profileData ? (
          <div className="flex justify-center items-center min-h-[60vh]">
            <span className="loading loading-spinner loading-lg text-blue-500"></span>
          </div>
        ) : error && !profileData ? (
          <div className="max-w-md mx-auto my-16 rounded-xl border border-zinc-800 bg-zinc-900/60 p-6 text-center space-y-4">
            <AlertCircle className="w-9 h-9 text-rose-400 mx-auto" />
            <h2 className="text-base font-semibold text-zinc-100">Profile Unavailable</h2>
            <p className="text-sm text-zinc-400">{error}</p>
            <div className="flex justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate('/practice')}
                className="px-3.5 py-2 rounded-lg border border-zinc-700 hover:bg-zinc-800 text-xs font-medium transition-colors"
              >
                Back to Problems
              </button>
              <button
                type="button"
                onClick={() => loadProfile(selectedYear)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors"
              >
                <RefreshCw size={13} /> Retry
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-5 items-start">
            {/* Left Sidebar */}
            <aside className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 space-y-4">
              {/* Identity */}
              <div className="flex items-start gap-3.5">
                {pUser?.avatarUrl ? (
                  <img
                    src={pUser.avatarUrl}
                    alt={fullName}
                    className="w-14 h-14 rounded-lg object-cover border border-zinc-700 shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-lg bg-blue-600/15 border border-blue-500/30 flex items-center justify-center text-xl font-bold text-blue-400 shrink-0">
                    {avatarLetter}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h1 className="text-base font-semibold text-zinc-50 truncate">{fullName}</h1>
                    {pUser?.role === 'admin' && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-medium border border-blue-500/30 bg-blue-500/10 text-blue-300">
                        Admin
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-400 font-mono truncate mt-0.5">
                    @{pUser?.displayHandle}
                  </p>
                  <p className="text-xs text-zinc-400 mt-1.5">
                    Rank <span className="font-mono text-blue-400 font-medium">#{stats?.rank ?? 1}</span>
                  </p>
                </div>
              </div>

              {(profile?.headline || pUser?.bio) && (
                <div className="space-y-1 text-xs">
                  {profile?.headline && (
                    <p className="font-medium text-zinc-200">{profile.headline}</p>
                  )}
                  {pUser?.bio && <p className="text-zinc-400 leading-relaxed">{pUser.bio}</p>}
                </div>
              )}

              <div className="flex items-center gap-3 text-xs text-zinc-400 font-mono">
                <span>
                  <strong className="text-zinc-200">{profile?.followingCount ?? 0}</strong> Following
                </span>
                <span className="text-zinc-700">·</span>
                <span>
                  <strong className="text-zinc-200">{profile?.followersCount ?? 0}</strong> Followers
                </span>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2">
                {isOwner ? (
                  <button
                    type="button"
                    onClick={() => setEditModalOpen(true)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 text-xs font-medium transition-colors"
                  >
                    <Pencil size={13} /> Edit Profile
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleToggleFollow}
                    disabled={followLoading}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-medium transition-colors border ${
                      profileData?.isFollowing
                        ? 'border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200'
                        : 'border-blue-500/40 bg-blue-600 hover:bg-blue-500 text-white'
                    }`}
                  >
                    {profileData?.isFollowing ? (
                      <>
                        <UserCheck size={13} /> Following
                      </>
                    ) : (
                      <>
                        <UserPlus size={13} /> Follow
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleShareProfile}
                  title="Copy profile link"
                  className="p-2 rounded-lg border border-zinc-800 bg-zinc-950/60 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
                >
                  {copiedShare ? <Check size={14} className="text-blue-400" /> : <Share2 size={14} />}
                </button>
              </div>

              {/* Metadata & Links */}
              {(pUser?.location ||
                profile?.company ||
                profile?.school ||
                profile?.socialLinks?.github ||
                profile?.socialLinks?.linkedin ||
                profile?.socialLinks?.website) && (
                <div className="border-t border-zinc-800/80 pt-3.5 space-y-2 text-xs text-zinc-400">
                  {pUser?.location && (
                    <div className="flex items-center gap-2">
                      <MapPin size={13} className="text-zinc-500 shrink-0" />
                      <span className="truncate">{pUser.location}</span>
                    </div>
                  )}
                  {profile?.company && (
                    <div className="flex items-center gap-2">
                      <Building2 size={13} className="text-zinc-500 shrink-0" />
                      <span className="truncate">{profile.company}</span>
                    </div>
                  )}
                  {profile?.school && (
                    <div className="flex items-center gap-2">
                      <GraduationCap size={13} className="text-zinc-500 shrink-0" />
                      <span className="truncate">{profile.school}</span>
                    </div>
                  )}
                  {profile?.socialLinks?.github && (
                    <a
                      href={profile.socialLinks.github}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 hover:text-blue-400 transition-colors"
                    >
                      <Github size={13} className="text-zinc-500 shrink-0" />
                      <span className="truncate">{profile.socialLinks.github}</span>
                    </a>
                  )}
                  {profile?.socialLinks?.linkedin && (
                    <a
                      href={profile.socialLinks.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 hover:text-blue-400 transition-colors"
                    >
                      <Linkedin size={13} className="text-zinc-500 shrink-0" />
                      <span className="truncate">{profile.socialLinks.linkedin}</span>
                    </a>
                  )}
                  {profile?.socialLinks?.website && (
                    <a
                      href={profile.socialLinks.website}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2 hover:text-blue-400 transition-colors"
                    >
                      <Globe size={13} className="text-zinc-500 shrink-0" />
                      <span className="truncate">{profile.socialLinks.website}</span>
                    </a>
                  )}
                </div>
              )}

              {/* Languages & Skills */}
              <div className="border-t border-zinc-800/80 pt-4">
                <SkillsCard languages={stats?.languages} skills={stats?.skills} />
              </div>
            </aside>

            {/* Right Main Panel */}
            <section className="space-y-4 min-w-0">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <SolvedProgressCard
                  solved={stats?.solved}
                  totalProblems={stats?.totalProblems}
                  acceptanceRate={stats?.acceptanceRate}
                  totalSubmissions={stats?.totalSubmissions}
                />
                <OverviewStatsCard stats={stats} />
              </div>

              <SubmissionHeatmap
                heatmap={stats?.heatmap}
                onYearChange={setSelectedYear}
              />

              <RecentActivityTabs
                recentAccepted={stats?.recentAccepted}
                recentSubmissions={stats?.recentSubmissions}
                solvedProblems={stats?.solvedProblems}
              />
            </section>
          </div>
        )}
      </main>

      {/* Edit Profile Modal */}
      {isOwner && (
        <ProfileEditModal
          isOpen={editModalOpen}
          onClose={() => {
            setEditModalOpen(false);
            if (location.pathname === '/settings') {
              navigate('/profile', { replace: true });
            }
          }}
          initialData={profileData}
          onSaved={handleProfileSaved}
        />
      )}
    </div>
  );
}
