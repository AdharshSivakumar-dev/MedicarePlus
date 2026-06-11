import { useQuery } from '@tanstack/react-query';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, LineChart, Line, Legend
} from 'recharts';
import { Download, TrendingUp, Users, DollarSign, Calendar, BarChart3, Activity } from 'lucide-react';
import api from '../../lib/axios';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const DEMO_COLORS = ['#2A7FBE', '#00C9C8', '#8B5CF6', '#F59E0B', '#10B981'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function AdminReports() {
  const { data: demoData } = useQuery({
    queryKey: ['admin-analytics-demographics'],
    queryFn: () => api.get('/api/v1/admin/analytics/demographics').then(r => r.data),
    initialData: [],
  });

  const { data: revData } = useQuery({
    queryKey: ['admin-analytics-revenue'],
    queryFn: () => api.get('/api/v1/admin/analytics/revenue-by-month').then(r => r.data),
    initialData: { data: [] },
  });

  const { data: apptData } = useQuery({
    queryKey: ['admin-analytics-appointments'],
    queryFn: () => api.get('/api/v1/admin/analytics/appointments-by-month').then(r => r.data),
    initialData: { data: [] },
  });

  const { data: deptData } = useQuery({
    queryKey: ['admin-analytics-dept'],
    queryFn: () => api.get('/api/v1/admin/analytics/department-stats').then(r => r.data),
    initialData: [],
  });

  const { data: dashData } = useQuery({
    queryKey: ['adminDashboardReport'],
    queryFn: () => api.get('/api/v1/admin/dashboard').then(r => r.data),
  });

  const patientDemoData = Array.isArray(demoData) ? demoData : [];
  const revenueChartData = (revData?.data || []).map(d => ({
    month: MONTHS[(d.month || 1) - 1],
    revenue: Number(d.total || 0),
  }));
  const apptChartData = (apptData?.data || []).map(d => ({
    month: MONTHS[(d.month || 1) - 1],
    count: d.count,
  }));

  // Merge revenue + appointments by month
  const combinedData = MONTHS.map((m) => {
    const rev = revenueChartData.find(d => d.month === m);
    const appt = apptChartData.find(d => d.month === m);
    return { month: m, revenue: rev?.revenue || 0, appointments: appt?.count || 0 };
  });

  const handleExportPDF = () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const brand = '#2A7FBE';
    const pageW = doc.internal.pageSize.getWidth();
    const now = new Date();

    // ── Cover Header ──────────────────────────────────────────────────────────
    doc.setFillColor(42, 127, 190);
    doc.rect(0, 0, pageW, 40, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('MediCare Plus', 15, 18);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text('Hospital Analytics & Reports', 15, 28);
    doc.setFontSize(9);
    doc.text(`Generated: ${now.toLocaleString()}`, pageW - 15, 28, { align: 'right' });

    // ── KPI Summary ───────────────────────────────────────────────────────────
    doc.setTextColor(30, 30, 30);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text('Executive Summary', 15, 55);
    doc.setDrawColor(42, 127, 190);
    doc.setLineWidth(0.5);
    doc.line(15, 58, pageW - 15, 58);

    const kpis = [
      ['Total Patients', dashData?.total_patients ?? 'N/A'],
      ['Total Doctors', dashData?.total_doctors ?? 'N/A'],
      ['Total Appointments', dashData?.total_appointments ?? 'N/A'],
      ['Total Departments', dashData?.total_departments ?? 'N/A'],
      ['Total Revenue (Paid)', dashData?.total_revenue ? `₹${Number(dashData.total_revenue).toLocaleString()}` : '₹0'],
      ['Pending Revenue', dashData?.pending_revenue ? `₹${Number(dashData.pending_revenue).toLocaleString()}` : '₹0'],
      ['Available Beds', dashData?.available_beds ?? 'N/A'],
      ['Occupied Beds', dashData?.occupied_beds ?? 'N/A'],
    ];

    autoTable(doc, {
      startY: 62,
      head: [['Metric', 'Value']],
      body: kpis,
      theme: 'striped',
      headStyles: { fillColor: [42, 127, 190], textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [245, 249, 252] },
      margin: { left: 15, right: 15 },
    });

    // ── Monthly Revenue Table ─────────────────────────────────────────────────
    doc.addPage();
    doc.setFillColor(42, 127, 190);
    doc.rect(0, 0, pageW, 20, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Monthly Revenue & Appointments', 15, 13);

    doc.setTextColor(30, 30, 30);
    doc.setFontSize(13);
    doc.text('Revenue by Month', 15, 32);

    autoTable(doc, {
      startY: 36,
      head: [['Month', 'Revenue (₹)', 'Appointments']],
      body: combinedData.map(d => [d.month, `₹${d.revenue.toLocaleString()}`, d.appointments]),
      theme: 'striped',
      headStyles: { fillColor: [42, 127, 190], textColor: 255 },
      alternateRowStyles: { fillColor: [245, 249, 252] },
      margin: { left: 15, right: 15 },
    });

    // ── Patient Demographics ──────────────────────────────────────────────────
    if (patientDemoData.length > 0) {
      const afterRevY = doc.lastAutoTable?.finalY || 100;
      doc.setFontSize(13);
      doc.setFont('helvetica', 'bold');
      doc.text('Patient Demographics', 15, afterRevY + 12);

      autoTable(doc, {
        startY: afterRevY + 16,
        head: [['Category', 'Count', '% Share']],
        body: patientDemoData.map(d => {
          const total = patientDemoData.reduce((a, c) => a + c.value, 0);
          return [d.name, d.value, `${((d.value / total) * 100).toFixed(1)}%`];
        }),
        theme: 'striped',
        headStyles: { fillColor: [0, 201, 200], textColor: 255 },
        alternateRowStyles: { fillColor: [240, 253, 253] },
        margin: { left: 15, right: 15 },
      });
    }

    // ── Department Stats ──────────────────────────────────────────────────────
    if (Array.isArray(deptData) && deptData.length > 0) {
      doc.addPage();
      doc.setFillColor(42, 127, 190);
      doc.rect(0, 0, pageW, 20, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Department Performance', 15, 13);

      doc.setTextColor(30, 30, 30);
      doc.setFontSize(13);
      doc.text('Appointments by Department', 15, 32);

      autoTable(doc, {
        startY: 36,
        head: [['Department', 'Appointment Count']],
        body: (deptData || []).map(d => [d.department, d.count]),
        theme: 'striped',
        headStyles: { fillColor: [42, 127, 190], textColor: 255 },
        alternateRowStyles: { fillColor: [245, 249, 252] },
        margin: { left: 15, right: 15 },
      });
    }

    // ── Footer ────────────────────────────────────────────────────────────────
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text(
        `MediCare Plus – Confidential | Page ${i} of ${pageCount}`,
        pageW / 2, doc.internal.pageSize.getHeight() - 8,
        { align: 'center' }
      );
    }

    doc.save(`MediCarePlus_Report_${now.toISOString().split('T')[0]}.pdf`);
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="page-header">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Analytics & Reports</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">System metrics, demographics, and financial trends.</p>
        </div>
        <button onClick={handleExportPDF}
          className="btn-primary btn-md flex items-center gap-2">
          <Download size={16} /> Export PDF
        </button>
      </div>

      {/* KPI Summary Row */}
      {dashData && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Patients', value: dashData.total_patients, icon: Users, color: '#2A7FBE' },
            { label: 'Doctors', value: dashData.total_doctors, icon: Activity, color: '#00C9C8' },
            { label: 'Appointments', value: dashData.total_appointments, icon: Calendar, color: '#8B5CF6' },
            { label: 'Revenue', value: `₹${Number(dashData.total_revenue || 0).toLocaleString()}`, icon: DollarSign, color: '#10B981' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="glass-card p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: `${color}18` }}>
                <Icon size={20} style={{ color }} />
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wider">{label}</p>
                <p className="text-lg font-bold text-gray-900 dark:text-white">{value}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Combined Revenue + Appointments Chart */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="section-title">Revenue & Appointments Trend</h3>
            <p className="text-xs text-gray-500 mt-0.5">{new Date().getFullYear()} — monthly breakdown</p>
          </div>
          <span className="badge-brand flex items-center gap-1"><TrendingUp size={12} /> Live</span>
        </div>
        {combinedData.every(d => d.revenue === 0 && d.appointments === 0) ? (
          <div className="h-64 flex items-center justify-center text-gray-400 text-sm">No data yet.</div>
        ) : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={combinedData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(0,0,0,0.06)" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94A3B8' }} />
                <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#94A3B8' }}
                  tickFormatter={(v) => `₹${v >= 1000 ? `${(v/1000).toFixed(0)}k` : v}`} />
                <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false}
                  tick={{ fontSize: 12, fill: '#94A3B8' }} />
                <Tooltip
                  contentStyle={{ borderRadius: '12px', border: '1px solid rgba(0,0,0,0.08)', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
                  formatter={(v, name) => [name === 'revenue' ? `₹${v.toLocaleString()}` : v, name === 'revenue' ? 'Revenue' : 'Appointments']}
                />
                <Legend formatter={(v) => v === 'revenue' ? 'Revenue' : 'Appointments'} />
                <Line yAxisId="left" type="monotone" dataKey="revenue" stroke="#2A7FBE" strokeWidth={2.5}
                  dot={{ fill: '#2A7FBE', r: 4 }} activeDot={{ r: 6 }} />
                <Line yAxisId="right" type="monotone" dataKey="appointments" stroke="#00C9C8" strokeWidth={2.5}
                  dot={{ fill: '#00C9C8', r: 4 }} activeDot={{ r: 6 }} strokeDasharray="5 3" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Bottom Row: Demographics + Department Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Demographics */}
        <div className="glass-card p-6">
          <h3 className="section-title mb-1">Patient Demographics</h3>
          <p className="text-xs text-gray-500 mb-5">Gender distribution</p>
          {patientDemoData.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-gray-400 text-sm">No data</div>
          ) : (
            <>
              <div className="h-40">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={patientDemoData} cx="50%" cy="50%" innerRadius={45} outerRadius={65}
                      paddingAngle={4} dataKey="value" label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                      labelLine={false}>
                      {patientDemoData.map((_, i) => (
                        <Cell key={i} fill={DEMO_COLORS[i % DEMO_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid rgba(0,0,0,0.08)' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 mt-4">
                {patientDemoData.map((item, i) => {
                  const total = patientDemoData.reduce((a, c) => a + c.value, 0);
                  return (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full" style={{ background: DEMO_COLORS[i % DEMO_COLORS.length] }} />
                        <span className="text-gray-600 dark:text-gray-400">{item.name}</span>
                      </div>
                      <span className="font-semibold text-gray-900 dark:text-white">
                        {item.value} ({((item.value / total) * 100).toFixed(1)}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Department Stats */}
        <div className="glass-card p-6">
          <h3 className="section-title mb-1">Department Appointments</h3>
          <p className="text-xs text-gray-500 mb-5">All-time totals</p>
          {!deptData || (Array.isArray(deptData) && deptData.length === 0) ? (
            <div className="h-56 flex items-center justify-center text-gray-400 text-sm">No data</div>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={Array.isArray(deptData) ? deptData : []} layout="vertical" barSize={16}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(0,0,0,0.06)" />
                  <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                  <YAxis type="category" dataKey="department" axisLine={false} tickLine={false}
                    tick={{ fontSize: 11, fill: '#64748B' }} width={100} />
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid rgba(0,0,0,0.08)' }} />
                  <Bar dataKey="count" fill="#00C9C8" radius={[0, 6, 6, 0]} name="Appointments" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
