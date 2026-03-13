import React, { useContext } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { 
  LayoutDashboard, 
  Calendar, 
  PlusSquare, 
  LogOut, 
  Share2,
  User as UserIcon,
  Bot,
  Moon,
  Sun
} from 'lucide-react';
import clsx from 'clsx';

const Sidebar = () => {
  const { user, logout } = useContext(AuthContext);
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Appointments', path: '/appointments', icon: Calendar },
  ];

  if (user?.role === 'Receptionist' || user?.role === 'Patient') {
    navItems.push({ label: 'Book Appointment', path: '/appointments/create', icon: PlusSquare });
  }

  if (user?.role === 'Patient') {
    navItems.push({ label: '🤖 AI Triage', path: '/triage', icon: Bot });
  }

  return (
    <div className="w-64 glass h-full z-20 flex flex-col justify-between py-6 relative">
      <div>
        <div className="px-6 mb-10 flex items-center gap-2 cursor-pointer transition-transform hover:scale-105" onClick={() => navigate('/dashboard')}>
           <div className="bg-gradient-to-br from-brand-500 to-teal-400 p-2 rounded-lg text-white shadow-md shadow-brand-500/30">
             <Share2 size={24} />
           </div>
           <span className="text-xl font-black gradient-text">
             ClinicFlow
           </span>
        </div>

        <div className="px-6 mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-brand-100 dark:bg-brand-900/50 flex items-center justify-center text-brand-600 dark:text-brand-300 font-bold">
               <UserIcon size={20} />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-800 dark:text-gray-100">{user?.name}</p>
              <p className="text-xs font-semibold text-brand-600 dark:text-brand-400">{user?.role}</p>
            </div>
          </div>
        </div>

        <nav className="space-y-1.5 px-3">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => clsx(
                "flex items-center gap-3 px-4 py-3 rounded-xl font-semibold transition-all duration-200 mx-2",
                isActive 
                  ? "bg-brand-50 dark:bg-brand-900/30 text-brand-600 dark:text-brand-300 shadow-sm" 
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100/50 dark:hover:bg-gray-700/30 hover:text-gray-900 dark:hover:text-gray-200"
              )}
            >
              {({ isActive }) => (
                <>
                  <item.icon size={20} className={isActive ? "text-brand-500 dark:text-brand-400" : "text-gray-400 dark:text-gray-500"} />
                  {item.label}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="px-5 space-y-2">
        {/* Dark Mode Toggle */}
        <button 
          onClick={toggleTheme}
          className="flex items-center gap-3 px-4 py-3 rounded-xl font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100/50 dark:hover:bg-gray-700/30 transition-all duration-200 w-full"
        >
          {isDark ? <Sun size={20} className="text-amber-400" /> : <Moon size={20} className="text-indigo-400" />}
          {isDark ? 'Light Mode' : 'Dark Mode'}
        </button>

        <button 
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 rounded-xl font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all duration-200 w-full"
        >
          <LogOut size={20} />
          Logout
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
