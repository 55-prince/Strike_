import { useEffect, useState } from 'react';
import { AlertCircle, Code2, Loader2, X } from 'lucide-react';
import axiosClient from '../utils/axiosClient';

const STATUS_STYLES = {
  accepted: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  wrong: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  error: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  pending: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
};

const STATUS_LABELS = {
  accepted: 'Accepted',
  wrong: 'Wrong Answer',
  error: 'Runtime / Compile Error',
  pending: 'Pending',
};

const formatLanguage = (language = '') => {
  const value = language.toLowerCase();
  if (value === 'c++' || value === 'cpp') return 'C++';
  if (value === 'javascript' || value === 'js') return 'JavaScript';
  if (value === 'java') return 'Java';
  return language || 'Unknown';
};

const formatRuntime = (runtime) => {
  const value = Number(runtime);
  return Number.isFinite(value) ? `${value.toFixed(3)} s` : '—';
};

const formatMemory = (memory) => {
  const value = Number(memory);
  if (!Number.isFinite(value) || value <= 0) return '—';
  return value < 1024 ? `${value.toFixed(0)} KB` : `${(value / 1024).toFixed(2)} MB`;
};

const formatDate = (dateString) => {
  if (!dateString) return '—';
  const date = new Date(dateString);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleString();
};

