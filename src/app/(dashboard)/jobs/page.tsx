'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Briefcase, Plus, Search, MapPin, Users, Clock, RefreshCw, X, Building2, Edit2, CheckCircle2, PauseCircle, Archive, Trash2, Power, Layers, Filter } from 'lucide-react';
import { format, isValid } from 'date-fns';
import { Job, TECHNOLOGY_CATEGORIES } from '@/types';
import { LoadingSpinner } from '@/components/shared/Badges';

function formatDateSafe(dateVal: any, fmt: string = 'MMM d, yyyy'): string {
  if (!dateVal) return 'Recently';
  const d = new Date(dateVal);
  if (!isValid(d)) return 'Recently';
  return format(d, fmt);
}

const DEFAULT_FORM: {
  title: string;
  department: string;
  location: string;
  workMode: string;
  jobType: string;
  technologyCategory: string;
  experienceMin: number | string;
  experienceMax: number | string;
  openings: number | string;
  description: string;
  requirements: string;
  skills: string;
} = {
  title: '',
  department: '',
  location: '',
  workMode: 'HYBRID',
  jobType: 'FULL_TIME',
  technologyCategory: 'Java',
  experienceMin: 0,
  experienceMax: 5,
  openings: 1,
  description: '',
  requirements: '',
  skills: '',
};

