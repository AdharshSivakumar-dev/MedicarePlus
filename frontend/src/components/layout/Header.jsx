import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, Bell, Search, Sun, Moon, X, ChevronRight, User, LogOut, Settings } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useQuery } from '@tanstack/react-query';
import api from '../../lib/axios';

export default function Header({ onMenuClick }) {
  const { isDark, toggle } = useTheme();
  const { user, userRole, logout } = useAuth();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const searchRef = useRef(null);
  const notifRef = useRef(null);
  const userRef = useRef(null);

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) setShowSearchResults(false);
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifications(false);
      if (userRef.current && !userRef.current.contains(e.target)) setShowUserMenu(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Fetch unread notification count
  const { data: notifData } = useQuery({
    queryKey: ['notifications', 'unread-count'],
    queryFn: () => api.get('/api/v1/notifications/unread-count').then(r => r.data),
    refetchInterval: 60000,
    retry: false,
  });
  const unreadCount = notifData?.unread_count || 0;

  // Fetch recent notifications for dropdown
  const { data: recentNotifs } = useQuery({
    queryKey: ['notifications', 'recent'],
    queryFn: () => api.get('/api/v1/notifications/?page_size=5').then(r => r.data),
    enabled: showNotifications,
    retry: false,
  });

  // Search doctors
  const { data: searchResults } = useQuery({
    queryKey: ['search-doctors', searchQuery],
    queryFn: () => api.get(`/api/v1/search/doctors?q=${encodeURIComponent(searchQuery)}&page_size=6`).then(r => r.data),
    enabled: searchQuery.length >= 2,
    retry: false,
  });

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const profileRoute = userRole === 'PATIENT' ? '/patient/profile'
    : userRole === 'DOCTOR' ? '/doctor/profile'
    : '/admin';

  return (
    <header className="h-16 flex-shrink-0 flex items-center justify-between px-4 lg:px-6 z-30 sticky top-0"
      style={{
        background: isDark ? 'rgba(17,17,17,0.9)' : 'rgba(255,255,255,0.85)',
        backdropFilter: 'blur(20px) saturate(160%)',
        WebkitBackdropFilter: 'blur(20px) saturate(160%)',
        borderBottom: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid rgba(226,232,240,0.8)',
        boxShadow: isDark ? '0 1px 20px rgba(0,0,0,0.4)' : '0 1px 12px rgba(0,0,0,0.04)',
      }}>

      {/* Left: hamburger + search */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="p-2 lg:hidden text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 rounded-xl transition-colors"
        >
          <Menu size={22} />
        </button>


      </div>

      {/* Right: actions */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Theme Toggle */}
        <button
          onClick={toggle}
          className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 rounded-xl transition-colors"
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 rounded-xl transition-colors relative"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
                style={{ background: '#2A7FBE', boxShadow: '0 0 0 2px white' }} />
            )}
          </button>

          {showNotifications && (
            <div className="absolute top-full right-0 mt-2 w-80 rounded-2xl shadow-large overflow-hidden z-50
                            border border-surface-border dark:border-white/10"
              style={{ background: isDark ? 'rgba(17,17,17,0.97)' : 'rgba(255,255,255,0.97)', backdropFilter: 'blur(20px)' }}>
              <div className="px-4 py-3 border-b border-surface-border dark:border-white/5 flex items-center justify-between">
                <h3 className="font-semibold text-sm text-gray-900 dark:text-white">Notifications</h3>
                {unreadCount > 0 && (
                  <span className="badge-brand text-xs">{unreadCount} new</span>
                )}
              </div>
              <div className="p-2 max-h-72 overflow-y-auto no-scrollbar">
                {(recentNotifs?.items || []).length === 0 ? (
                  <div className="text-center py-8 text-gray-400 text-sm">
                    <Bell size={24} className="mx-auto mb-2 opacity-40" />
                    No notifications yet
                  </div>
                ) : (
                  (recentNotifs?.items || []).map((n) => (
                    <div key={n.id}
                      className={`px-3 py-2.5 rounded-xl text-sm mb-1 ${!n.is_read ? 'bg-brand-50 dark:bg-brand-500/10' : 'hover:bg-gray-50 dark:hover:bg-white/5'}`}>
                      <p className="font-medium text-gray-900 dark:text-white text-xs">{n.title}</p>
                      <p className="text-gray-500 dark:text-gray-400 mt-0.5 text-xs line-clamp-1">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Separator */}
        <div className="w-px h-6 bg-gray-200 dark:bg-white/10 mx-1" />

        {/* User Menu */}
        <div ref={userRef} className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2.5 pl-1 pr-3 py-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-white/5 transition-colors"
          >
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold text-white"
              style={{ background: 'linear-gradient(135deg, #2A7FBE, #00C9C8)' }}>
              {user?.email?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-gray-900 dark:text-white leading-tight">
                {user?.email?.split('@')[0]}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 capitalize leading-tight">
                {userRole?.toLowerCase()}
              </p>
            </div>
          </button>

          {showUserMenu && (
            <div className="absolute top-full right-0 mt-2 w-56 rounded-2xl shadow-large overflow-hidden z-50
                            border border-surface-border dark:border-white/10"
              style={{ background: isDark ? 'rgba(17,17,17,0.97)' : 'rgba(255,255,255,0.97)', backdropFilter: 'blur(20px)' }}>
              <div className="p-2">
                <div className="px-3 py-2 mb-1">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">{user?.email?.split('@')[0]}</p>
                  <p className="text-xs text-gray-500">{user?.email}</p>
                </div>
                <div className="divider !my-1" />
                <button onClick={() => { navigate(profileRoute); setShowUserMenu(false); }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
                  <User size={16} /> Profile
                </button>
                <button onClick={() => { toggle(); setShowUserMenu(false); }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
                  {isDark ? <Sun size={16} /> : <Moon size={16} />} {isDark ? 'Light Mode' : 'Dark Mode'}
                </button>
                <div className="divider !my-1" />
                <button onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors">
                  <LogOut size={16} /> Log Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
