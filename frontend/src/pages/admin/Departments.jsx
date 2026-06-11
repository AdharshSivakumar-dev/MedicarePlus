import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Building2, Plus, Edit3, Trash2, X, Users2, Stethoscope } from 'lucide-react';
import api from '../../lib/axios';
import toast from 'react-hot-toast';

import Portal from '../../components/ui/Portal';

export default function AdminDepartments() {
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [editDept, setEditDept] = useState(null);
  const [manageDept, setManageDept] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const { data: departmentsData, isLoading } = useQuery({
    queryKey: ['admin-departments'],
    queryFn: () => api.get('/api/v1/departments/').then(r => r.data),
  });

  const departments = Array.isArray(departmentsData) ? departmentsData : (departmentsData?.items || []);

  const { data: deptDoctors } = useQuery({
    queryKey: ['dept-doctors', manageDept?.id],
    queryFn: () => api.get(`/api/v1/doctors/?department_id=${manageDept.id}`).then(r => r.data),
    enabled: !!manageDept,
  });

  const addMutation = useMutation({
    mutationFn: (d) => api.post('/api/v1/departments/', d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-departments'] });
      toast.success('Department created!');
      setShowAdd(false);
      setName(''); setDescription('');
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed'),
  });

  const editMutation = useMutation({
    mutationFn: ({ id, ...d }) => {
      const params = new URLSearchParams();
      if (d.name) params.set('name', d.name);
      if (d.description !== undefined) params.set('description', d.description);
      return api.put(`/api/v1/admin/departments/${id}?${params}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-departments'] });
      toast.success('Department updated!');
      setEditDept(null);
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/api/v1/admin/departments/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-departments'] });
      toast.success('Department deleted.');
      setDeleteConfirm(null);
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed'),
  });

  const openEdit = (d) => {
    setEditDept({ id: d.id, name: d.name, description: d.description || '' });
  };

  const deptColors = ['#2A7FBE', '#00C9C8', '#8B5CF6', '#F59E0B', '#10B981', '#EF4444', '#EC4899'];

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Departments</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">{departments.length} departments configured.</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary btn-md flex items-center gap-2">
          <Plus size={18} /> Add Department
        </button>
      </div>

      {/* Department Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="glass-card h-40 shimmer rounded-2xl" />
          ))}
        </div>
      ) : departments.length === 0 ? (
        <div className="glass-card p-16 text-center">
          <Building2 size={48} className="mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">No Departments</h3>
          <p className="text-gray-500 text-sm">Add your first hospital department to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {departments.map((dept, i) => {
            const color = deptColors[i % deptColors.length];
            return (
              <div key={dept.id} className="glass-card-hover p-5 flex flex-col">
                <div className="flex items-start gap-4 mb-4">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
                    style={{ background: `${color}15`, border: `1.5px solid ${color}30` }}>
                    <Building2 size={24} style={{ color }} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-gray-900 dark:text-white truncate">{dept.name}</h3>
                    <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">
                      {dept.description || 'No description provided.'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="flex-1 bg-gray-50 dark:bg-white/5 rounded-xl p-2 text-center">
                    <p className="text-xs text-gray-400 mb-0.5">Doctors</p>
                    <p className="text-sm font-bold text-gray-900 dark:text-white">{dept.total_doctors ?? 0}</p>
                  </div>
                  <div className="flex-1 bg-gray-50 dark:bg-white/5 rounded-xl p-2 text-center">
                    <p className="text-xs text-gray-400 mb-0.5">ID</p>
                    <p className="text-sm font-bold text-gray-900 dark:text-white">#{dept.id}</p>
                  </div>
                </div>
                <div className="flex gap-2 mt-auto">
                  <button onClick={() => setManageDept(dept)}
                    className="flex-1 btn-ghost btn-sm flex items-center justify-center gap-1.5 text-xs">
                    <Users2 size={14} /> View Doctors
                  </button>
                  <button onClick={() => openEdit(dept)}
                    className="p-2 rounded-xl text-gray-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-500/10 transition-colors">
                    <Edit3 size={15} />
                  </button>
                  <button onClick={() => setDeleteConfirm(dept)}
                    className="p-2 rounded-xl text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Modal */}
      {showAdd && (
        <Portal>
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal-panel max-w-md w-full" onClick={e => e.stopPropagation()}>
            <button onClick={() => setShowAdd(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-white/5">
              <X size={18} />
            </button>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-5">Add Department</h2>
            <form onSubmit={e => { e.preventDefault(); addMutation.mutate({ name, description }); }} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name *</label>
                <input value={name} onChange={e => setName(e.target.value)} required className="input" placeholder="e.g. Cardiology" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                <textarea rows={3} value={description} onChange={e => setDescription(e.target.value)}
                  className="input resize-none" placeholder="Department specialty and services..." />
              </div>
              <div className="flex gap-3 justify-end">
                <button type="button" onClick={() => setShowAdd(false)} className="btn-ghost btn-md">Cancel</button>
                <button type="submit" disabled={addMutation.isPending} className="btn-primary btn-md">
                  {addMutation.isPending ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
        </Portal>
      )}

      {/* Edit Modal */}
      {editDept && (
        <Portal>
        <div className="modal-overlay" onClick={() => setEditDept(null)}>
          <div className="modal-panel max-w-md w-full" onClick={e => e.stopPropagation()}>
            <button onClick={() => setEditDept(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-white/5">
              <X size={18} />
            </button>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-5">Edit Department</h2>
            <form onSubmit={e => { e.preventDefault(); editMutation.mutate(editDept); }} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name *</label>
                <input value={editDept.name} onChange={e => setEditDept(d => ({ ...d, name: e.target.value }))}
                  required className="input" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
                <textarea rows={3} value={editDept.description}
                  onChange={e => setEditDept(d => ({ ...d, description: e.target.value }))}
                  className="input resize-none" />
              </div>
              <div className="flex gap-3 justify-end">
                <button type="button" onClick={() => setEditDept(null)} className="btn-ghost btn-md">Cancel</button>
                <button type="submit" disabled={editMutation.isPending} className="btn-teal btn-md">
                  {editMutation.isPending ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
        </Portal>
      )}

      {/* Manage (View Doctors) Modal */}
      {manageDept && (
        <Portal>
        <div className="modal-overlay" onClick={() => setManageDept(null)}>
          <div className="modal-panel max-w-lg w-full" onClick={e => e.stopPropagation()}>
            <button onClick={() => setManageDept(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-white/5">
              <X size={18} />
            </button>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-500/10 flex items-center justify-center">
                <Building2 size={20} className="text-brand-600 dark:text-brand-400" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">{manageDept.name}</h2>
                <p className="text-xs text-gray-500">{manageDept.description}</p>
              </div>
            </div>
            <h3 className="font-semibold text-gray-700 dark:text-gray-300 text-sm mb-3 flex items-center gap-2">
              <Stethoscope size={15} /> Doctors in this Department
            </h3>
            <div className="space-y-2 max-h-64 overflow-y-auto no-scrollbar">
              {(deptDoctors?.items || []).length === 0 ? (
                <p className="text-gray-400 text-sm text-center py-6">No doctors assigned to this department.</p>
              ) : (
                (deptDoctors?.items || []).map(d => (
                  <div key={d.id} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-white/5">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white"
                      style={{ background: 'linear-gradient(135deg, #2A7FBE, #00C9C8)' }}>
                      {d.full_name?.[0]}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">Dr. {d.full_name}</p>
                      <p className="text-xs text-gray-500">{d.specialization}</p>
                    </div>
                    <span className={`ml-auto text-xs font-semibold ${
                      d.availability_status === 'AVAILABLE' ? 'text-green-600' :
                      d.availability_status === 'BUSY' ? 'text-yellow-600' : 'text-gray-400'
                    }`}>{d.availability_status}</span>
                  </div>
                ))
              )}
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
                <Trash2 size={24} className="text-red-600" />
              </div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Delete Department?</h2>
              <p className="text-sm text-gray-500 mt-2 mb-6">
                Delete <strong>{deleteConfirm.name}</strong>? Doctors will be unlinked.
              </p>
              <div className="flex gap-3">
                <button onClick={() => setDeleteConfirm(null)} className="flex-1 btn-ghost btn-md">Cancel</button>
                <button onClick={() => deleteMutation.mutate(deleteConfirm.id)}
                  disabled={deleteMutation.isPending} className="flex-1 btn-danger btn-md">
                  {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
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