const SubmissionHistory = ({ problemId }) => {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedSubmission, setSelectedSubmission] = useState(null);

  useEffect(() => {
    let isCurrent = true;

    const fetchSubmissions = async () => {
      if (!problemId) {
        setSubmissions([]);
        setError('Problem ID is missing.');
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');

      try {
        const response = await axiosClient.get(`/problem/submittedProblem/${problemId}`);
        const payload = response?.data;

        // The endpoint returns an array. This also tolerates a wrapped array
        // response and older API responses that returned a text message.
        const records = Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.submissions)
            ? payload.submissions
            : [];

        if (isCurrent) setSubmissions(records);
      } catch (requestError) {
        console.error('Failed to fetch submission history:', requestError);
        if (isCurrent) {
          setSubmissions([]);
          const serverMessage = requestError.response?.data?.message || requestError.response?.data;
          setError(typeof serverMessage === 'string'
            ? serverMessage
            : 'Could not load submission history. Please try again.');
        }
      } finally {
        if (isCurrent) setLoading(false);
      }
    };

    fetchSubmissions();
    return () => { isCurrent = false; };
  }, [problemId]);

  if (loading) {
    return (
      <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-zinc-400">
        <Loader2 className="h-7 w-7 animate-spin text-blue-400" />
        <p className="text-sm">Loading your submissions...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto my-5 flex max-w-2xl items-start gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-rose-200">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
        <div>
          <p className="font-medium">Unable to load submissions</p>
          <p className="mt-1 break-words text-sm text-rose-200/80">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <section className="w-full space-y-4 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">Submission History</h2>
          <p className="mt-1 text-sm text-zinc-500">Review your previous attempts for this problem.</p>
        </div>
        <span className="rounded-full border border-zinc-700 bg-zinc-900 px-3 py-1 text-xs font-medium text-zinc-300">
          {submissions.length} {submissions.length === 1 ? 'submission' : 'submissions'}
        </span>
      </div>

      {submissions.length === 0 ? (
        <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-700 bg-zinc-900/40 px-5 py-10 text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-500/20 bg-blue-500/10 text-blue-300">
            <Code2 className="h-6 w-6" />
          </div>
          <h3 className="font-semibold text-zinc-200">No submissions yet</h3>
          <p className="mt-2 max-w-sm text-sm leading-6 text-zinc-500">
            Your attempts will appear here after you submit your code for evaluation.
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-zinc-800">
            <table className="w-full min-w-[760px] border-collapse text-left text-sm">
              <thead className="bg-zinc-900/90 text-xs uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="px-4 py-3 font-medium">#</th>
                  <th className="px-4 py-3 font-medium">Language</th>
                  <th className="px-4 py-3 font-medium">Verdict</th>
                  <th className="px-4 py-3 font-medium">Runtime</th>
                  <th className="px-4 py-3 font-medium">Memory</th>
                  <th className="px-4 py-3 font-medium">Test cases</th>
                  <th className="px-4 py-3 font-medium">Submitted</th>
                  <th className="px-4 py-3 font-medium">Code</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80">
                {submissions.map((submission, index) => {
                  const status = String(submission?.status || 'pending').toLowerCase();
                  const passed = Number(submission?.testCasesPassed ?? 0);
                  const total = Number(submission?.testCasesTotal ?? 0);
                  return (
                    <tr key={submission?._id || `${submission?.createdAt || 'attempt'}-${index}`} className="bg-zinc-950/40 transition-colors hover:bg-zinc-900/70">
                      <td className="px-4 py-3 text-zinc-500">{index + 1}</td>
                      <td className="px-4 py-3 font-mono text-zinc-300">{formatLanguage(submission?.language)}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium ${STATUS_STYLES[status] || STATUS_STYLES.pending}`}>
                          {STATUS_LABELS[status] || status}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-zinc-400">{formatRuntime(submission?.runtime)}</td>
                      <td className="px-4 py-3 font-mono text-zinc-400">{formatMemory(submission?.memory)}</td>
                      <td className="px-4 py-3 font-mono text-zinc-400">{passed}/{total}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-zinc-500">{formatDate(submission?.createdAt)}</td>
                      <td className="px-4 py-3">
                        <button type="button" onClick={() => setSelectedSubmission(submission)} className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-3 py-1.5 text-xs font-medium text-blue-300 transition-colors hover:border-blue-400/60 hover:bg-blue-500/20">
                          View code
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-right text-xs text-zinc-600">Showing {submissions.length} {submissions.length === 1 ? 'attempt' : 'attempts'}</p>
        </>
      )}

      {selectedSubmission && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelectedSubmission(null);
        }}>
          <div role="dialog" aria-modal="true" aria-labelledby="submission-modal-title" className="max-h-[90vh] w-full max-w-5xl overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-950 shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
              <div>
                <h3 id="submission-modal-title" className="font-semibold text-zinc-100">Submission details</h3>
                <p className="mt-1 text-xs text-zinc-500">{formatLanguage(selectedSubmission.language)} · {formatDate(selectedSubmission.createdAt)}</p>
              </div>
              <button type="button" onClick={() => setSelectedSubmission(null)} aria-label="Close submission details" className="rounded-lg p-2 text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-[calc(90vh-76px)] space-y-4 overflow-y-auto p-5">
              <div className="flex flex-wrap gap-2 text-xs">
                <span className={`rounded-full border px-3 py-1 ${STATUS_STYLES[String(selectedSubmission.status || 'pending').toLowerCase()] || STATUS_STYLES.pending}`}>
                  {STATUS_LABELS[String(selectedSubmission.status || 'pending').toLowerCase()] || selectedSubmission.status || 'Pending'}
                </span>
                <span className="rounded-full border border-zinc-700 px-3 py-1 text-zinc-300">Runtime: {formatRuntime(selectedSubmission.runtime)}</span>
                <span className="rounded-full border border-zinc-700 px-3 py-1 text-zinc-300">Memory: {formatMemory(selectedSubmission.memory)}</span>
                <span className="rounded-full border border-zinc-700 px-3 py-1 text-zinc-300">Passed: {selectedSubmission.testCasesPassed ?? 0}/{selectedSubmission.testCasesTotal ?? 0}</span>
              </div>
              {selectedSubmission.errorMessage && (
                <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-rose-200">{selectedSubmission.errorMessage}</div>
              )}
              <div className="overflow-hidden rounded-xl border border-zinc-800">
                <div className="flex items-center gap-2 border-b border-zinc-800 bg-zinc-900 px-4 py-2 text-xs text-zinc-400">
                  <Code2 className="h-4 w-4" /> Submitted source code
                </div>
                <pre className="max-h-[55vh] overflow-auto bg-[#09090b] p-4 text-sm leading-6 text-zinc-200"><code>{selectedSubmission.code || '// No source code was saved for this submission.'}</code></pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default SubmissionHistory;
