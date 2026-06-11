import { useQuery } from '@tanstack/react-query';
import {
  Users, Stethoscope, Calendar, DollarSign, Bed, Building2,
  TrendingUp, Activity, Clock, CheckCircle2, XCircle, AlertCircle
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import api from '../../lib/axios';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const STATUS_COLORS = {
  PENDING: '#F59E0B', CONFIRMED: '#2A7FBE', COMPLETED: '#10B981',
  CANCELLED: '#EF4444', RESCHEDULED: '#8B5CF6', NO_SHOW: '#6B7280'
};

export default function AdminDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['adminDashboard'],
    queryFn: () => api.get('/api/v1/admin/dashboard').then(r => r.data),
  });

  const { data: revenueData } = useQuery({
    queryKey: ['revenueChart'],
    queryFn: () => api.get('/api/v1/admin/analytics/revenue-by-month').then(r => r.data),
  });

  const { data: deptData } = useQuery({
    queryKey: ['deptStats'],
    queryFn: () => api.get('/api/v1/admin/analytics/department-stats').then(r => r.data),
  });

  const chartRevenue = (revenueData?.data || []).map(d => ({
    month: MONTHS[(d.month || 1) - 1],
    revenue: d.total
  }));

  const statusPieData = Object.entries(data?.appointment_status_breakdown || {})
    .filter(([, v]) => v > 0)
    .map(([k, v]) => ({ name: k, value: v, color: STATUS_COLORS[k] || '#94A3B8' }));

  const kpis = [
    {
      label: 'Total Patients', value: data?.total_patients ?? '—',
      icon: Users, color: '#2A7FBE', bg: 'bg-blue-50 dark:bg-blue-500/10', border: 'border-blue-100 dark:border-blue-500/20'
    },
    {
      label: 'Total Doctors', value: data?.total_doctors ?? '—',
      icon: Stethoscope, color: '#00C9C8', bg: 'bg-teal-50 dark:bg-teal-500/10', border: 'border-teal-100 dark:border-teal-500/20'
    },
    {
      label: "Today's Appointments", value: data?.appointments_today ?? '—',
      icon: Calendar, color: '#8B5CF6', bg: 'bg-purple-50 dark:bg-purple-500/10', border: 'border-purple-100 dark:border-purple-500/20'
    },
    {
      label: 'Total Revenue', value: data ? `₹${Number(data.total_revenue || 0).toLocaleString()}` : '—',
      icon: DollarSign, color: '#10B981', bg: 'bg-green-50 dark:bg-green-500/10', border: 'border-green-100 dark:border-green-500/20'
    },
    {
      label: 'Total Departments', value: data?.total_departments ?? '—',
      icon: Building2, color: '#F59E0B', bg: 'bg-yellow-50 dark:bg-yellow-500/10', border: 'border-yellow-100 dark:border-yellow-500/20'
    },
    {
      label: 'Available Beds', value: data ? `${data.available_beds ?? 0}/${data.total_beds ?? 0}` : '—',
      icon: Bed, color: '#EF4444', bg: 'bg-red-50 dark:bg-red-500/10', border: 'border-red-100 dark:border-red-500/20'
    },
    {
      label: 'Pending Appointments', value: data?.pending_appointments ?? '—',
      icon: Clock, color: '#F59E0B', bg: 'bg-orange-50 dark:bg-orange-500/10', border: 'border-orange-100 dark:border-orange-500/20'
    },
    {
      label: 'Pending Revenue', value: data ? `₹${Number(data.pending_revenue || 0).toLocaleString()}` : '—',
      icon: AlertCircle, color: '#EF4444', bg: 'bg-red-50 dark:bg-red-500/10', border: 'border-red-100 dark:border-red-500/20'
    },
  ];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="page-header">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Admin Overview</h1>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="glass-card p-5 h-28 shimmer rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Page Header */}
      <div className="page-header">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Admin Overview</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">
            Hospital analytics and key performance metrics.
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
          <Activity size={16} className="text-brand-500" />
          Live data
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, i) => {
          const Icon = kpi.icon;
          return (
            <div key={i} className="glass-card p-5 flex items-center gap-4 hover:shadow-glass-hover transition-all duration-300 hover:-translate-y-0.5">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${kpi.bg} border ${kpi.border} flex-shrink-0`}>
                <Icon size={22} style={{ color: kpi.color }} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider truncate">{kpi.label}</p>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">{kpi.value}</h3>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Revenue Chart */}
        <div className="lg:col-span-2 glass-card p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="section-title">Monthly Revenue</h3>
              <p className="text-xs text-gray-500 mt-0.5">{new Date().getFullYear()} fiscal year</p>
            </div>
            <span className="badge-success flex items-center gap-1">
              <TrendingUp size={12} /> Tracking
            </span>
          </div>
          {chartRevenue.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-gray-400 text-sm">
              No revenue data yet
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartRevenue} barSize={28}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.06)" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94A3B8' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94A3B8' }}
                    tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} />
                  <Tooltip
                    formatter={(v) => [`₹${v.toLocaleString()}`, 'Revenue']}
                    contentStyle={{ borderRadius: '12px', border: '1px solid rgba(0,0,0,0.08)', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                  />
                  <Bar dataKey="revenue" fill="#2A7FBE" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Appointment Status Pie */}
        <div className="glass-card p-6">
          <h3 className="section-title mb-1">Appointment Status</h3>
          <p className="text-xs text-gray-500 mb-4">All-time breakdown</p>
          {statusPieData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-gray-400 text-sm">No data</div>
          ) : (
            <>
              <div className="h-40">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusPieData} cx="50%" cy="50%" innerRadius={40} outerRadius={65}
                      paddingAngle={3} dataKey="value">
                      {statusPieData.map((entry, index) => (
                        <Cell key={index} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v, n) => [v, n]} contentStyle={{ borderRadius: '12px', border: '1px solid rgba(0,0,0,0.08)' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 mt-2">
                {statusPieData.map((item, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                      <span className="text-gray-600 dark:text-gray-400 capitalize">{item.name.toLowerCase()}</span>
                    </div>
                    <span className="font-semibold text-gray-900 dark:text-white">{item.value}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Department Stats */}
      {deptData && deptData.length > 0 && (
        <div className="glass-card p-6">
          <h3 className="section-title mb-6">Department Performance</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptData} layout="vertical" barSize={18}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(0,0,0,0.06)" />
                <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94A3B8' }} />
                <YAxis type="category" dataKey="department" axisLine={false} tickLine={false}
                  tick={{ fontSize: 12, fill: '#64748B' }} width={120} />
                <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid rgba(0,0,0,0.08)' }} />
                <Bar dataKey="count" fill="#00C9C8" radius={[0, 6, 6, 0]} name="Appointments" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
