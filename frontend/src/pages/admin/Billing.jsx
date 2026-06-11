import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CreditCard, DollarSign, Plus, Search, Download, X, Filter,
  CheckCircle2, Clock, XCircle, AlertCircle, FileText, Eye
} from 'lucide-react';
import api from '../../lib/axios';
import toast from 'react-hot-toast';

import Portal from '../../components/ui/Portal';

const STATUS_OPTIONS = ['ALL', 'PENDING', 'PAID', 'PARTIAL', 'CANCELLED', 'REFUNDED'];

const statusBadge = (status) => {
  const map = {
    PAID:     { cls: 'badge-success', label: 'Paid' },
    PENDING:  { cls: 'badge-warning', label: 'Pending' },
    PARTIAL:  { cls: 'badge-info',    label: 'Partial' },
    CANCELLED:{ cls: 'badge-danger',  label: 'Cancelled' },
    REFUNDED: { cls: 'badge-neutral', label: 'Refunded' },
  };
  const s = map[status] || { cls: 'badge-neutral', label: status };
  return <span className={s.cls}>{s.label}</span>;
};

export default function AdminBilling() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [viewBill, setViewBill] = useState(null);

  // Create bill form state
  const [form, setForm] = useState({
    patient_id: '', appointment_id: '', notes: '',
    items: [{ description: '', quantity: 1, unit_price: '', amount: '' }],
    tax: '0', discount: '0',
  });

  const { data: billing, isLoading } = useQuery({
    queryKey: ['admin-billing', statusFilter, page],
    queryFn: () => {
      const params = new URLSearchParams({ page, page_size: 15 });
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      return api.get(`/api/v1/billing/?${params}`).then(r => r.data);
    },
  });

  const { data: patientsData } = useQuery({
    queryKey: ['patients-select'],
    queryFn: () => api.get('/api/v1/patients/').then(r => r.data),
    enabled: showCreateModal,
  });

  const createMutation = useMutation({
    mutationFn: (data) => api.post('/api/v1/billing/', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-billing'] });
      toast.success('Bill created successfully!');
      setShowCreateModal(false);
      resetForm();
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to create bill'),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }) => api.put(`/api/v1/billing/${id}`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-billing'] });
      toast.success('Bill status updated!');
    },
    onError: (err) => toast.error(err.response?.data?.detail || 'Failed to update bill'),
  });

  const resetForm = () => {
    setForm({
      patient_id: '', appointment_id: '', notes: '',
      items: [{ description: '', quantity: 1, unit_price: '', amount: '' }],
      tax: '0', discount: '0',
    });
  };

  const items = billing?.items || [];
  const totalRecords = billing?.total || 0;

  // KPI stats from current page
  const totalRevenue = items.filter(b => b.status === 'PAID').reduce((a, c) => a + Number(c.total || 0), 0);
  const pendingAmount = items.filter(b => b.status === 'PENDING').reduce((a, c) => a + Number(c.total || 0), 0);

  const updateItemCalc = (index, field, value) => {
    const newItems = [...form.items];
    newItems[index] = { ...newItems[index], [field]: value };
    if (field === 'quantity' || field === 'unit_price') {
      const qty = parseFloat(newItems[index].quantity) || 0;
      const price = parseFloat(newItems[index].unit_price) || 0;
      newItems[index].amount = (qty * price).toFixed(2);
    }
    const subtotal = newItems.reduce((acc, it) => acc + (parseFloat(it.amount) || 0), 0);
    setForm(f => ({ ...f, items: newItems, subtotal: subtotal.toFixed(2) }));
  };

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    const subtotal = form.items.reduce((acc, it) => acc + (parseFloat(it.amount) || 0), 0);
    const tax = parseFloat(form.tax) || 0;
    const discount = parseFloat(form.discount) || 0;
    const total = subtotal + tax - discount;

    createMutation.mutate({
      patient_id: parseInt(form.patient_id),
      appointment_id: form.appointment_id ? parseInt(form.appointment_id) : null,
      items: form.items.map(it => ({
        description: it.description,
        quantity: parseInt(it.quantity),
        unit_price: parseFloat(it.unit_price),
        amount: parseFloat(it.amount),
      })),
      subtotal: subtotal.toFixed(2),
      tax: tax.toFixed(2),
      discount: discount.toFixed(2),
      total: total.toFixed(2),
      notes: form.notes || null,
    });
  };

  const patients = patientsData?.items || [];
  const totalPages = Math.ceil(totalRecords / 15);

  // Filter by search client-side
  const filtered = items.filter(b =>
    !search ||
    `#BILL-${String(b.id).padStart(6, '0')}`.toLowerCase().includes(search.toLowerCase()) ||
    String(b.patient_id).includes(search)
  );

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Billing Management</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Manage invoices, payments, and financial records.</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="btn-primary btn-md flex items-center gap-2"
        >
          <Plus size={18} /> Create Bill
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-green-50 dark:bg-green-500/10 flex items-center justify-center">
            <CheckCircle2 size={20} className="text-green-600 dark:text-green-400" />
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider">Revenue (Page)</p>
            <p className="text-xl font-bold text-gray-900 dark:text-white">₹{totalRevenue.toLocaleString()}</p>
          </div>
        </div>
        <div className="glass-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-yellow-50 dark:bg-yellow-500/10 flex items-center justify-center">
            <Clock size={20} className="text-yellow-600 dark:text-yellow-400" />
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider">Pending (Page)</p>
            <p className="text-xl font-bold text-gray-900 dark:text-white">₹{pendingAmount.toLocaleString()}</p>
          </div>
        </div>
        <div className="glass-card p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center">
            <FileText size={20} className="text-brand-600 dark:text-brand-400" />
          </div>
          <div>
            <p className="text-xs text-gray-500 uppercase tracking-wider">Total Bills</p>
            <p className="text-xl font-bold text-gray-900 dark:text-white">{totalRecords}</p>
          </div>
        </div>
      </div>

      {/* Table Card */}
      <div className="glass-card p-0 overflow-hidden">
        {/* Filters */}
        <div className="p-5 border-b border-gray-100 dark:border-white/5 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-xs">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search bill ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-9"
            />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {STATUS_OPTIONS.map(s => (
              <button
                key={s}
                onClick={() => { setStatusFilter(s); setPage(1); }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  statusFilter === s
                    ? 'bg-brand-500 text-white shadow-sm'
                    : 'bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-white/10'
                }`}
              >
                {s === 'ALL' ? 'All' : s.charAt(0) + s.slice(1).toLowerCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="p-12 text-center text-gray-400">Loading billing records...</div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-gray-400">
              <CreditCard size={40} className="mx-auto mb-3 opacity-40" />
              No billing records found.
            </div>
          ) : (
            <table className="data-table w-full">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Patient ID</th>
                  <th>Date</th>
                  <th>Subtotal</th>
                  <th>Tax</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Payment</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(bill => (
                  <tr key={bill.id}>
                    <td>
                      <span className="font-mono text-xs font-semibold text-brand-600 dark:text-brand-400">
                        #BILL-{String(bill.id).padStart(6, '0')}
                      </span>
                    </td>
                    <td className="text-gray-600 dark:text-gray-400">#{bill.patient_id}</td>
                    <td className="text-gray-600 dark:text-gray-400 text-xs">
                      {new Date(bill.created_at).toLocaleDateString()}
                    </td>
                    <td>₹{Number(bill.subtotal || 0).toFixed(2)}</td>
                    <td className="text-gray-500">₹{Number(bill.tax || 0).toFixed(2)}</td>
                    <td className="font-bold text-gray-900 dark:text-white">
                      ₹{Number(bill.total || 0).toFixed(2)}
                    </td>
                    <td>{statusBadge(bill.status)}</td>
                    <td className="text-gray-500 text-xs">
                      {bill.payment_method ? bill.payment_method.toLowerCase() : '—'}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => setViewBill(bill)}
                          className="p-1.5 rounded-lg text-gray-500 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-500/10 transition-colors"
                          title="View Details"
                        >
                          <Eye size={15} />
                        </button>
                        {bill.status === 'PENDING' && (
                          <button
                            onClick={() => updateStatusMutation.mutate({ id: bill.id, status: 'PAID' })}
                            className="p-1.5 rounded-lg text-gray-500 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-500/10 transition-colors"
                            title="Mark as Paid"
                          >
                            <CheckCircle2 size={15} />
                          </button>
                        )}
                        {bill.status === 'PENDING' && (
                          <button
                            onClick={() => updateStatusMutation.mutate({ id: bill.id, status: 'CANCELLED' })}
                            className="p-1.5 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                            title="Cancel Bill"
                          >
                            <XCircle size={15} />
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
            <p className="text-sm text-gray-500">
              Page {page} of {totalPages} · {totalRecords} total records
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="btn-ghost btn-sm disabled:opacity-40"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="btn-ghost btn-sm disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create Bill Modal */}
      {showCreateModal && (
        <Portal>
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal-panel max-w-2xl w-full" onClick={e => e.stopPropagation()}>
            <button onClick={() => setShowCreateModal(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-white/5">
              <X size={18} />
            </button>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-5">Create New Bill</h2>
            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Patient *</label>
                  <select value={form.patient_id} onChange={e => setForm(f => ({ ...f, patient_id: e.target.value }))}
                    className="input" required>
                    <option value="">— Select Patient —</option>
                    {patients.map(p => (
                      <option key={p.id} value={p.id}>{p.full_name} (#{p.id})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Appointment ID (Optional)</label>
                  <input type="number" value={form.appointment_id}
                    onChange={e => setForm(f => ({ ...f, appointment_id: e.target.value }))}
                    placeholder="Leave blank if N/A" className="input" />
                </div>
              </div>

              {/* Line Items */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Line Items *</label>
                  <button type="button"
                    onClick={() => setForm(f => ({ ...f, items: [...f.items, { description: '', quantity: 1, unit_price: '', amount: '' }] }))}
                    className="text-xs text-brand-600 dark:text-brand-400 hover:underline">
                    + Add Item
                  </button>
                </div>
                <div className="space-y-2">
                  {form.items.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <input placeholder="Description" value={item.description}
                        onChange={e => updateItemCalc(idx, 'description', e.target.value)}
                        className="input col-span-5 text-xs py-2" required />
                      <input type="number" placeholder="Qty" value={item.quantity}
                        onChange={e => updateItemCalc(idx, 'quantity', e.target.value)}
                        className="input col-span-2 text-xs py-2" min={1} required />
                      <input type="number" placeholder="Price" value={item.unit_price} step="0.01"
                        onChange={e => updateItemCalc(idx, 'unit_price', e.target.value)}
                        className="input col-span-2 text-xs py-2" required />
                      <div className="col-span-2 text-sm font-semibold text-gray-900 dark:text-white text-center">
                        ₹{parseFloat(item.amount || 0).toFixed(2)}
                      </div>
                      {form.items.length > 1 && (
                        <button type="button"
                          onClick={() => setForm(f => ({ ...f, items: f.items.filter((_, i) => i !== idx) }))}
                          className="col-span-1 text-red-500 hover:text-red-700">
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tax (₹)</label>
                  <input type="number" value={form.tax} step="0.01" min="0"
                    onChange={e => setForm(f => ({ ...f, tax: e.target.value }))} className="input" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Discount (₹)</label>
                  <input type="number" value={form.discount} step="0.01" min="0"
                    onChange={e => setForm(f => ({ ...f, discount: e.target.value }))} className="input" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
                <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  rows={2} className="input resize-none" placeholder="Optional billing notes..." />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-white/5">
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Total:{' '}
                  <span className="font-bold text-gray-900 dark:text-white text-base">
                    ₹{(
                      form.items.reduce((a, it) => a + (parseFloat(it.amount) || 0), 0) +
                      (parseFloat(form.tax) || 0) -
                      (parseFloat(form.discount) || 0)
                    ).toFixed(2)}
                  </span>
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setShowCreateModal(false)} className="btn-ghost btn-md">
                    Cancel
                  </button>
                  <button type="submit" disabled={createMutation.isPending} className="btn-primary btn-md">
                    {createMutation.isPending ? 'Creating...' : 'Create Bill'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
        </Portal>
      )}

      {/* View Bill Modal */}
      {viewBill && (
        <Portal>
        <div className="modal-overlay" onClick={() => setViewBill(null)}>
          <div className="modal-panel max-w-lg w-full" onClick={e => e.stopPropagation()}>
            <button onClick={() => setViewBill(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:hover:bg-white/5">
              <X size={18} />
            </button>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-brand-50 dark:bg-brand-500/10 flex items-center justify-center">
                <FileText size={20} className="text-brand-600 dark:text-brand-400" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  #BILL-{String(viewBill.id).padStart(6, '0')}
                </h2>
                <p className="text-xs text-gray-500">{new Date(viewBill.created_at).toLocaleString()}</p>
              </div>
              <div className="ml-auto">{statusBadge(viewBill.status)}</div>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Patient ID</span>
                <span className="font-medium text-gray-900 dark:text-white">#{viewBill.patient_id}</span>
              </div>
              {viewBill.appointment_id && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Appointment</span>
                  <span className="font-medium text-gray-900 dark:text-white">#{viewBill.appointment_id}</span>
                </div>
              )}
              <div className="divider" />
              <div className="space-y-2">
                {(viewBill.items || []).map((item, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">
                      {item.description} × {item.quantity}
                    </span>
                    <span className="font-medium text-gray-900 dark:text-white">₹{Number(item.amount).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="divider" />
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-gray-500">
                  <span>Subtotal</span><span>₹{Number(viewBill.subtotal).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>Tax</span><span>₹{Number(viewBill.tax).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>Discount</span><span>-₹{Number(viewBill.discount).toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-gray-900 dark:text-white text-base">
                  <span>Total</span><span>₹{Number(viewBill.total).toFixed(2)}</span>
                </div>
              </div>
              {viewBill.notes && (
                <div className="bg-gray-50 dark:bg-white/5 rounded-xl p-3 text-sm text-gray-600 dark:text-gray-400">
                  {viewBill.notes}
                </div>
              )}
            </div>
          </div>
        </div>
        </Portal>
      )}
    </div>


  );
}
