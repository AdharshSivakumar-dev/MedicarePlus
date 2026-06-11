import { useState, useEffect } from 'react';
import { Calendar, Clock, Activity, FileText, ChevronRight, Video } from 'lucide-react';
import { Link } from 'react-router-dom';
import Button from '../../components/ui/Button';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';

export default function Dashboard() {
  const { token, user } = useAuth();
  const [patientData, setPatientData] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [metrics, setMetrics] = useState([]);
  const [labTests, setLabTests] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const [profileRes, apptRes, healthRes, labRes, prescRes] = await Promise.all([
          axios.get('http://localhost:8000/api/v1/patients/profile', { headers }),
          axios.get('http://localhost:8000/api/v1/appointments/', { headers }).catch(() => ({ data: { items: [] } })),
          axios.get('http://localhost:8000/api/v1/health-tracker/', { headers }).catch(() => ({ data: { items: [] } })),
          axios.get('http://localhost:8000/api/v1/lab-tests/', { headers }).catch(() => ({ data: { items: [] } })),
          axios.get('http://localhost:8000/api/v1/prescriptions/', { headers }).catch(() => ({ data: { items: [] } }))
        ]);
        setPatientData(profileRes.data);
        setAppointments(apptRes.data.items || []);
        setMetrics(healthRes.data.items || []);
        setLabTests(labRes.data.items || []);
        setPrescriptions(prescRes.data.items || []);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };
    if (token) fetchData();
  }, [token]);

  if (loading) return <div className="p-8 text-center text-gray-500">Loading your dashboard...</div>;

  const nextAppointment = appointments.length > 0 ? {
    doctor: appointments[0]?.doctor?.full_name || "Dr. Sarah Jenkins",
    specialty: appointments[0]?.doctor?.specialization || "Cardiology",
    date: appointments[0]?.appointment_date ? `${new Date(appointments[0].appointment_date).toLocaleDateString()} at ${appointments[0].appointment_time || ''}` : "Today, 2:30 PM",
    type: appointments[0]?.appointment_type || "ONLINE"
  } : {
    doctor: "No Upcoming Appointments",
    specialty: "-",
    date: "-",
    type: "-"
  };

  const recentMetric = metrics.length > 0 ? metrics[0] : null;
  const recentHealthMetrics = recentMetric ? [
    { label: 'Heart Rate', value: `${recentMetric.heart_rate_bpm || '--'} bpm`, status: 'normal' },
    { label: 'Blood Pressure', value: `${recentMetric.blood_pressure_systolic || '--'}/${recentMetric.blood_pressure_diastolic || '--'}`, status: 'normal' },
    { label: 'Temperature', value: `${recentMetric.temperature_celsius || '--'} °C`, status: 'normal' },
  ] : [];

  const activeMeds = prescriptions.flatMap(p => p.medications || []).slice(0, 3);
  const newLabResults = labTests.filter(l => l.status === 'COMPLETED').length;

  return (
    <div className="space-y-6">
      <div className="page-header">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Good afternoon, {patientData?.full_name?.split(' ')[0] || user?.email?.split('@')[0]}</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Here's your health overview for today.</p>
        </div>
        <Link to="/patient/appointments/book">
          <Button leftIcon={<Calendar size={18} />}>Book Appointment</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Next Appointment Card */}
        <div className="col-span-1 md:col-span-2 gradient-card relative overflow-hidden">
          <div className="gradient-card-inner p-6">
            <div className="flex items-center gap-3 text-primary-600 dark:text-primary-400 mb-4 font-semibold">
              <Clock size={20} />
              <span>Next Appointment</span>
            </div>
            
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                  <img src={`https://ui-avatars.com/api/?name=${nextAppointment.doctor.replace(' ', '+')}&background=AEC6CF&color=fff`} alt="Dr" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">{nextAppointment.doctor}</h3>
                  <p className="text-gray-500 dark:text-gray-400">{nextAppointment.specialty}</p>
                  <div className="flex items-center gap-2 mt-2 text-sm text-gray-600 dark:text-gray-300">
                    <Calendar size={14} />
                    <span>{nextAppointment.date}</span>
                    <span className="badge badge-info ml-2">{nextAppointment.type}</span>
                  </div>
                </div>
              </div>
              
              {nextAppointment.type === 'ONLINE' && appointments[0]?.id && (
                <Link to={`/telemedicine/${appointments[0].id}`}>
                  <Button variant="secondary" leftIcon={<Video size={18} />}>
                    Join Call
                  </Button>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="glass-card p-6 flex flex-col justify-center items-center text-center">
          <div className="w-16 h-16 rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 flex items-center justify-center mb-4">
            <FileText size={28} />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{newLabResults}</h3>
          <p className="text-gray-500 dark:text-gray-400 font-medium">New Lab Results</p>
          <Link to="/patient/records" className="w-full mt-4">
            <Button variant="ghost" className="w-full" rightIcon={<ChevronRight size={16} />}>
              View Reports
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Health Tracker Summary */}
        <div className="glass-card p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="section-title flex items-center gap-2">
              <Activity className="text-primary-500" />
              Recent Vitals
            </h3>
            <Link to="/patient/health-tracker" className="text-sm text-primary-600 dark:text-primary-400 font-medium hover:underline">
              View details
            </Link>
          </div>
          
          <div className="space-y-4">
            {recentHealthMetrics.length > 0 ? recentHealthMetrics.map((metric, idx) => (
              <div key={idx} className="flex justify-between items-center p-3 rounded-xl bg-surface-secondary dark:bg-dark-surface2">
                <span className="text-gray-600 dark:text-gray-300 font-medium">{metric.label}</span>
                <div className="flex items-center gap-3">
                  <span className="text-lg font-bold text-gray-900 dark:text-white">{metric.value}</span>
                  <span className="w-2 h-2 rounded-full bg-green-500"></span>
                </div>
              </div>
            )) : (
              <p className="text-gray-500 text-center py-4">No recent vitals logged.</p>
            )}
          </div>
        </div>

        {/* Prescriptions/Medications */}
        <div className="glass-card p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="section-title">Active Medications</h3>
          </div>
          <div className="space-y-4 py-2">
            {activeMeds.length > 0 ? activeMeds.map((med, idx) => (
              <div key={idx} className="flex justify-between items-center p-3 rounded-xl bg-surface-secondary dark:bg-dark-surface2">
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">{med.medicine_name || med.name}</p>
                  <p className="text-sm text-gray-500">{med.dosage} - {med.frequency}</p>
                </div>
              </div>
            )) : (
              <p className="text-gray-500 text-center py-4">No active medications found.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
