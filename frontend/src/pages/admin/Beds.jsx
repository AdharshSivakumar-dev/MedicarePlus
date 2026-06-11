import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bed, Plus, X, Edit3, Trash2, Settings } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import api from '../../lib/axios';
import toast from 'react-hot-toast';

import Portal from '../../components/ui/Portal';

const BED_STATUS_MAP = {
  AVAILABLE:   { cls: 'badge-success', label: 'Available', color: '#10B981' },
  OCCUPIED:    { cls: 'badge-danger',  label: 'Occupied',  color: '#EF4444' },
  MAINTENANCE: { cls: 'badge-warning', label: 'Maintenance', color: '#F59E0B' },
};

const BED_TYPES = ['GENERAL', 'PRIVATE', 'ICU', 'EMERGENCY'];
const BED_STATUSES = ['AVAILABLE', 'OCCUPIED', 'MAINTENANCE'];

export default function AdminBeds() {
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [editBed, setEditBed] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [form, setForm] = useState({ bed_number: '', ward_name: '', bed_type: 'GENERAL', floor: '' });

  const { data: bedsData, isLoading } = useQuery({
    queryKey: ['admin-beds'],
    queryFn: () => api.get('/api/v1/beds/').then(r => r.data),
  });

  const beds = Array.isArray(bedsData) ? bedsData : (bedsData?.items || []);

  const addMutation = useMutation({
    mutationFn: (d) => api.post('/api/v1/beds/', d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-beds'] });
      toast.success('Bed added!');
      setShowAdd(false);
      setForm({ bed_number: '', ward_name: '', bed_type: 'GENERAL', floor: '' });
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to add bed'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, ...d }) => api.put(`/api/v1/beds/${id}`, d),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-beds'] });
      toast.success('Bed updated!');
      setEditBed(null);
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to update'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/api/v1/beds/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-beds'] });
      toast.success('Bed removed.');
      setDeleteConfirm(null);
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to delete'),
  });

  const totalBeds = beds.length;
  const occupiedCount = beds.filter(b => b.status === 'OCCUPIED').length;
  const availableCount = beds.filter(b => b.status === 'AVAILABLE').length;
  const maintenanceCount = beds.filter(b => b.status === 'MAINTENANCE').length;

  const chartData = [
    { name: 'Available',    value: availableCount,    color: '#10B981' },
    { name: 'Occupied',     value: occupiedCount,     color: '#EF4444' },
    { name: 'Maintenance',  value: maintenanceCount,  color: '#F59E0B' },
  ].filter(d => d.value > 0);

  const filteredBeds = statusFilter === 'ALL'
    ? beds
    : beds.filter(b => b.status === statusFilter);

  const openEdit = (b) => setEditBed({ ...b });

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Bed Management</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Monitor and manage hospital ward beds.</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary btn-md flex items-center gap-2">
          <Plus size={18} /> Add Bed
        </button>
      </div>

      {/* Stats Row */}
      {beds.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="glass-card p-5 flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-brand-50 dark:bg-brand-500/10 flex items-center justify-center">
              <Bed size={20} className="text-brand-600 dark:text-brand-400" />
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider">Total Beds</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{totalBeds}</p>
            </div>
          </div>
          {[
            { label: 'Available', count: availableCount, color: '#10B981', bg: 'bg-green-50 dark:bg-green-500/10' },
            { label: 'Occupied', count: occupiedCount, color: '#EF4444', bg: 'bg-red-50 dark:bg-red-500/10' },
            { label: 'Maintenance', count: maintenanceCount, color: '#F59E0B', bg: 'bg-yellow-50 dark:bg-yellow-500/10' },
          ].map(({ label, count, color, bg }) => (
            <div key={label} className="glass-card p-5 flex items-center gap-4">
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${bg}`}>
                <div className="w-3 h-3 rounded-full" style={{ background: color }} />
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider">{label}</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{count}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Occupancy Chart + Beds Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {beds.length > 0 && (
          <div className="glass-card p-6 flex flex-col items-center justify-center">
            <h3 className="section-title mb-1 self-start">Occupancy</h3>
            <p className="text-xs text-gray-500 mb-4 self-start">
              {totalBeds > 0 ? `${Math.round((occupiedCount / totalBeds) * 100)}% occupied` : 'No beds'}
            </p>
            <div className="w-36 h-36">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={chartData} cx="50%" cy="50%" innerRadius={45} outerRadius={65}
                    paddingAngle={4} dataKey="value">
                    {chartData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid rgba(0,0,0,0.08)' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-1.5 mt-2 w-full">
              {chartData.map((d, i) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: d.color }} />
                    <span className="text-gray-600 dark:text-gray-400">{d.name}</span>
                  </div>
                  <span className="font-semibold text-gray-900 dark:text-white">{d.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className={beds.length > 0 ? 'lg:col-span-3' : 'lg:col-span-4'}>
          {/* Filter Tabs */}
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            {['ALL', ...BED_STATUSES].map(s => (
              <button key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  statusFilter === s
                    ? 'bg-brand-500 text-white shadow-sm'
                    : 'bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-white/10'
                }`}>
                {s === 'ALL' ? 'All Beds' : s.charAt(0) + s.slice(1).toLowerCase()}
                {s !== 'ALL' && ` (${beds.filter(b => b.status === s).length})`}
              </button>
            ))}
          </div>

          {/* Bed Cards */}
          {isLoading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="glass-card h-28 shimmer rounded-2xl" />
              ))}
            </div>
          ) : filteredBeds.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <Bed size={40} className="mx-auto mb-3 text-gray-300" />
              <p className="text-gray-500">
                {beds.length === 0 ? 'No beds configured. Add your first bed.' : 'No beds match the filter.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {filteredBeds.map(bed => {
                const statusInfo = BED_STATUS_MAP[bed.status] || { cls: 'badge-neutral', label: bed.status, color: '#94A3B8' };
                return (
                  <div key={bed.id} className="glass-card-hover p-4 relative group"
                    style={{ borderTop: `3px solid ${statusInfo.color}` }}>
                    <div className="flex items-start justify-between mb-2">
                      <Bed size={22} style={{ color: statusInfo.color }} />
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => openEdit(bed)}
                          className="p-1 rounded-lg text-gray-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-500/10">
                          <Edit3 size={12} />
                        </button>
                        <button onClick={() => setDeleteConfirm(bed)}
                          className="p-1 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10">
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                    <h3 className="font-bold text-gray-900 dark:text-white text-sm">{bed.bed_number}</h3>
                    <p className="text-xs text-gray-500 truncate">{bed.ward_name}</p>
                    <p className="text-xs text-gray-400 capitalize">{bed.bed_type?.toLowerCase()}</p>
                    <div className="mt-2">
                      <span className={statusInfo.cls + ' text-xs'}>{statusInfo.label}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Add Bed Modal */}
      {showAdd && (
        <Portal>
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal-panel max-w-md w-full" onClick={e => e.stopPropagation()}>
            <button onClick={() => setShowAdd(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-white/5">
              <X size={18} />
            </button>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-5">Add New Bed</h2>
            <form onSubmit={e => {
              e.preventDefault();
              addMutation.mutate({
                bed_number: form.bed_number,
                ward_name: form.ward_name,
                bed_type: form.bed_type,
                floor: form.floor ? parseInt(form.floor) : null,
              });
            }} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Bed Number *</label>
                  <input value={form.bed_number} onChange={e => setForm(f => ({ ...f, bed_number: e.target.value }))}
                    required className="input" placeholder="A-101" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Floor</label>
                  <input type="number" value={form.floor} onChange={e => setForm(f => ({ ...f, floor: e.target.value }))}
                    className="input" placeholder="1" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Ward Name *</label>
                  <input value={form.ward_name} onChange={e => setForm(f => ({ ...f, ward_name: e.target.value }))}
                    required className="input" placeholder="General Ward" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Bed Type</label>
                  <select value={form.bed_type} onChange={e => setForm(f => ({ ...f, bed_type: e.target.value }))} className="input">
                    {BED_TYPES.map(t => <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex gap-3 justify-end">
                <button type="button" onClick={() => setShowAdd(false)} className="btn-ghost btn-md">Cancel</button>
                <button type="submit" disabled={addMutation.isPending} className="btn-primary btn-md">
                  {addMutation.isPending ? 'Adding...' : 'Add Bed'}
                </button>
              </div>
            </form>
          </div>
        </div>
        </Portal>
      )}

      {/* Edit Bed Modal */}
      {editBed && (
        <Portal>
        <div className="modal-overlay" onClick={() => setEditBed(null)}>
          <div className="modal-panel max-w-md w-full" onClick={e => e.stopPropagation()}>
            <button onClick={() => setEditBed(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-white/5">
              <X size={18} />
            </button>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-5">Edit Bed {editBed.bed_number}</h2>
            <form onSubmit={e => {
              e.preventDefault();
              updateMutation.mutate({
                id: editBed.id,
                bed_number: editBed.bed_number,
                ward_name: editBed.ward_name,
                bed_type: editBed.bed_type,
                status: editBed.status,
                floor: editBed.floor || null,
              });
            }} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Bed Number</label>
                  <input value={editBed.bed_number} onChange={e => setEditBed(b => ({ ...b, bed_number: e.target.value }))} className="input" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Floor</label>
                  <input type="number" value={editBed.floor || ''} onChange={e => setEditBed(b => ({ ...b, floor: e.target.value }))} className="input" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Ward Name</label>
                  <input value={editBed.ward_name} onChange={e => setEditBed(b => ({ ...b, ward_name: e.target.value }))} className="input" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Type</label>
                  <select value={editBed.bed_type} onChange={e => setEditBed(b => ({ ...b, bed_type: e.target.value }))} className="input">
                    {BED_TYPES.map(t => <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
                  <select value={editBed.status} onChange={e => setEditBed(b => ({ ...b, status: e.target.value }))} className="input">
                    {BED_STATUSES.map(s => <option key={s} value={s}>{s.charAt(0) + s.slice(1).toLowerCase()}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex gap-3 justify-end">
                <button type="button" onClick={() => setEditBed(null)} className="btn-ghost btn-md">Cancel</button>
                <button type="submit" disabled={updateMutation.isPending} className="btn-teal btn-md">
                  {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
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
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">Remove Bed?</h2>
              <p className="text-sm text-gray-500 mt-2 mb-6">
                Remove bed <strong>{deleteConfirm.bed_number}</strong> from {deleteConfirm.ward_name}?
              </p>
              <div className="flex gap-3">
                <button onClick={() => setDeleteConfirm(null)} className="flex-1 btn-ghost btn-md">Cancel</button>
                <button onClick={() => deleteMutation.mutate(deleteConfirm.id)}
                  disabled={deleteMutation.isPending} className="flex-1 btn-danger btn-md">
                  {deleteMutation.isPending ? 'Removing...' : 'Remove'}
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
