import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ShieldAlert, Search, Filter, RefreshCw, Download } from 'lucide-react';
import api from '../../lib/axios';

const ACTION_COLORS = {
  USER_LOGIN:   { cls: 'badge-success', label: 'Login' },
  USER_REGISTER:{ cls: 'badge-brand',  label: 'Register' },
  USER_LOGOUT:  { cls: 'badge-neutral', label: 'Logout' },
  CREATE:       { cls: 'badge-teal',    label: 'Created' },
  UPDATE:       { cls: 'badge-warning', label: 'Updated' },
  DELETE:       { cls: 'badge-danger',  label: 'Deleted' },
};

const getActionBadge = (action) => {
  if (!action) return <span className="badge-neutral">—</span>;
  const key = Object.keys(ACTION_COLORS).find(k => action.toUpperCase().includes(k));
  const def = ACTION_COLORS[key] || {
    cls: action.toLowerCase().includes('delete') ? 'badge-danger'
       : action.toLowerCase().includes('update') ? 'badge-warning'
       : action.toLowerCase().includes('create') ? 'badge-teal'
       : action.toLowerCase().includes('login')  ? 'badge-success'
       : 'badge-neutral',
    label: action
  };
  return <span className={def.cls + ' truncate max-w-[160px]'}>{def.label || action}</span>;
};

export default function AdminAuditLogs() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['admin-audit-logs', page],
    queryFn: () => api.get(`/api/v1/audit-logs/?page=${page}&page_size=20`).then(r => r.data),
  });

  const logs = data?.items || [];
  const total = data?.total || 0;
  const totalPages = Math.ceil(total / 20);

  const filtered = search
    ? logs.filter(l =>
        (l.action || '').toLowerCase().includes(search.toLowerCase()) ||
        (l.entity || '').toLowerCase().includes(search.toLowerCase()) ||
        String(l.user_id || '').includes(search)
      )
    : logs;

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="page-header">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-500/10 flex items-center justify-center">
            <ShieldAlert size={20} className="text-brand-600 dark:text-brand-400" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Audit Logs</h1>
            <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">
              {total} events recorded — security and compliance trail.
            </p>
          </div>
        </div>
        <button onClick={() => refetch()}
          className="btn-ghost btn-md flex items-center gap-2"
          disabled={isFetching}>
          <RefreshCw size={16} className={isFetching ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Table Card */}
      <div className="glass-card p-0 overflow-hidden">
        {/* Search + Filter */}
        <div className="p-5 border-b border-gray-100 dark:border-white/5 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by action, entity, user ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-9"
            />
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Filter size={15} />
            Showing {filtered.length} of {total} entries
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="p-12 text-center text-gray-400">Loading audit logs...</div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center">
              <ShieldAlert size={40} className="mx-auto mb-3 text-gray-300" />
              <p className="text-gray-500">
                {total === 0
                  ? 'No audit logs yet. Logs are recorded when users login, register, or make changes.'
                  : 'No logs match your search.'}
              </p>
            </div>
          ) : (
            <table className="data-table w-full">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>User ID</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>Entity ID</th>
                  <th>IP Address</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(log => (
                  <tr key={log.id}>
                    <td className="text-xs text-gray-500 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="text-xs font-mono text-gray-600 dark:text-gray-400">
                      {log.user_id ? `#${log.user_id}` : <span className="text-gray-300">—</span>}
                    </td>
                    <td className="max-w-[180px]">
                      {getActionBadge(log.action)}
                    </td>
                    <td className="text-xs text-gray-600 dark:text-gray-400 capitalize">
                      {log.entity || '—'}
                    </td>
                    <td className="text-xs text-gray-500">
                      {log.entity_id || '—'}
                    </td>
                    <td className="text-xs font-mono text-gray-500">
                      {log.ip_address || '—'}
                    </td>
                    <td className="text-xs text-gray-500 max-w-[200px] truncate">
                      {log.details ? JSON.stringify(log.details) : '—'}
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
            <p className="text-sm text-gray-500">Page {page} of {totalPages} · {total} total entries</p>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                className="btn-ghost btn-sm disabled:opacity-40">Previous</button>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                className="btn-ghost btn-sm disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
