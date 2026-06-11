import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Calendar, Search, CheckCircle2, XCircle, Clock, Eye, X, Filter
} from 'lucide-react';
import api from '../../lib/axios';
import toast from 'react-hot-toast';

import Portal from '../../components/ui/Portal';

const STATUS_TABS = ['ALL', 'PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED', 'RESCHEDULED', 'NO_SHOW'];

const statusBadge = (status) => {
  const map = {
    PENDING:     { cls: 'badge-warning', label: 'Pending' },
    CONFIRMED:   { cls: 'badge-brand',   label: 'Confirmed' },
    COMPLETED:   { cls: 'badge-success', label: 'Completed' },
    CANCELLED:   { cls: 'badge-danger',  label: 'Cancelled' },
    RESCHEDULED: { cls: 'badge-info',    label: 'Rescheduled' },
    NO_SHOW:     { cls: 'badge-neutral', label: 'No Show' },
  };
  const s = map[status] || { cls: 'badge-neutral', label: status };
  return <span className={s.cls}>{s.label}</span>;
};

export default function AdminAppointments() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [viewAppt, setViewAppt] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-appointments', statusFilter, page],
    queryFn: () => {
      const params = new URLSearchParams({ page, page_size: 15 });
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      return api.get(`/api/v1/appointments/?${params}`).then(r => r.data);
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) =>
      api.put(`/api/v1/admin/appointments/${id}/status?new_status=${status}`),
    onSuccess: (_, { status }) => {
      queryClient.invalidateQueries({ queryKey: ['admin-appointments'] });
      toast.success(`Appointment ${status.toLowerCase()}.`);
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to update'),
  });

  const appointments = data?.items || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / 15);

  const filtered = search
    ? appointments.filter(a =>
        (a.patient?.full_name || '').toLowerCase().includes(search.toLowerCase()) ||
        (a.doctor?.full_name || '').toLowerCase().includes(search.toLowerCase()) ||
        String(a.id).includes(search)
      )
    : appointments;

  const handleStatus = (id, status) => {
    statusMutation.mutate({ id, status });
    if (viewAppt?.id === id) setViewAppt(null);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Appointments</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">{total} total appointments in the system.</p>
        </div>
      </div>

      {/* Table Card */}
      <div className="glass-card p-0 overflow-hidden">
        {/* Controls */}
        <div className="p-5 border-b border-gray-100 dark:border-white/5 space-y-3">
          <div className="relative max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search patient, doctor, ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-9"
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {STATUS_TABS.map(s => (
              <button
                key={s}
                onClick={() => { setStatusFilter(s); setPage(1); }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  statusFilter === s
                    ? 'bg-brand-500 text-white shadow-sm'
                    : 'bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-white/10'
                }`}
              >
                {s === 'ALL' ? 'All' : s.charAt(0) + s.slice(1).toLowerCase().replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="p-12 text-center text-gray-400">Loading appointments...</div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center">
              <Calendar size={40} className="mx-auto mb-3 text-gray-300" />
              <p className="text-gray-500">No appointments found.</p>
            </div>
          ) : (
            <table className="data-table w-full">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(appt => (
                  <tr key={appt.id}>
                    <td className="font-mono text-xs text-gray-400">#{String(appt.id).padStart(4, '0')}</td>
                    <td>
                      <span className="font-medium text-gray-900 dark:text-white">
                        {appt.patient?.full_name || `Patient #${appt.patient_id}`}
                      </span>
                    </td>
                    <td className="text-gray-600 dark:text-gray-400">
                      Dr. {appt.doctor?.full_name || `#${appt.doctor_id}`}
                    </td>
                    <td className="text-gray-600 dark:text-gray-400 text-xs">
                      {new Date(appt.appointment_date).toLocaleDateString()}
                    </td>
                    <td className="text-gray-600 dark:text-gray-400 text-xs">
                      {appt.appointment_time || '—'}
                    </td>
                    <td>
                      <span className={`text-xs font-medium ${appt.appointment_type === 'ONLINE' ? 'text-teal-600 dark:text-teal-400' : 'text-brand-600 dark:text-brand-400'}`}>
                        {appt.appointment_type === 'ONLINE' ? '🎥 Online' : '🏥 In-person'}
                      </span>
                    </td>
                    <td>{statusBadge(appt.status)}</td>
                    <td>
                      <div className="flex items-center justify-end gap-1.5">
                        <button onClick={() => setViewAppt(appt)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-500/10 transition-colors" title="View">
                          <Eye size={14} />
                        </button>
                        {appt.status === 'PENDING' && (
                          <>
                            <button onClick={() => handleStatus(appt.id, 'CONFIRMED')}
                              className="p-1.5 rounded-lg text-gray-400 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-500/10 transition-colors" title="Confirm">
                              <CheckCircle2 size={14} />
                            </button>
                            <button onClick={() => handleStatus(appt.id, 'CANCELLED')}
                              className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors" title="Cancel">
                              <XCircle size={14} />
                            </button>
                          </>
                        )}
                        {appt.status === 'CONFIRMED' && (
                          <>
                            <button onClick={() => handleStatus(appt.id, 'COMPLETED')}
                              className="p-1.5 rounded-lg text-gray-400 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-500/10 transition-colors" title="Complete">
                              <CheckCircle2 size={14} />
                            </button>
                            <button onClick={() => handleStatus(appt.id, 'CANCELLED')}
                              className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors" title="Cancel">
                              <XCircle size={14} />
                            </button>
                          </>
                        )}
                        {appt.status === 'CONFIRMED' && (
                          <button onClick={() => handleStatus(appt.id, 'NO_SHOW')}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors" title="No Show">
                            <Clock size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-5 py-4 border-t border-gray-100 dark:border-white/5 flex items-center justify-between">
            <p className="text-sm text-gray-500">Page {page} of {totalPages} · {total} total</p>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                className="btn-ghost btn-sm disabled:opacity-40">Previous</button>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                className="btn-ghost btn-sm disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* View Appointment Modal */}
      {viewAppt && (
        <Portal>
        <div className="modal-overlay" onClick={() => setViewAppt(null)}>
          <div className="modal-panel max-w-md w-full" onClick={e => e.stopPropagation()}>
            <button onClick={() => setViewAppt(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-white/5">
              <X size={18} />
            </button>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-500/10 flex items-center justify-center">
                <Calendar size={20} className="text-brand-600 dark:text-brand-400" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  Appointment #{String(viewAppt.id).padStart(4, '0')}
                </h2>
                <div className="mt-0.5">{statusBadge(viewAppt.status)}</div>
              </div>
            </div>
            <div className="space-y-3">
              {[
                { label: 'Patient', value: viewAppt.patient?.full_name || `#${viewAppt.patient_id}` },
                { label: 'Doctor', value: `Dr. ${viewAppt.doctor?.full_name || `#${viewAppt.doctor_id}`}` },
                { label: 'Date', value: new Date(viewAppt.appointment_date).toLocaleDateString() },
                { label: 'Time', value: viewAppt.appointment_time },
                { label: 'Type', value: viewAppt.appointment_type },
                { label: 'Reason', value: viewAppt.reason },
                { label: 'Notes', value: viewAppt.notes },
              ].map(({ label, value }) => value ? (
                <div key={label} className="flex justify-between text-sm">
                  <span className="text-gray-500">{label}</span>
                  <span className="font-medium text-gray-900 dark:text-white text-right max-w-xs truncate">{value}</span>
                </div>
              ) : null)}
            </div>

            {/* Quick Actions */}
            {(viewAppt.status === 'PENDING' || viewAppt.status === 'CONFIRMED') && (
              <div className="flex gap-3 mt-5 pt-4 border-t border-gray-100 dark:border-white/5">
                {viewAppt.status === 'PENDING' && (
                  <button onClick={() => handleStatus(viewAppt.id, 'CONFIRMED')}
                    className="flex-1 btn-primary btn-sm flex items-center justify-center gap-1.5">
                    <CheckCircle2 size={14} /> Confirm
                  </button>
                )}
                {viewAppt.status === 'CONFIRMED' && (
                  <button onClick={() => handleStatus(viewAppt.id, 'COMPLETED')}
                    className="flex-1 btn-teal btn-sm flex items-center justify-center gap-1.5">
                    <CheckCircle2 size={14} /> Complete
                  </button>
                )}
                <button onClick={() => handleStatus(viewAppt.id, 'CANCELLED')}
                  className="flex-1 btn-danger btn-sm flex items-center justify-center gap-1.5">
                  <XCircle size={14} /> Cancel
                </button>
              </div>
            )}
          </div>
        </div>
        </Portal>
      )}
    </div>
  );
}
