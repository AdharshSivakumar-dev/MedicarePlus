import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Users, Plus, Search, Edit3, Trash2, Eye, X, Phone, MapPin,
  UserCheck, UserX, ChevronLeft, ChevronRight
} from 'lucide-react';
import api from '../../lib/axios';
import toast from 'react-hot-toast';

import Portal from '../../components/ui/Portal';

const GENDERS = ['MALE', 'FEMALE', 'OTHER'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export default function AdminPatients() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showAdd, setShowAdd] = useState(false);
  const [editingPatient, setEditingPatient] = useState(null);
  const [viewPatient, setViewPatient] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const [addForm, setAddForm] = useState({
    email: '', password: '', full_name: '', gender: '', blood_group: '',
    phone: '', address: '', date_of_birth: '',
  });

  const [editForm, setEditForm] = useState({});

  const { data, isLoading } = useQuery({
    queryKey: ['admin-patients', search, page],
    queryFn: () => {
      const params = new URLSearchParams({ page, page_size: 12 });
      if (search) params.set('search', search);
      return api.get(`/api/v1/patients/?${params}`).then(r => r.data);
    },
  });

  const addMutation = useMutation({
    mutationFn: (d) => {
      const params = new URLSearchParams();
      Object.entries(d).forEach(([k, v]) => v && params.set(k, v));
      return api.post(`/api/v1/admin/patients/?${params}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-patients'] });
      toast.success('Patient added successfully!');
      setShowAdd(false);
      setAddForm({ email: '', password: '', full_name: '', gender: '', blood_group: '', phone: '', address: '', date_of_birth: '' });
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to add patient'),
  });

  const editMutation = useMutation({
    mutationFn: ({ id, ...d }) => {
      const params = new URLSearchParams();
      Object.entries(d).forEach(([k, v]) => v && params.set(k, v));
      return api.put(`/api/v1/admin/patients/${id}?${params}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-patients'] });
      toast.success('Patient updated successfully!');
      setEditingPatient(null);
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to update patient'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/api/v1/admin/patients/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-patients'] });
      toast.success('Patient deactivated.');
      setDeleteConfirm(null);
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to deactivate'),
  });

  const patients = data?.items || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / 12);

  const openEdit = (p) => {
    setEditForm({
      full_name: p.full_name || '',
      gender: p.gender || '',
      blood_group: p.blood_group || '',
      phone: p.phone || '',
      address: p.address || '',
      date_of_birth: p.date_of_birth || '',
    });
    setEditingPatient(p);
  };

  const genderBadge = (g) => {
    const map = { MALE: 'badge-brand', FEMALE: 'badge-teal', OTHER: 'badge-neutral' };
    return <span className={map[g] || 'badge-neutral'}>{g?.toLowerCase()}</span>;
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Patients</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">{total} registered patients in the system.</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary btn-md flex items-center gap-2">
          <Plus size={18} /> Add Patient
        </button>
      </div>

      {/* Search */}
      <div className="glass-card p-5">
        <div className="relative max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="input pl-9"
          />
        </div>
      </div>

      {/* Table */}
      <div className="glass-card p-0 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-gray-400">Loading patients...</div>
        ) : patients.length === 0 ? (
          <div className="p-12 text-center">
            <Users size={40} className="mx-auto mb-3 text-gray-300" />
            <p className="text-gray-500">No patients found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table w-full">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Gender</th>
                  <th>Blood Group</th>
                  <th>Phone</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {patients.map(p => (
                  <tr key={p.id}>
                    <td className="font-mono text-xs text-gray-400">#{String(p.id).padStart(4, '0')}</td>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                          style={{ background: 'linear-gradient(135deg, #2A7FBE, #00C9C8)' }}>
                          {p.full_name?.[0]?.toUpperCase() || '?'}
                        </div>
                        <span className="font-medium text-gray-900 dark:text-white">{p.full_name}</span>
                      </div>
                    </td>
                    <td>{p.gender ? genderBadge(p.gender) : <span className="text-gray-400 text-xs">—</span>}</td>
                    <td>
                      {p.blood_group ? (
                        <span className="badge-danger text-xs">{p.blood_group}</span>
                      ) : <span className="text-gray-400 text-xs">—</span>}
                    </td>
                    <td className="text-gray-500 text-sm">{p.phone || '—'}</td>
                    <td>
                      <div className="flex items-center justify-end gap-1.5">
                        <button onClick={() => setViewPatient(p)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-500/10 transition-colors" title="View">
                          <Eye size={15} />
                        </button>
                        <button onClick={() => openEdit(p)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-500/10 transition-colors" title="Edit">
                          <Edit3 size={15} />
                        </button>
                        <button onClick={() => setDeleteConfirm(p)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors" title="Deactivate">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-5 py-4 border-t border-gray-100 dark:border-white/5 flex items-center justify-between">
            <p className="text-sm text-gray-500">Page {page} of {totalPages} · {total} total</p>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                className="btn-ghost btn-sm disabled:opacity-40 flex items-center gap-1">
                <ChevronLeft size={16} /> Prev
              </button>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                className="btn-ghost btn-sm disabled:opacity-40 flex items-center gap-1">
                Next <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Patient Modal */}
      {showAdd && (
        <Portal>
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal-panel max-w-lg w-full" onClick={e => e.stopPropagation()}>
            <button onClick={() => setShowAdd(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-white/5">
              <X size={18} />
            </button>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-5">Add New Patient</h2>
            <form onSubmit={e => { e.preventDefault(); addMutation.mutate(addForm); }} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Full Name *</label>
                  <input value={addForm.full_name} onChange={e => setAddForm(f => ({ ...f, full_name: e.target.value }))}
                    required className="input" placeholder="John Doe" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email *</label>
                  <input type="email" value={addForm.email} onChange={e => setAddForm(f => ({ ...f, email: e.target.value }))}
                    required className="input" placeholder="john@example.com" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Password *</label>
                  <input type="password" value={addForm.password} onChange={e => setAddForm(f => ({ ...f, password: e.target.value }))}
                    required className="input" placeholder="Temporary password" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Gender</label>
                  <select value={addForm.gender} onChange={e => setAddForm(f => ({ ...f, gender: e.target.value }))} className="input">
                    <option value="">Select</option>
                    {GENDERS.map(g => <option key={g} value={g}>{g.charAt(0) + g.slice(1).toLowerCase()}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Blood Group</label>
                  <select value={addForm.blood_group} onChange={e => setAddForm(f => ({ ...f, blood_group: e.target.value }))} className="input">
                    <option value="">Select</option>
                    {BLOOD_GROUPS.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone</label>
                  <input value={addForm.phone} onChange={e => setAddForm(f => ({ ...f, phone: e.target.value }))} className="input" placeholder="+1234567890" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date of Birth</label>
                  <input type="date" value={addForm.date_of_birth} onChange={e => setAddForm(f => ({ ...f, date_of_birth: e.target.value }))} className="input" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Address</label>
                  <input value={addForm.address} onChange={e => setAddForm(f => ({ ...f, address: e.target.value }))} className="input" placeholder="123 Main St, City" />
                </div>
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setShowAdd(false)} className="btn-ghost btn-md">Cancel</button>
                <button type="submit" disabled={addMutation.isPending} className="btn-primary btn-md">
                  {addMutation.isPending ? 'Adding...' : 'Add Patient'}
                </button>
              </div>
            </form>
          </div>
        </div>
        </Portal>
      )}

      {/* Edit Patient Modal */}
      {editingPatient && (
        <Portal>
        <div className="modal-overlay" onClick={() => setEditingPatient(null)}>
          <div className="modal-panel max-w-lg w-full" onClick={e => e.stopPropagation()}>
            <button onClick={() => setEditingPatient(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-white/5">
              <X size={18} />
            </button>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-1">Edit Patient</h2>
            <p className="text-sm text-gray-500 mb-5">#{String(editingPatient.id).padStart(4, '0')} · {editingPatient.full_name}</p>
            <form onSubmit={e => { e.preventDefault(); editMutation.mutate({ id: editingPatient.id, ...editForm }); }} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Full Name</label>
                  <input value={editForm.full_name} onChange={e => setEditForm(f => ({ ...f, full_name: e.target.value }))} className="input" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Gender</label>
                  <select value={editForm.gender} onChange={e => setEditForm(f => ({ ...f, gender: e.target.value }))} className="input">
                    <option value="">Select</option>
                    {GENDERS.map(g => <option key={g} value={g}>{g.charAt(0) + g.slice(1).toLowerCase()}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Blood Group</label>
                  <select value={editForm.blood_group} onChange={e => setEditForm(f => ({ ...f, blood_group: e.target.value }))} className="input">
                    <option value="">Select</option>
                    {BLOOD_GROUPS.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone</label>
                  <input value={editForm.phone} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} className="input" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date of Birth</label>
                  <input type="date" value={editForm.date_of_birth} onChange={e => setEditForm(f => ({ ...f, date_of_birth: e.target.value }))} className="input" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Address</label>
                  <input value={editForm.address} onChange={e => setEditForm(f => ({ ...f, address: e.target.value }))} className="input" />
                </div>
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setEditingPatient(null)} className="btn-ghost btn-md">Cancel</button>
                <button type="submit" disabled={editMutation.isPending} className="btn-teal btn-md">
                  {editMutation.isPending ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
        </Portal>
      )}

      {/* View Patient Modal */}
      {viewPatient && (
        <Portal>
        <div className="modal-overlay" onClick={() => setViewPatient(null)}>
          <div className="modal-panel max-w-md w-full" onClick={e => e.stopPropagation()}>
            <button onClick={() => setViewPatient(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-white/5">
              <X size={18} />
            </button>
            <div className="text-center mb-5">
              <div className="w-16 h-16 rounded-full flex items-center justify-center text-xl font-bold text-white mx-auto mb-3"
                style={{ background: 'linear-gradient(135deg, #2A7FBE, #00C9C8)' }}>
                {viewPatient.full_name?.[0]?.toUpperCase()}
              </div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">{viewPatient.full_name}</h2>
              <p className="text-sm text-gray-500">Patient #{String(viewPatient.id).padStart(4, '0')}</p>
            </div>
            <div className="space-y-3">
              {[
                { label: 'Gender', value: viewPatient.gender?.toLowerCase() },
                { label: 'Blood Group', value: viewPatient.blood_group },
                { label: 'Date of Birth', value: viewPatient.date_of_birth },
                { label: 'Phone', value: viewPatient.phone },
                { label: 'Address', value: viewPatient.address },
                { label: 'Registered', value: viewPatient.created_at ? new Date(viewPatient.created_at).toLocaleDateString() : null },
              ].map(({ label, value }) => value ? (
                <div key={label} className="flex justify-between text-sm">
                  <span className="text-gray-500">{label}</span>
                  <span className="font-medium text-gray-900 dark:text-white capitalize">{value}</span>
                </div>
              ) : null)}
            </div>
            <div className="flex gap-3 mt-5 pt-4 border-t border-gray-100 dark:border-white/5">
              <button onClick={() => { setViewPatient(null); openEdit(viewPatient); }}
                className="flex-1 btn-secondary btn-sm flex items-center justify-center gap-2">
                <Edit3 size={14} /> Edit
              </button>
              <button onClick={() => { setViewPatient(null); setDeleteConfirm(viewPatient); }}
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
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Deactivate Patient?</h2>
              <p className="text-sm text-gray-500 mt-2 mb-6">
                This will deactivate <strong>{deleteConfirm.full_name}'s</strong> account.
                Their data will be preserved.
              </p>
              <div className="flex gap-3">
                <button onClick={() => setDeleteConfirm(null)} className="flex-1 btn-ghost btn-md">Cancel</button>
                <button onClick={() => deleteMutation.mutate(deleteConfirm.id)}
                  disabled={deleteMutation.isPending}
                  className="flex-1 btn-danger btn-md">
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
