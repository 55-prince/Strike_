import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { ArrowLeft, Pencil, Search } from 'lucide-react';
import axiosClient from '../utils/axiosClient';

const getDifficultyBadgeClass = (difficulty = '') => {
  switch (String(difficulty).toLowerCase()) {
    case 'easy':
      return 'text-emerald-400 border-emerald-400/30 bg-emerald-400/10';
    case 'medium':
      return 'text-amber-400 border-amber-400/30 bg-amber-400/10';
    case 'hard':
      return 'text-rose-400 border-rose-400/30 bg-rose-400/10';
    default:
      return 'text-zinc-400 border-zinc-700 bg-zinc-800';
  }
};

const AdminUpdate = () => {
  const [problems, setProblems] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchProblems();
  }, []);

  const fetchProblems = async () => {
    try {
      setLoading(true);
      setError(null);
      const { data } = await axiosClient.get('/problem/getAllProblem');
      setProblems(Array.isArray(data) ? data : []);
    } catch (err) {
      setError('Failed to fetch problems');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredProblems = problems.filter((p) =>
    String(p.title || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0d1117] flex justify-center items-center">
        <span className="loading loading-spinner loading-lg text-blue-500"></span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0d1117] text-gray-200 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6 pb-4 border-b border-gray-800">
          <div className="flex items-center gap-4">
            <NavLink
              to="/admin"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-700 bg-[#161b22] hover:bg-gray-800 text-xs text-gray-300 transition"
            >
              <ArrowLeft size={14} /> Admin
            </NavLink>
            <h1 className="text-2xl font-bold text-white">Update Problems</h1>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search problem..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-gray-700 bg-[#161b22] text-xs text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-gray-800 bg-[#161b22]">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-[#0d1117] text-xs uppercase tracking-wide text-gray-400 border-b border-gray-800">
              <tr>
                <th className="px-4 py-3 font-medium w-14">#</th>
                <th className="px-4 py-3 font-medium">Title</th>
                <th className="px-4 py-3 font-medium w-28">Difficulty</th>
                <th className="px-4 py-3 font-medium">Tags</th>
                <th className="px-4 py-3 font-medium w-28 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {filteredProblems.map((problem, index) => {
                const tags = Array.isArray(problem.tags)
                  ? problem.tags.filter(Boolean)
                  : [problem.tags].filter(Boolean);
                const diff = String(problem.difficulty || '');
                return (
                  <tr key={problem._id} className="hover:bg-gray-800/40 transition-colors">
                    <td className="px-4 py-3 text-gray-500 font-mono text-xs">{index + 1}</td>
                    <td className="px-4 py-3 font-medium text-gray-100">{problem.title}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium border capitalize ${getDifficultyBadgeClass(diff)}`}
                      >
                        {diff}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {tags.map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center px-2 py-0.5 rounded-md text-xs border border-gray-700 bg-[#0d1117] text-gray-300 whitespace-nowrap"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <NavLink
                        to={`/admin/update/${problem._id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600/15 hover:bg-blue-600/25 border border-blue-500/30 text-blue-400 text-xs font-medium transition"
                      >
                        <Pencil size={13} /> Edit
                      </NavLink>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminUpdate;