export default function JobsPage() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [showModal, setShowModal] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [form, setForm] = useState(DEFAULT_FORM);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['jobs', search, statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams({ limit: '50' });
      if (search) params.set('search', search);
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      const res = await fetch(`/api/jobs?${params}`, { headers: { Authorization: `Bearer ${token}` } });
      const json = await res.json();
      return json?.data ?? null;
    },
    enabled: !!token,
    refetchInterval: 10000,
  });

  // Create Job Mutation
  const createMutation = useMutation({
    mutationFn: async (payload: typeof form) => {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          ...payload,
          skills: typeof payload.skills === 'string'
            ? payload.skills.split(',').map((s: string) => s.trim()).filter(Boolean)
            : payload.skills,
        }),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['candidates'] });
      setShowModal(false);
      resetForm();
    },
  });

  // Edit Job Mutation
  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: string; payload: any }) => {
      const res = await fetch(`/api/jobs/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          ...payload,
          skills: typeof payload.skills === 'string'
            ? payload.skills.split(',').map((s: string) => s.trim()).filter(Boolean)
            : payload.skills,
        }),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['candidates'] });
      setShowModal(false);
      resetForm();
    },
  });

  // Active / Inactive Toggle Mutation
  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, newStatus }: { id: string; newStatus: string }) => {
      const res = await fetch(`/api/jobs/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status: newStatus }),
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['candidates'] });
    },
  });

  const resetForm = () => {
    setEditingJob(null);
    setForm(DEFAULT_FORM);
  };

  const handleOpenCreateModal = () => {
    resetForm();
    setShowModal(true);
  };

  const handleOpenEditModal = (job: Job) => {
    setEditingJob(job);
    setForm({
      title: job.title || '',
      department: job.department || '',
      location: job.location || '',
      workMode: job.workMode || 'HYBRID',
      jobType: job.jobType || 'FULL_TIME',
      technologyCategory: job.technologyCategory || 'Java',
      experienceMin: job.experienceMin ?? 0,
      experienceMax: job.experienceMax ?? 5,
      openings: job.openings ?? 1,
      description: job.description || '',
      requirements: job.requirements || '',
      skills: (job.skills || []).join(', '),
    });
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      openings: form.openings === '' ? 1 : parseInt(String(form.openings), 10) || 1,
      experienceMin: form.experienceMin === '' ? 0 : parseInt(String(form.experienceMin), 10) || 0,
      experienceMax: form.experienceMax === '' ? 5 : parseInt(String(form.experienceMax), 10) || 5,
    };
    if (editingJob) {
      updateMutation.mutate({ id: editingJob._id, payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const jobs: Job[] = data?.jobs || [];
  const activeJobsCount = jobs.filter(j => j.status === 'ACTIVE').length;
  const inactiveJobsCount = jobs.filter(j => j.status !== 'ACTIVE').length;

  return (
    <div className="space-y-6 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-black text-stone-900 tracking-tight font-serif">Jobs & Openings</h1>
          <p className="text-[13.5px] font-bold text-stone-500 mt-1">
            Manage job postings, edit descriptions, toggle active status & candidate AI validation
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => refetch()}
            className="flex items-center justify-center w-10 h-10 rounded-xl bg-white border border-stone-200 hover:bg-stone-50 shadow-sm text-stone-700 transition-all active:scale-95"
            title="Refresh jobs"
          >
            <RefreshCw size={16} />
          </button>
          <button
            onClick={handleOpenCreateModal}
            className="btn btn-primary flex items-center gap-2 rounded-xl text-sm px-5 py-2.5 font-extrabold shadow-sm active:scale-95 transition-all"
          >
            <Plus size={18} /> Post New Job
          </button>
        </div>
      </div>

      {/* Filter Bar & Tabs */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-stone-200 shadow-sm">
        {/* Search */}
        <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-stone-50 border border-stone-200 flex-1 max-w-md">
          <Search size={16} className="text-stone-400 flex-shrink-0" />
          <input
            type="text"
            placeholder="Search job title or department..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="bg-transparent text-[13.5px] text-stone-900 outline-none w-full font-semibold placeholder-stone-400"
          />
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-stone-100 border border-stone-200/80">
          {[
            { key: 'ALL', label: 'All Jobs', count: jobs.length },
            { key: 'ACTIVE', label: 'Active', count: activeJobsCount, color: 'text-emerald-700 bg-emerald-100 border-emerald-300' },
            { key: 'INACTIVE', label: 'Inactive / Paused', count: inactiveJobsCount, color: 'text-amber-700 bg-amber-100 border-amber-300' },
          ].map(tab => {
            const isActive = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setStatusFilter(tab.key as any)}
                className={`px-4 py-2 rounded-lg text-xs font-black transition-all flex items-center gap-2 ${
                  isActive
                    ? 'bg-white text-stone-900 shadow-xs border border-stone-200'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-200/50'
                }`}
              >
                {tab.label}
                <span
                  className={`px-2 py-0.5 rounded-full text-[10.5px] font-black ${
                    isActive ? 'bg-stone-100 text-stone-800' : 'bg-stone-200/70 text-stone-600'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Jobs Grid */}
      {isLoading ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center shadow-sm">
          <LoadingSpinner size={32} />
          <p className="text-stone-600 font-bold text-sm mt-3">Loading job postings...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {jobs.map((job, idx) => {
            const isActive = job.status === 'ACTIVE';

            return (
              <motion.div
                key={job._id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                className="bg-white border border-stone-200 shadow-sm rounded-2xl p-6 hover:shadow-md transition-all flex flex-col justify-between group"
              >
                <div>
                  {/* Card Header: Icon & Active/Inactive Toggle */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 flex-shrink-0">
                      <Briefcase size={20} />
                    </div>

                    {/* Active / Inactive Toggle Switch & Badge */}
                    <div className="flex items-center gap-3">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider flex items-center gap-1.5 ${
                          isActive
                            ? 'bg-emerald-100 border border-emerald-300 text-emerald-950'
                            : 'bg-amber-100 border border-amber-300 text-amber-950'
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${isActive ? 'bg-emerald-600' : 'bg-amber-600'}`}
                        />
                        {job.status}
                      </span>

                      {/* Interactive Toggle Switch */}
                      <button
                        onClick={() =>
                          toggleStatusMutation.mutate({
                            id: job._id,
                            newStatus: isActive ? 'PAUSED' : 'ACTIVE',
                          })
                        }
                        disabled={toggleStatusMutation.isPending}
                        className={`w-12 h-6.5 flex items-center rounded-full p-1 cursor-pointer transition-colors duration-300 ${
                          isActive ? 'bg-emerald-500' : 'bg-stone-300'
                        }`}
                        title={isActive ? 'Click to Pause / Deactivate Job' : 'Click to Activate Job'}
                      >
                        <motion.div
                          className="w-4.5 h-4.5 bg-white rounded-full shadow-md"
                          animate={{ x: isActive ? 22 : 0 }}
                          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Title & Department */}
                  <h3 className="text-[17px] font-extrabold text-stone-900 mb-1 font-serif group-hover:text-indigo-600 transition-colors">
                    {job.title}
                  </h3>
                  <div className="mb-4">
                    <span className="px-2.5 py-0.5 rounded-lg text-xs font-extrabold bg-indigo-50 border border-indigo-200 text-indigo-800 inline-block">
                      {job.technologyCategory || job.department}
                    </span>
                  </div>

                  {/* Details List */}
                  <div className="space-y-2 mb-4 text-xs font-bold text-stone-600">
                    <div className="flex items-center gap-2">
                      <MapPin size={14} className="text-stone-400 flex-shrink-0" />
                      <span>{job.location} · <span className="text-stone-800">{job.workMode}</span></span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock size={14} className="text-stone-400 flex-shrink-0" />
                      <span>{job.experienceMin}–{job.experienceMax} years experience required</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users size={14} className="text-stone-400 flex-shrink-0" />
                      <span className="text-stone-900 font-extrabold">
                        {job.applicantCount || 0} applicants · {job.openings || 1} open position{job.openings > 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>

                  {/* Skills Tags */}
                  <div className="flex flex-wrap gap-1.5 mb-5">
                    {(job.skills || []).slice(0, 4).map(s => (
                      <span
                        key={s}
                        className="px-2.5 py-1 rounded-lg text-[11.5px] font-bold bg-stone-100 border border-stone-200 text-stone-800"
                      >
                        {s}
                      </span>
                    ))}
                    {job.skills?.length > 4 && (
                      <span className="px-2 py-1 rounded-lg text-[11.5px] font-bold text-stone-500 bg-stone-50">
                        +{job.skills.length - 4} more
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Footer: Metrics & Action Buttons */}
                <div className="pt-4 border-t border-stone-100 flex items-center justify-between">
                  <div className="text-xs">
                    <span className="text-stone-400 font-bold block">Posted Date</span>
                    <span className="text-stone-800 font-extrabold">
                      {formatDateSafe(job.createdAt, 'MMM d, yyyy')}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* EDIT JOB POST BUTTON */}
                    <button
                      onClick={() => handleOpenEditModal(job)}
                      className="px-3.5 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 border border-stone-200 text-stone-800 text-xs font-black flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                      title="Edit Job Description & Requirements"
                    >
                      <Edit2 size={13} /> Edit
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}

          {jobs.length === 0 && (
            <div className="col-span-full text-center py-16 bg-white border border-stone-200 rounded-2xl shadow-sm">
              <Briefcase size={40} className="text-stone-400 mx-auto mb-3" />
              <p className="text-stone-800 font-extrabold text-[15px]">No job postings found</p>
              <p className="text-stone-500 font-semibold text-xs mt-1">Post a new job or adjust your search filters.</p>
              <button
                onClick={handleOpenCreateModal}
                className="btn btn-primary mt-4 px-5 py-2.5 text-sm rounded-xl font-bold"
              >
                Post First Job
              </button>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Job Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/40 backdrop-blur-sm"
            onClick={e => { if (e.target === e.currentTarget) setShowModal(false); }}
          >
            <motion.div
              initial={{ scale: 0.96, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.96 }}
              className="bg-white border border-stone-200 shadow-2xl rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
            >
              {/* Modal Header */}
              <div
                className="flex items-center justify-between border-b border-stone-100 flex-shrink-0"
                style={{ padding: '20px 28px' }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
                    <Briefcase size={18} />
                  </div>
                  <div>
                    <h2 className="text-[20px] font-black text-stone-900 tracking-tight font-serif">
                      {editingJob ? 'Edit Job Post' : 'Post New Job'}
                    </h2>
                    <p className="text-xs font-bold text-stone-500">
                      {editingJob ? `Updating details for "${editingJob.title}"` : 'Create a new job posting for AI candidate matching'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowModal(false)}
                  className="p-2 rounded-xl text-stone-400 hover:text-stone-900 hover:bg-stone-100 transition-all"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Form Body */}
              <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
                <div
                  className="flex-1 overflow-y-auto space-y-5"
                  style={{ padding: '24px 28px' }}
                >
                  {/* Grid Fields */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-stone-600 block">Job Title</label>
                      <input
                        type="text"
                        placeholder="e.g. Senior Java Developer"
                        value={form.title}
                        onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                        required
                        className="form-input text-stone-900 font-bold"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-stone-600 block">Department</label>
                      <input
                        type="text"
                        placeholder="e.g. Engineering"
                        value={form.department}
                        onChange={e => setForm(f => ({ ...f, department: e.target.value }))}
                        required
                        className="form-input text-stone-900 font-bold"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-stone-600 block">Location</label>
                      <input
                        type="text"
                        placeholder="e.g. Bangalore / Remote"
                        value={form.location}
                        onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
                        required
                        className="form-input text-stone-900 font-bold"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-stone-600 block">Work Mode</label>
                      <select
                        value={form.workMode}
                        onChange={e => setForm(f => ({ ...f, workMode: e.target.value }))}
                        className="form-input text-stone-900 font-bold"
                      >
                        {['ONSITE', 'REMOTE', 'HYBRID'].map(m => (
                          <option key={m} value={m}>{m}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-stone-600 block">Technology Category</label>
                      <select
                        value={form.technologyCategory}
                        onChange={e => setForm(f => ({ ...f, technologyCategory: e.target.value }))}
                        className="form-input text-stone-900 font-bold"
                        required
                      >
                        {TECHNOLOGY_CATEGORIES.map(t => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-stone-600 block">Openings Count</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={form.openings}
                        onChange={e => setForm(f => ({ ...f, openings: e.target.value.replace(/\D/g, '') }))}
                        required
                        className="form-input text-stone-900 font-bold"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-stone-600 block">Min Experience (Years)</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={form.experienceMin}
                        onChange={e => setForm(f => ({ ...f, experienceMin: e.target.value.replace(/\D/g, '') }))}
                        className="form-input text-stone-900 font-bold"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11px] font-extrabold uppercase tracking-wider text-stone-600 block">Max Experience (Years)</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={form.experienceMax}
                        onChange={e => setForm(f => ({ ...f, experienceMax: e.target.value.replace(/\D/g, '') }))}
                        className="form-input text-stone-900 font-bold"
                      />
                    </div>
                  </div>

                  {/* Skills */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-stone-600 block">
                      Required Skills (comma-separated)
                    </label>
                    <input
                      type="text"
                      placeholder="Java, Spring Boot, Microservices, REST API, SQL"
                      value={form.skills}
                      onChange={e => setForm(f => ({ ...f, skills: e.target.value }))}
                      className="form-input text-stone-900 font-bold"
                    />
                  </div>

                  {/* Description */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-stone-600 block">
                      Job Description (used for AI candidate scoring)
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Describe the job role, responsibilities, architecture, and daily tasks..."
                      value={form.description}
                      onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                      required
                      className="form-input text-stone-900 font-medium"
                    />
                  </div>

                  {/* Requirements */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-extrabold uppercase tracking-wider text-stone-600 block">
                      Job Requirements / Qualifications
                    </label>
                    <textarea
                      rows={3}
                      placeholder="Required certifications, degree, tech experience, and qualifications..."
                      value={form.requirements}
                      onChange={e => setForm(f => ({ ...f, requirements: e.target.value }))}
                      className="form-input text-stone-900 font-medium"
                    />
                  </div>
                </div>

                {/* Footer */}
                <div
                  className="flex gap-3 border-t border-stone-100 bg-stone-50/50 flex-shrink-0"
                  style={{ padding: '20px 28px' }}
                >
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="btn btn-ghost flex-1 font-bold text-stone-700 border border-stone-200 bg-white hover:bg-stone-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createMutation.isPending || updateMutation.isPending}
                    className="btn btn-primary flex-1 font-extrabold shadow-sm active:scale-95 transition-all disabled:opacity-50"
                  >
                    {createMutation.isPending || updateMutation.isPending
                      ? 'Saving to Database...'
                      : editingJob
                      ? 'Save Changes'
                      : 'Create Job Post'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
