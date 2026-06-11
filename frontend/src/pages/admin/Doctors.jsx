import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Stethoscope, Plus, Search, Edit3, Trash2, Eye, X,
  Star, DollarSign, ChevronLeft, ChevronRight, UserX
} from 'lucide-react';
import api from '../../lib/axios';
import toast from 'react-hot-toast';

import Portal from '../../components/ui/Portal';

const AVAILABILITY_OPTS = ['AVAILABLE', 'BUSY', 'OFFLINE'];

const availBadge = (s) => {
  const map = {
    AVAILABLE: 'badge-success',
    BUSY:      'badge-warning',
    OFFLINE:   'badge-neutral',
  };
  return <span className={map[s] || 'badge-neutral'}>{s?.toLowerCase()}</span>;
};

export default function AdminDoctors() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showAdd, setShowAdd] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState(null);
  const [viewDoctor, setViewDoctor] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const [addForm, setAddForm] = useState({
    email: '', password: '', full_name: '', specialization: '', qualification: '',
    experience_years: '', consultation_fee: '', department_id: '', bio: '',
  });
  const [editForm, setEditForm] = useState({});

  const { data, isLoading } = useQuery({
    queryKey: ['admin-doctors', search, page],
    queryFn: () => {
      const params = new URLSearchParams({ page, page_size: 12 });
      if (search) params.set('specialization', search);
      return api.get(`/api/v1/doctors/?${params}`).then(r => r.data);
    },
  });

  const { data: deptData } = useQuery({
    queryKey: ['depts-select'],
    queryFn: () => api.get('/api/v1/departments/').then(r => r.data),
    enabled: showAdd || !!editingDoctor,
  });

  const addMutation = useMutation({
    mutationFn: (d) => {
      const params = new URLSearchParams();
      Object.entries(d).forEach(([k, v]) => v !== '' && v !== null && params.set(k, v));
      return api.post(`/api/v1/admin/doctors/?${params}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-doctors'] });
      toast.success('Doctor added successfully!');
      setShowAdd(false);
      setAddForm({ email: '', password: '', full_name: '', specialization: '', qualification: '', experience_years: '', consultation_fee: '', department_id: '', bio: '' });
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to add doctor'),
  });

  const editMutation = useMutation({
    mutationFn: ({ id, ...d }) => {
      const params = new URLSearchParams();
      Object.entries(d).forEach(([k, v]) => v !== '' && v !== null && v !== undefined && params.set(k, v));
      return api.put(`/api/v1/admin/doctors/${id}?${params}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-doctors'] });
      toast.success('Doctor updated!');
      setEditingDoctor(null);
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to update doctor'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/api/v1/admin/doctors/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-doctors'] });
      toast.success('Doctor deactivated.');
      setDeleteConfirm(null);
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to deactivate'),
  });

  const doctors = data?.items || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / 12);
  const departments = Array.isArray(deptData) ? deptData : (deptData?.items || []);

  const openEdit = (d) => {
    setEditForm({
      full_name: d.full_name || '',
      specialization: d.specialization || '',
      qualification: d.qualification || '',
      experience_years: d.experience_years ?? '',
      consultation_fee: d.consultation_fee ?? '',
      department_id: d.department_id ?? '',
      bio: d.bio || '',
      availability_status: d.availability_status || 'AVAILABLE',
    });
    setEditingDoctor(d);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Doctors</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">{total} doctors on the medical team.</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary btn-md flex items-center gap-2">
          <Plus size={18} /> Add Doctor
        </button>
      </div>

      {/* Search */}
      <div className="glass-card p-5">
        <div className="relative max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by specialization..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="input pl-9"
          />
        </div>
      </div>

      {/* Doctor Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="glass-card h-48 shimmer rounded-2xl" />
          ))}
        </div>
      ) : doctors.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <Stethoscope size={40} className="mx-auto mb-3 text-gray-300" />
          <p className="text-gray-500">No doctors found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {doctors.map(doc => (
            <div key={doc.id} className="glass-card-hover p-5 flex flex-col gap-3">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-base font-bold text-white flex-shrink-0"
                  style={{ background: 'linear-gradient(135deg, #2A7FBE, #00C9C8)' }}>
                  {doc.full_name?.[0]?.toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-gray-900 dark:text-white truncate">Dr. {doc.full_name}</h3>
                  <p className="text-xs text-gray-500 truncate">{doc.specialization || 'General Practice'}</p>
                  <div className="mt-1">{availBadge(doc.availability_status)}</div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-gray-50 dark:bg-white/5 rounded-xl p-2">
                  <p className="text-gray-400 mb-0.5">Fee</p>
                  <p className="font-semibold text-gray-900 dark:text-white">${Number(doc.consultation_fee || 0).toFixed(0)}</p>
                </div>
                <div className="bg-gray-50 dark:bg-white/5 rounded-xl p-2">
                  <p className="text-gray-400 mb-0.5">Rating</p>
                  <p className="font-semibold text-gray-900 dark:text-white flex items-center gap-1">
                    <Star size={11} className="text-yellow-400 fill-yellow-400" />
                    {Number(doc.rating || 0).toFixed(1)}
                  </p>
                </div>
              </div>
              <div className="flex gap-2 pt-1">
                <button onClick={() => setViewDoctor(doc)}
                  className="flex-1 btn-ghost btn-sm flex items-center justify-center gap-1.5">
                  <Eye size={14} /> View
                </button>
                <button onClick={() => openEdit(doc)}
                  className="flex-1 btn-secondary btn-sm flex items-center justify-center gap-1.5">
                  <Edit3 size={14} /> Edit
                </button>
                <button onClick={() => setDeleteConfirm(doc)}
                  className="p-2 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors">
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">Page {page} of {totalPages}</p>
          <div className="flex gap-2">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="btn-ghost btn-sm disabled:opacity-40">
              <ChevronLeft size={16} />
            </button>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
              className="btn-ghost btn-sm disabled:opacity-40">
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Add Doctor Modal */}
      {showAdd && (
        <Portal>
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal-panel max-w-2xl w-full" onClick={e => e.stopPropagation()}>
            <button onClick={() => setShowAdd(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-white/5">
              <X size={18} />
            </button>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-5">Add New Doctor</h2>
            <form onSubmit={e => { e.preventDefault(); addMutation.mutate(addForm); }} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Full Name *</label>
                  <input value={addForm.full_name} onChange={e => setAddForm(f => ({ ...f, full_name: e.target.value }))}
                    required className="input" placeholder="Dr. Jane Smith" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email *</label>
                  <input type="email" value={addForm.email} onChange={e => setAddForm(f => ({ ...f, email: e.target.value }))}
                    required className="input" placeholder="doctor@hospital.com" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Password *</label>
                  <input type="password" value={addForm.password} onChange={e => setAddForm(f => ({ ...f, password: e.target.value }))}
                    required className="input" placeholder="Temporary password" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Specialization</label>
                  <input value={addForm.specialization} onChange={e => setAddForm(f => ({ ...f, specialization: e.target.value }))}
                    className="input" placeholder="Cardiology" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Qualification</label>
                  <input value={addForm.qualification} onChange={e => setAddForm(f => ({ ...f, qualification: e.target.value }))}
                    className="input" placeholder="MD, MBBS" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Experience (Years)</label>
                  <input type="number" value={addForm.experience_years} min="0"
                    onChange={e => setAddForm(f => ({ ...f, experience_years: e.target.value }))} className="input" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Consultation Fee ($)</label>
                  <input type="number" step="0.01" value={addForm.consultation_fee}
                    onChange={e => setAddForm(f => ({ ...f, consultation_fee: e.target.value }))} className="input" placeholder="150.00" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Department</label>
                  <select value={addForm.department_id} onChange={e => setAddForm(f => ({ ...f, department_id: e.target.value }))} className="input">
                    <option value="">— None —</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Bio</label>
                  <textarea rows={2} value={addForm.bio} onChange={e => setAddForm(f => ({ ...f, bio: e.target.value }))}
                    className="input resize-none" placeholder="Brief professional bio..." />
                </div>
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setShowAdd(false)} className="btn-ghost btn-md">Cancel</button>
                <button type="submit" disabled={addMutation.isPending} className="btn-primary btn-md">
                  {addMutation.isPending ? 'Adding...' : 'Add Doctor'}
                </button>
              </div>
            </form>
          </div>
        </div>
        </Portal>
      )}

      {/* Edit Doctor Modal */}
      {editingDoctor && (
        <Portal>
        <div className="modal-overlay" onClick={() => setEditingDoctor(null)}>
          <div className="modal-panel max-w-2xl w-full" onClick={e => e.stopPropagation()}>
            <button onClick={() => setEditingDoctor(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-white/5">
              <X size={18} />
            </button>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-1">Edit Doctor</h2>
            <p className="text-sm text-gray-500 mb-5">Dr. {editingDoctor.full_name}</p>
            <form onSubmit={e => { e.preventDefault(); editMutation.mutate({ id: editingDoctor.id, ...editForm }); }} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Full Name</label>
                  <input value={editForm.full_name} onChange={e => setEditForm(f => ({ ...f, full_name: e.target.value }))} className="input" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Specialization</label>
                  <input value={editForm.specialization} onChange={e => setEditForm(f => ({ ...f, specialization: e.target.value }))} className="input" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Qualification</label>
                  <input value={editForm.qualification} onChange={e => setEditForm(f => ({ ...f, qualification: e.target.value }))} className="input" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Experience (Years)</label>
                  <input type="number" value={editForm.experience_years} min="0"
                    onChange={e => setEditForm(f => ({ ...f, experience_years: e.target.value }))} className="input" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Consultation Fee ($)</label>
                  <input type="number" step="0.01" value={editForm.consultation_fee}
                    onChange={e => setEditForm(f => ({ ...f, consultation_fee: e.target.value }))} className="input" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Department</label>
                  <select value={editForm.department_id} onChange={e => setEditForm(f => ({ ...f, department_id: e.target.value }))} className="input">
                    <option value="">— None —</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Availability</label>
                  <select value={editForm.availability_status} onChange={e => setEditForm(f => ({ ...f, availability_status: e.target.value }))} className="input">
                    {AVAILABILITY_OPTS.map(o => <option key={o} value={o}>{o.charAt(0) + o.slice(1).toLowerCase()}</option>)}
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Bio</label>
                  <textarea rows={2} value={editForm.bio} onChange={e => setEditForm(f => ({ ...f, bio: e.target.value }))}
                    className="input resize-none" />
                </div>
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setEditingDoctor(null)} className="btn-ghost btn-md">Cancel</button>
                <button type="submit" disabled={editMutation.isPending} className="btn-teal btn-md">
                  {editMutation.isPending ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
        </Portal>
      )}

      {/* View Doctor Modal */}
      {viewDoctor && (
        <Portal>
        <div className="modal-overlay" onClick={() => setViewDoctor(null)}>
          <div className="modal-panel max-w-md w-full" onClick={e => e.stopPropagation()}>
            <button onClick={() => setViewDoctor(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-white/5">
              <X size={18} />
            </button>
            <div className="text-center mb-5">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-bold text-white mx-auto mb-3"
                style={{ background: 'linear-gradient(135deg, #2A7FBE, #00C9C8)' }}>
                {viewDoctor.full_name?.[0]?.toUpperCase()}
              </div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Dr. {viewDoctor.full_name}</h2>
              <p className="text-sm text-gray-500">{viewDoctor.specialization || 'General Practice'}</p>
              <div className="mt-2">{availBadge(viewDoctor.availability_status)}</div>
            </div>
            <div className="space-y-2.5">
              {[
                { label: 'Qualification', value: viewDoctor.qualification },
                { label: 'Experience', value: viewDoctor.experience_years ? `${viewDoctor.experience_years} years` : null },
                { label: 'Consultation Fee', value: viewDoctor.consultation_fee ? `$${Number(viewDoctor.consultation_fee).toFixed(2)}` : null },
                { label: 'Rating', value: viewDoctor.rating ? `${Number(viewDoctor.rating).toFixed(1)} ★ (${viewDoctor.total_reviews} reviews)` : null },
              ].map(({ label, value }) => value ? (
                <div key={label} className="flex justify-between text-sm">
                  <span className="text-gray-500">{label}</span>
                  <span className="font-medium text-gray-900 dark:text-white">{value}</span>
                </div>
              ) : null)}
              {viewDoctor.bio && (
                <div className="bg-gray-50 dark:bg-white/5 rounded-xl p-3 text-sm text-gray-600 dark:text-gray-400 mt-3">
                  {viewDoctor.bio}
                </div>
              )}
            </div>
            <div className="flex gap-3 mt-5 pt-4 border-t border-gray-100 dark:border-white/5">
              <button onClick={() => { setViewDoctor(null); openEdit(viewDoctor); }}
                className="flex-1 btn-secondary btn-sm flex items-center justify-center gap-2">
                <Edit3 size={14} /> Edit
              </button>
              <button onClick={() => { setViewDoctor(null); setDeleteConfirm(viewDoctor); }}
                className="flex-1 btn-danger btn-sm flex items-center justify-center gap-2">
                <Trash2 size={14} /> Deactivate
              </button>
            </div>
          </div>
        </div>
        </Portal>
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <Portal>
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal-panel max-w-sm w-full" onClick={e => e.stopPropagation()}>
            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-red-50 dark:bg-red-500/10 flex items-center justify-center mx-auto mb-4">
                <UserX size={24} className="text-red-600" />
              </div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Deactivate Doctor?</h2>
              <p className="text-sm text-gray-500 mt-2 mb-6">
                This will deactivate <strong>Dr. {deleteConfirm.full_name}'s</strong> account.
              </p>
              <div className="flex gap-3">
                <button onClick={() => setDeleteConfirm(null)} className="flex-1 btn-ghost btn-md">Cancel</button>
                <button onClick={() => deleteMutation.mutate(deleteConfirm.id)}
                  disabled={deleteMutation.isPending} className="flex-1 btn-danger btn-md">
                  {deleteMutation.isPending ? 'Deactivating...' : 'Deactivate'}
                </button>
              </div>
            </div>
          </div>
        </div>
        </Portal>
      )}
    </div>
  );
}
