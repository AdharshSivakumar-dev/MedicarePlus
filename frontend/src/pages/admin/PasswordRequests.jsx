import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Check, X, Copy, ShieldAlert } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../lib/axios';
import Button from '../../components/ui/Button';

const statusBadge = (status) => {
  const map = {
    PENDING: { cls: 'badge-warning', label: 'Pending' },
    APPROVED: { cls: 'badge-success', label: 'Approved' },
    DENIED: { cls: 'badge-danger', label: 'Denied' },
    USED: { cls: 'badge-neutral', label: 'Used' },
  };
  const s = map[status] || { cls: 'badge-neutral', label: status || '—' };
  return <span className={s.cls}>{s.label}</span>;
};

export default function AdminPasswordRequests() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-password-requests', page, statusFilter],
    queryFn: () => api.get(`/api/v1/admin/password-requests?page=${page}&status_filter=${statusFilter}`).then(r => r.data),
    initialData: { items: [], total: 0, page: 1, page_size: 20 },
  });

  const approveMutation = useMutation({
    mutationFn: (id) => api.put(`/api/v1/admin/password-requests/${id}/approve`),
    onSuccess: (res) => {
      toast.success('Request approved! Token generated.');
      queryClient.invalidateQueries({ queryKey: ['admin-password-requests'] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || 'Failed to approve request');
    }
  });

  const denyMutation = useMutation({
    mutationFn: (id) => api.put(`/api/v1/admin/password-requests/${id}/deny`),
    onSuccess: () => {
      toast.success('Request denied.');
      queryClient.invalidateQueries({ queryKey: ['admin-password-requests'] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || 'Failed to deny request');
    }
  });

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Token copied to clipboard!');
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      <div className="page-header">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <KeyRound className="text-brand-500" /> Password Reset Requests
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Review and approve password resets. Distribute tokens offline to users.</p>
        </div>
      </div>

      <div className="glass-card p-0 overflow-hidden">
        <div className="p-4 border-b border-gray-100 dark:border-white/5 flex flex-wrap gap-4 items-center justify-between">
          <div className="flex gap-2">
            {['', 'PENDING', 'APPROVED', 'DENIED', 'USED'].map(st => (
              <button
                key={st}
                onClick={() => { setStatusFilter(st); setPage(1); }}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  statusFilter === st
                    ? 'bg-brand-500 text-white'
                    : 'bg-surface-secondary dark:bg-dark-surface2 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-white/10'
                }`}
              >
                {st || 'All'}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-gray-500">Loading requests...</div>
        ) : data.items.length === 0 ? (
          <div className="p-12 text-center">
            <ShieldAlert size={48} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500">No password reset requests found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table w-full">
              <thead>
                <tr>
                  <th>User Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Requested At</th>
                  <th>Token / Expiry</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map(req => (
                  <tr key={req.id}>
                    <td className="font-medium text-gray-900 dark:text-white">{req.email}</td>
                    <td className="text-xs uppercase text-gray-500">{req.role}</td>
                    <td>{statusBadge(req.status)}</td>
                    <td className="text-gray-500 text-sm">{new Date(req.created_at).toLocaleString()}</td>
                    <td>
                      {req.status === 'APPROVED' ? (
                        <div className="flex items-center gap-2">
                          <code className="text-xs bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded text-brand-600 dark:text-brand-400 break-all max-w-[200px] truncate">
                            {req.token}
                          </code>
                          <button
                            onClick={() => copyToClipboard(req.token)}
                            className="text-gray-400 hover:text-brand-500"
                            title="Copy Token"
                          >
                            <Copy size={14} />
                          </button>
                          <span className="text-xs text-gray-400 block w-full">
                            Exp: {new Date(req.expires_at).toLocaleDateString()}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400 italic">Hidden until approved</span>
                      )}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-2">
                        {req.status === 'PENDING' && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-green-600 border-green-200 hover:bg-green-50"
                              onClick={() => approveMutation.mutate(req.id)}
                              loading={approveMutation.isPending}
                            >
                              <Check size={14} className="mr-1" /> Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-600 border-red-200 hover:bg-red-50"
                              onClick={() => denyMutation.mutate(req.id)}
                              loading={denyMutation.isPending}
                            >
                              <X size={14} className="mr-1" /> Deny
                            </Button>
                          </>
                        )}
                        {req.status === 'APPROVED' && (
                          <Button
                            size="sm"
                            onClick={() => copyToClipboard(req.token)}
                          >
                            Copy Token
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
