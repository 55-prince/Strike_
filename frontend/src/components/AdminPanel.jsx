import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { useState, useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import axiosClient from '../utils/axiosClient';
import { NavLink, useNavigate, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import Select from 'react-select';
import {
  FileText,
  Tags,
  ListChecks,
  EyeOff,
  Code2,
  Plus,
  Trash2,
  Loader2,
  CircleAlert,
  Sparkles,
  ArrowLeft
} from 'lucide-react';
import { fetchAllProblems } from '../store/problemSlice';

const LANGUAGES = ['C++', 'Java', 'JavaScript'];

const problemSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  tags: z.array(z.string()).min(1, 'At least one tag is required'),
  visibleTestCases: z.array(
    z.object({
      input: z.string().min(1, 'Input is required'),
      output: z.string().min(1, 'Output is required'),
      explanation: z.string().min(1, 'Explanation is required')
    })
  ).min(1, 'At least one visible test case required'),
  hiddenTestCases: z.array(
    z.object({
      input: z.string().min(1, 'Input is required'),
      output: z.string().min(1, 'Output is required')
    })
  ).min(1, 'At least one hidden test case required'),
  startCode: z.array(
    z.object({
      language: z.enum(['C++', 'Java', 'JavaScript']),
      initialCode: z.string().min(1, 'Initial code is required')
    })
  ).length(3, 'All three languages required'),
  referenceSolution: z.array(
    z.object({
      language: z.enum(['C++', 'Java', 'JavaScript']),
      completeCode: z.string().min(1, 'Complete code is required')
    })
  ).length(3, 'All three languages required')
});

const DIFFICULTY_STYLES = {
  easy: 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10',
  medium: 'text-amber-400 border-amber-500/40 bg-amber-500/10',
  hard: 'text-rose-400 border-rose-500/40 bg-rose-500/10'
};

