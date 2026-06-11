import { useQuery } from '@tanstack/react-query';
import { Users, Calendar, Clock, CheckCircle } from 'lucide-react';
import api from '../../lib/axios';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  // 1. Fetch Doctor Profile
  const { data: profile } = useQuery({
    queryKey: ['doctor-profile'],
    queryFn: () => api.get('/api/v1/doctors/profile').then(res => res.data),
  });

  // 2. Fetch Doctor Appointments
  const { data: apptsData, isLoading } = useQuery({
    queryKey: ['doctor-appointments'],
    queryFn: () => api.get('/api/v1/appointments/').then(res => res.data),
    initialData: { items: [] }
  });

  const appointments = apptsData?.items || [];

  // Compute stats
  const todayStr = new Date().toDateString();
  const todayAppts = appointments.filter(a => new Date(a.appointment_date).toDateString() === todayStr);
  const pendingAppts = appointments.filter(a => a.status === 'pending');
  const completedAppts = appointments.filter(a => a.status === 'completed');
  
  // Get unique patient IDs
  const uniquePatients = new Set(appointments.map(a => a.patient_id)).size;

  const stats = [
    { label: 'Appointments Today', value: todayAppts.length.toString(), icon: Calendar, color: 'text-primary-500', bg: 'bg-primary-100 dark:bg-primary-900/30' },
    { label: 'Total Patients', value: uniquePatients.toString(), icon: Users, color: 'text-accent-500', bg: 'bg-accent-100 dark:bg-accent-900/30' },
    { label: 'Pending Consults', value: pendingAppts.length.toString(), icon: Clock, color: 'text-yellow-500', bg: 'bg-yellow-100 dark:bg-yellow-900/30' },
    { label: 'Completed Consults', value: completedAppts.length.toString(), icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-100 dark:bg-green-900/30' },
  ];

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            {profile ? `Dr. ${profile.full_name}` : 'Welcome, Doctor'}
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Here is your daily medical summary.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="glass-card p-6 flex items-center gap-4">
            <div className={`w-14 h-14 rounded-full flex items-center justify-center ${stat.bg} ${stat.color}`}>
              <stat.icon size={24} />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-500 dark:text-gray-400">{stat.label}</p>
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{stat.value}</h3>
            </div>
          </div>
        ))}
      </div>

      <Card>
        <h3 className="section-title mb-6">Your Consultation Schedule</h3>
        {isLoading ? (
          <div className="p-8 text-center text-gray-500">Loading your schedule...</div>
        ) : appointments.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No appointments scheduled.</div>
        ) : (
          <div className="overflow-x-auto w-full border border-gray-200 dark:border-white/10 rounded-2xl">
            <table className="data-table w-full text-left border-collapse">
              <thead>
                <tr>
                  <th className="bg-surface-secondary dark:bg-dark-surface p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-white/10">Date & Time</th>
                  <th className="bg-surface-secondary dark:bg-dark-surface p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-white/10">Patient Name</th>
                  <th className="bg-surface-secondary dark:bg-dark-surface p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-white/10">Type</th>
                  <th className="bg-surface-secondary dark:bg-dark-surface p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-white/10">Status</th>
                  <th className="bg-surface-secondary dark:bg-dark-surface p-4 text-sm font-semibold text-gray-600 dark:text-gray-300 border-b border-gray-200 dark:border-white/10">Action</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((appt) => (
                  <tr key={appt.id} className="hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors group">
                    <td className="p-4 border-b border-gray-100 dark:border-white/5 text-gray-800 dark:text-gray-200 text-sm font-semibold">
                      {new Date(appt.appointment_date).toLocaleDateString()} at {appt.appointment_time}
                    </td>
                    <td className="p-4 border-b border-gray-100 dark:border-white/5 text-gray-800 dark:text-gray-200 text-sm">
                      {appt.patient?.full_name || 'Unknown'}
                    </td>
                    <td className="p-4 border-b border-gray-100 dark:border-white/5 text-gray-800 dark:text-gray-200 text-sm">
                      <Badge variant={appt.appointment_type === 'online' ? 'info' : 'neutral'}>
                        {appt.appointment_type}
                      </Badge>
                    </td>
                    <td className="p-4 border-b border-gray-100 dark:border-white/5 text-gray-800 dark:text-gray-200 text-sm">
                      <Badge variant={
                        appt.status === 'pending' ? 'warning' :
                        appt.status === 'confirmed' ? 'primary' :
                        appt.status === 'completed' ? 'success' : 'danger'
                      }>
                        {appt.status}
                      </Badge>
                    </td>
                    <td className="p-4 border-b border-gray-100 dark:border-white/5 text-gray-800 dark:text-gray-200 text-sm">
                      <div className="flex gap-2 items-center">
                        {appt.appointment_type === 'online' && appt.status === 'confirmed' && (
                          <Link to={`/telemedicine/${appt.id}`} className="text-purple-600 hover:text-purple-800 font-semibold bg-purple-50 px-2 py-1 rounded">
                            Join Call
                          </Link>
                        )}
                        <Link to="/doctor/consultations" className="text-brand-600 hover:text-brand-800 font-medium bg-brand-50 px-2 py-1 rounded">
                          Manage
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
