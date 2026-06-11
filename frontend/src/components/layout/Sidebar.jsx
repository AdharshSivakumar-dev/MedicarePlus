import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard, Calendar, Users, FileText, Activity, CreditCard,
  Settings, LogOut, Stethoscope, Bed, ClipboardList, ShieldAlert,
  BarChart3, Heart, Bell, Building2, FlaskConical, Syringe, X,
  UserCircle, BadgePlus, UserCog
} from 'lucide-react';
import clsx from 'clsx';

const getNavLinks = (role) => {
  if (role === 'PATIENT') {
    return [
      { name: 'Dashboard', to: '/patient', icon: LayoutDashboard },
      { name: 'Appointments', to: '/patient/appointments', icon: Calendar },
      { name: 'Book Appointment', to: '/patient/appointments/book', icon: BadgePlus },
      { name: 'Medical Records', to: '/patient/records', icon: FileText },
      { name: 'Prescriptions', to: '/patient/prescriptions', icon: Syringe },
      { name: 'Lab Tests', to: '/patient/lab-tests', icon: FlaskConical },
      { name: 'Health Tracker', to: '/patient/health-tracker', icon: Activity },
      { name: 'Reminders', to: '/patient/reminders', icon: Bell },
      { name: 'Billing', to: '/patient/billing', icon: CreditCard },
      { name: 'Insurance', to: '/patient/insurance', icon: ShieldAlert },
      { name: 'Emergency Contacts', to: '/patient/emergency-contacts', icon: Heart },
      { name: 'Profile', to: '/patient/profile', icon: UserCircle },
    ];
  }
  if (role === 'DOCTOR') {
    return [
      { name: 'Dashboard', to: '/doctor', icon: LayoutDashboard },
      { name: 'Appointments', to: '/doctor/appointments', icon: Calendar },
      { name: 'Schedule', to: '/doctor/schedule', icon: ClipboardList },
      { name: 'Patient Records', to: '/doctor/patient-records', icon: Users },
      { name: 'Consultations', to: '/doctor/consultations', icon: Stethoscope },
      { name: 'Prescriptions', to: '/doctor/prescriptions', icon: Syringe },
      { name: 'Lab Tests', to: '/doctor/lab-tests', icon: FlaskConical },
      { name: 'Profile', to: '/doctor/profile', icon: UserCircle },
    ];
  }
  if (role === 'ADMIN') {
    return [
      { name: 'Dashboard', to: '/admin', icon: LayoutDashboard },
      { name: 'Patients', to: '/admin/patients', icon: Users },
      { name: 'Doctors', to: '/admin/doctors', icon: Stethoscope },
      { name: 'Departments', to: '/admin/departments', icon: Building2 },
      { name: 'Appointments', to: '/admin/appointments', icon: Calendar },
      { name: 'Billing', to: '/admin/billing', icon: CreditCard },
      { name: 'Beds', to: '/admin/beds', icon: Bed },
      { name: 'Admissions', to: '/admin/admissions', icon: ClipboardList },
      { name: 'Reports', to: '/admin/reports', icon: BarChart3 },
      { name: 'Audit Logs', to: '/admin/audit-logs', icon: ShieldAlert },
    ];
  }
  return [];
};

export default function Sidebar({ onClose }) {
  const { userRole, logout, user } = useAuth();
  const navigate = useNavigate();
  const navLinks = getNavLinks(userRole);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="h-full flex flex-col bg-white/85 dark:bg-[#0A0A0A]/85 backdrop-blur-[20px] saturate-[160%] border-r border-gray-200/80 dark:border-white/5 shadow-[2px_0_20px_rgba(0,0,0,0.05)] dark:shadow-[2px_0_20px_rgba(0,0,0,0.5)] transition-colors duration-300">

      {/* Logo Area */}
      <div className="h-20 flex items-center justify-between px-5 border-b border-surface-border dark:border-white/5 flex-shrink-0 overflow-hidden">
        <div className="flex items-center gap-3 w-full">
          <img
            src="/MedicarePlusLogo.png"
            alt="MediCare Plus"
            className="w-10 h-10 object-contain drop-shadow-md flex-shrink-0 lg:w-9 lg:h-9 lg:group-hover:w-10 lg:group-hover:h-10 transition-all duration-300"
          />
          <div className="transition-opacity duration-200 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 whitespace-nowrap">
            <span className="text-lg font-bold tracking-tight text-gray-900 dark:text-white">
              MediCare
            </span>
            <span className="text-lg font-bold tracking-tight" style={{ color: '#2A7FBE' }}>
              {' '}Plus
            </span>
          </div>
        </div>
        <button
          onClick={onClose}
          className="lg:hidden p-1.5 rounded-lg text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/5 transition-colors"
        >
          <X size={20} />
        </button>
      </div>

      {/* User mini-profile */}
      <div className="px-4 py-4 border-b border-surface-border dark:border-white/5 flex-shrink-0 overflow-hidden">
        <div className="flex items-center gap-3 p-3 lg:p-2 lg:group-hover:p-3 rounded-xl bg-gray-50 dark:bg-white/5 lg:bg-transparent lg:group-hover:bg-gray-50 lg:dark:group-hover:bg-white/5 transition-all duration-300">
          <div className="w-9 h-9 lg:w-8 lg:h-8 lg:group-hover:w-9 lg:group-hover:h-9 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0 transition-all duration-300"
            style={{ background: 'linear-gradient(135deg, #2A7FBE, #00C9C8)' }}>
            {user?.email?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0 transition-opacity duration-200 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 whitespace-nowrap">
            <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
              {user?.email?.split('@')[0]}
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">
              {userRole?.toLowerCase()}
            </p>
          </div>
        </div>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto no-scrollbar">
        {navLinks.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.name}
              to={link.to}
              end={link.to === '/patient' || link.to === '/doctor' || link.to === '/admin'}
              onClick={onClose}
              className={({ isActive }) =>
                clsx('sidebar-link', isActive ? 'active' : '')
              }
            >
              <Icon size={18} className="flex-shrink-0 lg:mx-auto lg:group-hover:mx-0 transition-all duration-300" />
              <span className="truncate transition-opacity duration-200 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 whitespace-nowrap">{link.name}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-surface-border dark:border-white/5 flex-shrink-0 overflow-hidden">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl
                     text-red-600 dark:text-red-400 text-sm font-medium
                     hover:bg-red-50 dark:hover:bg-red-500/10 transition-all duration-300 lg:justify-center lg:group-hover:justify-start"
        >
          <LogOut size={18} className="flex-shrink-0" />
          <span className="transition-opacity duration-200 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 whitespace-nowrap">Log Out</span>
        </button>
      </div>
    </div>
  );
}
