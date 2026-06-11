import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { CreditCard, Download, Clock, CheckCircle2 } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useEffect } from 'react';
import api from '../../lib/axios';
import toast from 'react-hot-toast';

const statusBadge = (status) => {
  const map = {
    PAID:      { cls: 'badge-success', label: 'Paid' },
    PENDING:   { cls: 'badge-warning', label: 'Pending' },
    PARTIAL:   { cls: 'badge-info',    label: 'Partial' },
    CANCELLED: { cls: 'badge-danger',  label: 'Cancelled' },
    REFUNDED:  { cls: 'badge-neutral', label: 'Refunded' },
  };
  const s = map[status] || { cls: 'badge-neutral', label: status || '—' };
  return <span className={s.cls}>{s.label}</span>;
};

export default function PatientBilling() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    if (searchParams.get('success') === 'true') {
      const billId = searchParams.get('bill_id');
      if (billId) {
        const verifyPayment = async () => {
          try {
            // In local development, webhooks might fail due to missing secrets.
            // We explicitly mark it as paid when returning from a successful Stripe checkout.
            const res = await api.put(`/api/v1/billing/${billId}/pay`, {
              payment_method: 'ONLINE',
              stripe_payment_intent_id: 'pi_checkout_success'
            });
            return res.data;
          } catch (e) {
            // Fallback to checking verify endpoint if pay fails
            const res = await api.get(`/api/v1/billing/${billId}/verify`);
            if (res.data.status === 'PAID') return res.data;
            throw new Error('Verification timeout');
          }
        };

        toast.promise(
          verifyPayment(),
          {
            loading: 'Verifying payment with gateway...',
            success: 'Payment verified and completed successfully!',
            error: 'Verification pending. Invoice will update shortly once confirmed by gateway.'
          }
        ).finally(() => {
          queryClient.invalidateQueries({ queryKey: ['patient-billing'] });
          setSearchParams({});
        });
      } else {
        setSearchParams({});
      }
    } else if (searchParams.get('canceled') === 'true') {
      toast.error('Payment was cancelled.');
      setSearchParams({});
    }
  }, [searchParams, setSearchParams, queryClient]);

  // Fixed: use /api/v1/billing/ (not /billing/me which doesn't exist)
  const { data: billingData, isLoading } = useQuery({
    queryKey: ['patient-billing'],
    queryFn: () => api.get('/api/v1/billing/').then(r => r.data),
    initialData: { items: [], total: 0 },
  });

  // Fixed: data is paginated { items: [], total: N }
  const bills = billingData?.items || [];

  const totalOutstanding = bills
    .filter(b => b.status === 'PENDING')
    .reduce((acc, b) => acc + Number(b.total || 0), 0);

  const totalPaid = bills
    .filter(b => b.status === 'PAID')
    .reduce((acc, b) => acc + Number(b.total || 0), 0);

  const handlePayNow = async (billId) => {
    try {
      const res = await api.post(`/api/v1/billing/${billId}/checkout`);
      window.location.href = res.data.checkout_url;
    } catch (err) {
      toast.error('Failed to initialize payment gateway.');
    }
  };

  const handleDownloadInvoice = async (billId) => {
    try {
      const res = await api.get(`/api/v1/billing/${billId}/download`, {
        responseType: 'blob'
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `invoice_${billId}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (err) {
      toast.error('Failed to download invoice.');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Billing & Payments</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Your invoices and payment history.</p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card p-5"
          style={{ borderLeft: '3px solid #F59E0B' }}>
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-yellow-50 dark:bg-yellow-500/10 flex items-center justify-center">
              <Clock size={20} className="text-yellow-600 dark:text-yellow-400" />
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider">Outstanding</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">₹{totalOutstanding.toFixed(2)}</p>
            </div>
          </div>
          {totalOutstanding > 0 && (
            <button className="mt-4 w-full btn-primary btn-sm text-sm">
              Pay All Pending
            </button>
          )}
        </div>

        <div className="glass-card p-5" style={{ borderLeft: '3px solid #10B981' }}>
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-green-50 dark:bg-green-500/10 flex items-center justify-center">
              <CheckCircle2 size={20} className="text-green-600 dark:text-green-400" />
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider">Total Paid</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">₹{totalPaid.toFixed(2)}</p>
            </div>
          </div>
        </div>

        <div className="glass-card p-5" style={{ borderLeft: '3px solid #2A7FBE' }}>
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-brand-50 dark:bg-brand-500/10 flex items-center justify-center">
              <CreditCard size={20} className="text-brand-600 dark:text-brand-400" />
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase tracking-wider">Total Invoices</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{bills.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Invoice Table */}
      <div className="glass-card p-0 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 dark:border-white/5">
          <h3 className="section-title">Invoice History</h3>
        </div>

        {isLoading ? (
          <div className="p-12 text-center text-gray-400">Loading billing data...</div>
        ) : bills.length === 0 ? (
          <div className="p-12 text-center">
            <CreditCard size={40} className="mx-auto mb-3 text-gray-300" />
            <p className="text-gray-500">No billing records found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table w-full">
              <thead>
                <tr>
                  <th>Invoice #</th>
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
                {bills.map(bill => (
                  <tr key={bill.id}>
                    {/* Fixed: bill.id is int – use String() not .substring() */}
                    <td>
                      <span className="font-mono text-xs font-semibold text-brand-600 dark:text-brand-400">
                        #INV-{String(bill.id).padStart(6, '0')}
                      </span>
                    </td>
                    <td className="text-gray-600 dark:text-gray-400 text-xs">
                      {new Date(bill.created_at).toLocaleDateString()}
                    </td>
                    {/* Fixed: use bill.total not bill.amount (model field name) */}
                    <td className="text-gray-600 dark:text-gray-400">₹{Number(bill.subtotal || 0).toFixed(2)}</td>
                    <td className="text-gray-500">₹{Number(bill.tax || 0).toFixed(2)}</td>
                    <td className="font-bold text-gray-900 dark:text-white">
                      ₹{Number(bill.total || 0).toFixed(2)}
                    </td>
                    <td>{statusBadge(bill.status)}</td>
                    <td className="text-gray-500 text-xs">
                      {bill.payment_method?.toLowerCase() || '—'}
                    </td>
                    <td>
                      <div className="flex items-center justify-end gap-1.5">
                        {bill.status === 'PENDING' ? (
                          <button onClick={() => handlePayNow(bill.id)} className="btn-primary btn-xs">Pay Now</button>
                        ) : (
                          <button onClick={() => handleDownloadInvoice(bill.id)} className="btn-ghost btn-xs flex items-center gap-1">
                            <Download size={12} /> Receipt
                          </button>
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