function SectionCard({ icon, title, subtitle, children }) {
  const IconComp = icon;
  return (
    <div className="rounded-2xl border border-gray-800 bg-[#161b22] overflow-visible">
      <div className="flex items-start gap-3 px-6 py-5 border-b border-gray-800">
        <div className="shrink-0 h-9 w-9 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
          <IconComp className="h-4.5 w-4.5 text-blue-400" size={18} />
        </div>
        <div>
          <h2 className="text-base font-semibold text-gray-100">{title}</h2>
          {subtitle && <p className="text-sm text-gray-400 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      <div className="p-6 space-y-5">{children}</div>
    </div>
  );
}

function FieldError({ error }) {
  if (!error) return null;
  return (
    <p className="flex items-center gap-1 text-xs text-rose-400 mt-1.5">
      <CircleAlert size={13} />
      {error.message}
    </p>
  );
}

const inputClass = (hasError) =>
  `w-full rounded-lg border ${
    hasError
      ? 'border-rose-800 focus:ring-rose-900/40'
      : 'border-gray-700 focus:ring-blue-900/40'
  } bg-[#0d1117] px-3.5 py-2.5 text-sm text-gray-100 placeholder:text-gray-500 outline-none focus:ring-4 focus:border-blue-500 transition-shadow`;

const normalizeCodeEntries = (entries = [], fieldName) =>
  LANGUAGES.map((lang) => {
    const match = (entries || []).find(
      (item) => String(item?.language || '').toLowerCase() === lang.toLowerCase()
    );
    return {
      language: lang,
      [fieldName]: match?.[fieldName] || ''
    };
  });

function AdminPanel() {
  const { problemId } = useParams();
  const isEditMode = Boolean(problemId);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [availableTags, setAvailableTags] = useState([]);
  const [tagsLoading, setTagsLoading] = useState(true);
  const [loadingProblem, setLoadingProblem] = useState(isEditMode);
  const [loadError, setLoadError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { register, control, handleSubmit, watch, reset, formState: { errors } } = useForm({
    resolver: zodResolver(problemSchema),
    defaultValues: {
      title: '',
      description: '',
      difficulty: 'easy',
      tags: [],
      visibleTestCases: [{ input: '', output: '', explanation: '' }],
      hiddenTestCases: [{ input: '', output: '' }],
      startCode: LANGUAGES.map((language) => ({ language, initialCode: '' })),
      referenceSolution: LANGUAGES.map((language) => ({ language, completeCode: '' }))
    }
  });

  useEffect(() => {
    axiosClient.get('/problem/tags')
      .then((res) => setAvailableTags(res.data))
      .catch((err) => console.error('Failed to load tags:', err))
      .finally(() => setTagsLoading(false));
  }, []);

  useEffect(() => {
    if (!problemId) {
      setLoadingProblem(false);
      return;
    }

    let cancelled = false;
    setLoadingProblem(true);
    setLoadError('');

    axiosClient.get(`/problem/admin/${problemId}`)
      .then((res) => {
        if (cancelled) return;
        const p = res.data;
        reset({
          title: p.title || '',
          description: p.description || '',
          difficulty: String(p.difficulty || 'easy').toLowerCase(),
          tags: Array.isArray(p.tags) ? p.tags : [p.tags].filter(Boolean),
          visibleTestCases: (p.visibleTestCases || []).map((tc) => ({
            input: tc.input || '',
            output: tc.output || '',
            explanation: tc.explanation || ''
          })),
          hiddenTestCases: (p.hiddenTestCases || []).map((tc) => ({
            input: tc.input || '',
            output: tc.output || ''
          })),
          startCode: normalizeCodeEntries(p.startCode, 'initialCode'),
          referenceSolution: normalizeCodeEntries(p.referenceSolution, 'completeCode')
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err.response?.data?.message || 'Unable to load problem for editing.');
      })
      .finally(() => {
        if (!cancelled) setLoadingProblem(false);
      });

    return () => {
      cancelled = true;
    };
  }, [problemId, reset]);

  const difficulty = watch('difficulty');

  const { fields: visibleFields, append: appendVisible, remove: removeVisible } = useFieldArray({
    control, name: 'visibleTestCases'
  });
  const { fields: hiddenFields, append: appendHidden, remove: removeHidden } = useFieldArray({
    control, name: 'hiddenTestCases'
  });

  const onSubmit = async (data) => {
    setSubmitting(true);
    setSubmitError('');
    try {
      if (isEditMode) {
        await axiosClient.put(`/problem/update/${problemId}`, data);
        dispatch(fetchAllProblems());
        alert('Problem updated successfully!');
        navigate('/admin/update');
      } else {
        await axiosClient.post('/problem/create', data);
        dispatch(fetchAllProblems());
        alert('Problem created successfully!');
        navigate('/admin');
      }
    } catch (error) {
      const msg = error.response?.data?.message ||
        (typeof error.response?.data === 'string' ? error.response.data : error.message);
      setSubmitError(msg || 'Failed to save problem.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingProblem) {
    return (
      <div className="min-h-screen bg-[#0d1117] flex items-center justify-center">
        <span className="loading loading-spinner loading-lg text-blue-500"></span>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#0d1117] text-gray-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-gray-800 bg-[#161b22] p-6 text-center space-y-4">
          <CircleAlert className="w-10 h-10 text-rose-400 mx-auto" />
          <h2 className="text-lg font-semibold">Failed to load problem</h2>
          <p className="text-sm text-gray-400">{loadError}</p>
          <NavLink
            to="/admin/update"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition"
          >
            <ArrowLeft size={15} /> Back to Problems
          </NavLink>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0d1117] text-gray-100">
      <div className="max-w-6xl mx-auto px-7 py-11">
        <div className="mb-4">
          <NavLink
            to={isEditMode ? '/admin/update' : '/admin'}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-400 hover:text-blue-400 transition-colors"
          >
            <ArrowLeft size={14} /> {isEditMode ? 'Back to problem list' : 'Back to Admin'}
          </NavLink>
        </div>

        <div className="flex items-center gap-2.5 mb-1">
          <Sparkles className="text-blue-400" size={22} />
          <h1 className="text-2xl font-bold text-white">
            {isEditMode ? 'Update problem' : 'Create new problem'}
          </h1>
        </div>
        <p className="text-sm text-gray-400 mb-8">
          {isEditMode
            ? 'Modify the problem statement, test cases, starter templates, or reference solutions.'
            : 'Define the problem statement, test cases, and reference solutions in every language.'}
        </p>

        {submitError && (
          <div className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-400 flex items-center gap-2">
            <CircleAlert size={16} className="shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic Information */}
          <SectionCard icon={FileText} title="Basic information" subtitle="Title, description, and difficulty">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Title</label>
              <input {...register('title')} placeholder="e.g. Two Sum" className={inputClass(errors.title)} />
              <FieldError error={errors.title} />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Description</label>
              <textarea
                {...register('description')}
                rows={5}
                placeholder="Explain what the problem is asking for..."
                className={inputClass(errors.description)}
              />
              <FieldError error={errors.description} />
            </div>

            <div className="flex gap-5 flex-wrap">
              <div className="flex-1 min-w-[220px]">
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Difficulty</label>
                <div className="flex gap-2">
                  {['easy', 'medium', 'hard'].map((level) => (
                    <label
                      key={level}
                      className={`flex-1 text-center capitalize text-sm font-medium rounded-lg border py-2 cursor-pointer transition-colors ${
                        difficulty === level ? DIFFICULTY_STYLES[level] : 'border-gray-700 text-gray-400 hover:border-gray-600'
                      }`}
                    >
                      <input type="radio" value={level} {...register('difficulty')} className="sr-only" />
                      {level}
                    </label>
                  ))}
                </div>
                <FieldError error={errors.difficulty} />
              </div>

              <div className="flex-1 min-w-[220px]">
                <label className="flex items-center gap-1.5 text-sm font-medium text-gray-300 mb-1.5">
                  <Tags size={14} /> Tags
                </label>
                {tagsLoading ? (
                  <div className="flex items-center gap-2 text-sm text-gray-400 py-2.5">
                    <Loader2 className="animate-spin" size={16} /> Loading tags...
                  </div>
                ) : (
                  <Controller
                    name="tags"
                    control={control}
                    render={({ field: { value = [], onChange } }) => (
                      <Select
                        isMulti
                        placeholder="Select tags..."
                        options={availableTags.map((tag) => ({ value: tag, label: tag }))}
                        value={value.map((tag) => ({ value: tag, label: tag }))}
                        styles={{ menuPortal: (base) => ({ ...base, zIndex: 9999 }) }}
                        onChange={(selected) => onChange(selected.map((s) => s.value))}
                        classNamePrefix="rs"
                        unstyled
                        classNames={{
                          control: () => `rounded-lg border ${errors.tags ? 'border-rose-700' : 'border-gray-700'} bg-[#0d1117] px-1 py-0.5 text-sm`,
                          placeholder: () => 'text-gray-500 px-1.5',
                          multiValue: () => 'bg-blue-500/15 border border-blue-500/30 rounded-md pl-2 pr-1 py-0.5 m-0.5 flex items-center gap-1',
                          multiValueLabel: () => 'text-blue-300 text-xs font-medium',
                          multiValueRemove: () => 'text-blue-400 hover:text-rose-400 cursor-pointer ml-1',
                          menu: () => 'mt-1 rounded-lg border border-gray-700 bg-[#161b22] shadow-lg overflow-hidden py-1',
                          option: ({ isFocused }) => `px-3 py-2 text-sm cursor-pointer ${isFocused ? 'bg-blue-600/20' : ''} text-gray-200`,
                          input: () => 'text-sm px-1.5 text-gray-100'
                        }}
                      />
                    )}
                  />
                )}
                <FieldError error={errors.tags} />
              </div>
            </div>
          </SectionCard>

          {/* Test Cases */}
          <SectionCard icon={ListChecks} title="Visible test cases" subtitle="Shown to users on the problem page">
            {visibleFields.map((field, index) => (
              <div key={field.id} className="rounded-xl border border-gray-800 bg-[#0d1117]/80 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-400">Case {index + 1}</span>
                  <button
                    type="button"
                    onClick={() => removeVisible(index)}
                    className="text-gray-500 hover:text-rose-400 transition-colors"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                <textarea {...register(`visibleTestCases.${index}.input`)} placeholder="Input" className={inputClass()} />
                <textarea {...register(`visibleTestCases.${index}.output`)} placeholder="Output" className={inputClass()} />
                <textarea {...register(`visibleTestCases.${index}.explanation`)} placeholder="Explanation" rows={2} className={inputClass()} />
              </div>
            ))}
            <button
              type="button"
              onClick={() => appendVisible({ input: '', output: '', explanation: '' })}
              className="flex items-center gap-1.5 text-sm font-medium text-blue-400 hover:text-blue-300"
            >
              <Plus size={15} /> Add visible case
            </button>
            <FieldError error={errors.visibleTestCases} />
          </SectionCard>

          <SectionCard icon={EyeOff} title="Hidden test cases" subtitle="Used for grading, not shown to users">
            {hiddenFields.map((field, index) => (
              <div key={field.id} className="rounded-xl border border-gray-800 bg-[#0d1117]/80 p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-400">Case {index + 1}</span>
                  <button
                    type="button"
                    onClick={() => removeHidden(index)}
                    className="text-gray-500 hover:text-rose-400 transition-colors"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                <textarea {...register(`hiddenTestCases.${index}.input`)} placeholder="Input" className={inputClass()} />
                <textarea {...register(`hiddenTestCases.${index}.output`)} placeholder="Output" className={inputClass()} />
              </div>
            ))}
            <button
              type="button"
              onClick={() => appendHidden({ input: '', output: '' })}
              className="flex items-center gap-1.5 text-sm font-medium text-blue-400 hover:text-blue-300"
            >
              <Plus size={15} /> Add hidden case
            </button>
            <FieldError error={errors.hiddenTestCases} />
          </SectionCard>

          {/* Code Templates */}
          <SectionCard icon={Code2} title="Code templates" subtitle="Starter code and reference solution per language">
            <div className="space-y-6">
              {LANGUAGES.map((lang, index) => (
                <div key={lang}>
                  <div className="flex items-center gap-2 mb-2.5">
                    <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-[#0d1117] border border-gray-800 text-gray-300">
                      {lang}
                    </span>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1.5">Initial code</label>
                      <textarea
                        {...register(`startCode.${index}.initialCode`)}
                        rows={7}
                        className="w-full rounded-lg border border-gray-700 bg-[#0d1117] text-gray-100 font-mono text-xs p-3.5 outline-none focus:ring-4 focus:ring-blue-900/40 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1.5">Reference solution</label>
                      <textarea
                        {...register(`referenceSolution.${index}.completeCode`)}
                        rows={7}
                        className="w-full rounded-lg border border-gray-700 bg-[#0d1117] text-gray-100 font-mono text-xs p-3.5 outline-none focus:ring-4 focus:ring-blue-900/40 focus:border-blue-500"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold py-3.5 transition-colors"
          >
            {submitting && <Loader2 className="animate-spin" size={16} />}
            {submitting
              ? (isEditMode ? 'Updating problem...' : 'Creating problem...')
              : (isEditMode ? 'Update problem' : 'Create problem')}
          </button>
        </form>
      </div>
    </div>
  );
}

export default AdminPanel;
