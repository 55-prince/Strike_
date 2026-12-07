import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Plus,
  Pencil,
  Trash2,
  Video,
  ArrowLeft,
  ArrowRight,
  Code2,
  ShieldCheck
} from 'lucide-react';
import axiosClient from '../utils/axiosClient';

function Admin() {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const [problemCount, setProblemCount] = useState(null);

  useEffect(() => {
    axiosClient
      .get('/problem/getAllProblem')
      .then((res) => {
        if (Array.isArray(res.data)) setProblemCount(res.data.length);
      })
      .catch(() => {});
  }, []);

  const adminOptions = [
    {
      id: 'create',
      title: 'Create Problem',
      description: 'Add a new coding challenge with test cases and starter templates.',
      icon: Plus,
      iconStyle: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
      hoverBorder: 'hover:border-emerald-500/40',
      actionText: 'text-emerald-400',
      route: '/admin/create'
    },
    {
      id: 'update',
      title: 'Update Problem',
      description: 'Edit existing problem statements, tags, difficulty, or test cases.',
      icon: Pencil,
      iconStyle: 'text-blue-400 border-blue-500/30 bg-blue-500/10',
      hoverBorder: 'hover:border-blue-500/40',
      actionText: 'text-blue-400',
      route: '/admin/update'
    },
    {
      id: 'delete',
      title: 'Delete Problem',
      description: 'Review the problem catalog and permanently remove outdated problems.',
      icon: Trash2,
      iconStyle: 'text-rose-400 border-rose-500/30 bg-rose-500/10',
      hoverBorder: 'hover:border-rose-500/40',
      actionText: 'text-rose-400',
      route: '/admin/delete'
    },
    {
      id: 'video',
      title: 'Editorial Videos',
      description: 'Upload or remove video walkthroughs linked to each problem.',
      icon: Video,
      iconStyle: 'text-amber-400 border-amber-500/30 bg-amber-500/10',
      hoverBorder: 'hover:border-amber-500/40',
      actionText: 'text-amber-400',
      route: '/admin/video'
    }
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      {/* Top Bar matching ProblemPage / ProfilePage */}
      <header className="sticky top-0 z-40 flex items-center justify-between px-4 py-2 border-b border-zinc-800 bg-zinc-900/60 backdrop-blur-md gap-4">
        <div className="flex items-center gap-3">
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
            <NavLink to="/profile" className="hover:text-zinc-100 transition-colors">
              Profile
            </NavLink>
            <span className="text-blue-400 font-semibold">Admin</span>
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

          <NavLink
            to="/profile"
            className="w-8 h-8 rounded-full bg-blue-600 hover:bg-blue-500 flex items-center justify-center text-sm font-semibold text-white transition-colors"
            title={user?.firstName || 'Profile'}
          >
            {user?.firstName?.[0]?.toUpperCase() || 'A'}
          </NavLink>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-zinc-800">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck size={18} className="text-blue-400" />
              <h1 className="text-xl font-semibold text-zinc-50">Admin Workspace</h1>
            </div>
            <p className="text-sm text-zinc-400 mt-1">
              Manage problems, test cases, and editorial videos across Strike.
            </p>
          </div>

          {problemCount !== null && (
            <span className="px-3 py-1 rounded-md border border-zinc-800 bg-zinc-900/60 text-xs font-mono text-zinc-300">
              {problemCount} {problemCount === 1 ? 'problem' : 'problems'} total
            </span>
          )}
        </div>

        {/* Clean 2x2 Action Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {adminOptions.map((option) => {
            const IconComponent = option.icon;
            return (
              <NavLink
                key={option.id}
                to={option.route}
                className={`group rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 flex flex-col justify-between transition-colors hover:bg-zinc-900/70 ${option.hoverBorder}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div
                      className={`w-10 h-10 rounded-lg border flex items-center justify-center ${option.iconStyle}`}
                    >
                      <IconComponent size={18} />
                    </div>
                    <ArrowRight
                      size={16}
                      className="text-zinc-600 group-hover:text-zinc-300 group-hover:translate-x-0.5 transition-all"
                    />
                  </div>

                  <h2 className="text-base font-semibold text-zinc-100">
                    {option.title}
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                    {option.description}
                  </p>
                </div>

                <div className={`mt-5 pt-3 border-t border-zinc-800/70 text-xs font-medium ${option.actionText}`}>
                  Open {option.title.toLowerCase()} →
                </div>
              </NavLink>
            );
          })}
        </div>
      </main>
    </div>
  );
}

export default Admin;
