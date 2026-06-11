import { Routes, Route } from 'react-router-dom';
import MainLayout from './components/layout/MainLayout';
import AuthLayout from './components/layout/AuthLayout';
import ProtectedRoute from './components/shared/ProtectedRoute';
import RoleGuard from './components/shared/RoleGuard';
import RootRedirect from './components/shared/RootRedirect';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';

// Common Pages
import Telemedicine from './pages/shared/Telemedicine';
import NotFound from './pages/NotFound';
import Unauthorized from './pages/Unauthorized';

// Patient Pages
import PatientDashboard from './pages/patient/Dashboard';
import PatientProfile from './pages/patient/Profile';
import PatientAppointments from './pages/patient/Appointments';
import PatientMedicalRecords from './pages/patient/MedicalRecords';
import PatientPrescriptions from './pages/patient/Prescriptions';
import PatientLabTests from './pages/patient/LabTests';
import PatientBilling from './pages/patient/Billing';
import PatientInsurance from './pages/patient/Insurance';
import PatientHealthTracker from './pages/patient/HealthTracker';
import PatientMedicineReminders from './pages/patient/MedicineReminders';
import PatientEmergencyContacts from './pages/patient/EmergencyContacts';
import BookAppointment from './pages/patient/BookAppointment';

// Doctor Pages
import DoctorDashboard from './pages/doctor/Dashboard';
import DoctorProfile from './pages/doctor/Profile';
import DoctorAppointments from './pages/doctor/Appointments';
import DoctorConsultations from './pages/doctor/Consultations';
import DoctorPrescriptions from './pages/doctor/Prescriptions';
import DoctorPatientRecords from './pages/doctor/PatientRecords';
import DoctorSchedule from './pages/doctor/Schedule';
import DoctorLabTests from './pages/doctor/LabTests';

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard';
import AdminPatients from './pages/admin/Patients';
import AdminDoctors from './pages/admin/Doctors';
import AdminDepartments from './pages/admin/Departments';
import AdminAppointments from './pages/admin/Appointments';
import AdminBilling from './pages/admin/Billing';
import AdminBeds from './pages/admin/Beds';
import AdminAdmissions from './pages/admin/Admissions';
import AdminAuditLogs from './pages/admin/AuditLogs';
import AdminReports from './pages/admin/Reports';
import AdminPasswordRequests from './pages/admin/PasswordRequests';

function App() {
  return (
    <Routes>
      {/* Auth Routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Route>

      {/* Protected Main Routes */}
      <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
        
        {/* === Patient Routes === */}
        <Route path="/patient" element={<RoleGuard allowedRoles={['patient']}><PatientDashboard /></RoleGuard>} />
        <Route path="/patient/profile" element={<RoleGuard allowedRoles={['patient']}><PatientProfile /></RoleGuard>} />
        <Route path="/patient/appointments" element={<RoleGuard allowedRoles={['patient']}><PatientAppointments /></RoleGuard>} />
        <Route path="/patient/appointments/book" element={<RoleGuard allowedRoles={['patient']}><BookAppointment /></RoleGuard>} />
        <Route path="/patient/records" element={<RoleGuard allowedRoles={['patient']}><PatientMedicalRecords /></RoleGuard>} />
        <Route path="/patient/prescriptions" element={<RoleGuard allowedRoles={['patient']}><PatientPrescriptions /></RoleGuard>} />
        <Route path="/patient/lab-tests" element={<RoleGuard allowedRoles={['patient']}><PatientLabTests /></RoleGuard>} />
        <Route path="/patient/billing" element={<RoleGuard allowedRoles={['patient']}><PatientBilling /></RoleGuard>} />
        <Route path="/patient/insurance" element={<RoleGuard allowedRoles={['patient']}><PatientInsurance /></RoleGuard>} />
        <Route path="/patient/health-tracker" element={<RoleGuard allowedRoles={['patient']}><PatientHealthTracker /></RoleGuard>} />
        <Route path="/patient/reminders" element={<RoleGuard allowedRoles={['patient']}><PatientMedicineReminders /></RoleGuard>} />
        <Route path="/patient/emergency-contacts" element={<RoleGuard allowedRoles={['patient']}><PatientEmergencyContacts /></RoleGuard>} />
        
        {/* === Doctor Routes === */}
        <Route path="/doctor" element={<RoleGuard allowedRoles={['doctor']}><DoctorDashboard /></RoleGuard>} />
        <Route path="/doctor/profile" element={<RoleGuard allowedRoles={['doctor']}><DoctorProfile /></RoleGuard>} />
        <Route path="/doctor/appointments" element={<RoleGuard allowedRoles={['doctor']}><DoctorAppointments /></RoleGuard>} />
        <Route path="/doctor/consultations" element={<RoleGuard allowedRoles={['doctor']}><DoctorConsultations /></RoleGuard>} />
        <Route path="/doctor/prescriptions" element={<RoleGuard allowedRoles={['doctor']}><DoctorPrescriptions /></RoleGuard>} />
        <Route path="/doctor/patient-records" element={<RoleGuard allowedRoles={['doctor']}><DoctorPatientRecords /></RoleGuard>} />
        <Route path="/doctor/schedule" element={<RoleGuard allowedRoles={['doctor']}><DoctorSchedule /></RoleGuard>} />
        <Route path="/doctor/lab-tests" element={<RoleGuard allowedRoles={['doctor']}><DoctorLabTests /></RoleGuard>} />

        {/* === Admin Routes === */}
        <Route path="/admin" element={<RoleGuard allowedRoles={['admin']}><AdminDashboard /></RoleGuard>} />
        <Route path="/admin/patients" element={<RoleGuard allowedRoles={['admin']}><AdminPatients /></RoleGuard>} />
        <Route path="/admin/doctors" element={<RoleGuard allowedRoles={['admin']}><AdminDoctors /></RoleGuard>} />
        <Route path="/admin/departments" element={<RoleGuard allowedRoles={['admin']}><AdminDepartments /></RoleGuard>} />
        <Route path="/admin/appointments" element={<RoleGuard allowedRoles={['admin']}><AdminAppointments /></RoleGuard>} />
        <Route path="/admin/billing" element={<RoleGuard allowedRoles={['admin']}><AdminBilling /></RoleGuard>} />
        <Route path="/admin/beds" element={<RoleGuard allowedRoles={['admin']}><AdminBeds /></RoleGuard>} />
        <Route path="/admin/admissions" element={<RoleGuard allowedRoles={['admin']}><AdminAdmissions /></RoleGuard>} />
        <Route path="/admin/audit-logs" element={<RoleGuard allowedRoles={['admin']}><AdminAuditLogs /></RoleGuard>} />
        <Route path="/admin/reports" element={<RoleGuard allowedRoles={['admin']}><AdminReports /></RoleGuard>} />
        <Route path="/admin/password-requests" element={<RoleGuard allowedRoles={['admin']}><AdminPasswordRequests /></RoleGuard>} />

        {/* === Shared App Routes === */}
        <Route path="/telemedicine/:id" element={<Telemedicine />} />

        <Route path="/" element={<RootRedirect />} />
      </Route>

      {/* Public / Error Routes */}
      <Route path="/unauthorized" element={<Unauthorized />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;
