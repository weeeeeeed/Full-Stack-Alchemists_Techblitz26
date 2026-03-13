import React, { useState, useEffect, useContext, Suspense, lazy } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { AuthContext } from '../context/AuthContext';
import dayjs from 'dayjs';
import { Search, Filter, Edit2, CheckCircle, XCircle, Trash2, Link as LinkIcon, List as ListIcon, Calendar as CalendarIcon } from 'lucide-react';
import emailjs from 'emailjs-com';
const SmartCalendar = lazy(() => import('../components/SmartCalendar'));

const AppointmentList = () => {
  const { user } = useContext(AuthContext);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterMode, setFilterMode] = useState('All'); // All, Upcoming, Completed, Cancelled
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('List'); // 'List' or 'Calendar'

  const fetchAppointments = async () => {
    try {
      let query = supabase.from('appointments').select('*, doctor:doctors!inner(name, specialization)');
      if (user.role === 'Doctor') {
        query = query.eq('doctor_id', user.doctorId);
      } else if (user.role === 'Patient') {
        query = query.eq('patient_id', user.id);
      }
      
      const { data, error } = await query.order('date', { ascending: true }).order('time_slot', { ascending: true });
      if (error) throw error;
      
      const formattedData = data.map(app => ({
        _id: app.id,
        patientName: app.patient_name,
        patientPhone: app.patient_phone,
        patientEmail: app.patient_email,
        doctorId: { name: app.doctor.name, specialization: app.doctor.specialization },
        date: app.date,
        timeSlot: app.time_slot,
        notes: app.notes,
        status: app.status
      }));
      setAppointments(formattedData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchAppointments();
  }, [user]);

  const handleUpdateStatus = async (id, status) => {
    try {
      const { error } = await supabase.from('appointments').update({ status }).eq('id', id);
      if (error) throw error;
      setAppointments(prev => prev.map(a => a._id === id ? { ...a, status } : a));
    } catch (err) {
      alert(err.message || 'Failed to update');
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) return;
    try {
      const { error } = await supabase.from('appointments').delete().eq('id', id);
      if (error) throw error;
      setAppointments(prev => prev.map(a => a._id === id ? { ...a, status: 'Cancelled' } : a));
    } catch (err) {
      alert(err.message || 'Failed to cancel');
    }
  };
  
  const handleCopyLink = (id) => {
     const url = `${window.location.origin}/check/${id}`;
     navigator.clipboard.writeText(url);
     alert('Public link copied to clipboard!');
  };

  const handleSendReminder = async (app) => {
    if (!app.patientEmail) {
      alert('Cannot send reminder: No email address available for this patient.');
      return;
    }
    
    try {
      const confirmSend = window.confirm(`Send an email reminder to ${app.patientEmail}?`);
      if (!confirmSend) return;

      const serviceId = import.meta.env.VITE_EMAILJS_SERVICE_ID;
      const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
      const publicKey = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

      if (!serviceId || !templateId || !publicKey) {
        alert('ERROR: Missing EmailJS configuration. Your browser is likely caching the old version of the app. Please HARD REFRESH your browser page (Ctrl + Shift + R or Cmd + Shift + R).');
        return;
      }

      console.log('Sending via EmailJS...', { serviceId, templateId, publicKey });

      const templateParams = {
        patient_name: app.patientName,
        patient_email: app.patientEmail,
        date: dayjs(app.date).format('MMM D, YYYY'),
        time_slot: app.timeSlot,
      };

      const response = await emailjs.send(
        serviceId,
        templateId,
        templateParams,
        publicKey
      );

      console.log('EmailJS Response:', response);
      alert(`Success! Email reminder sent to ${app.patientEmail}!`);
    } catch (err) {
      console.error('EmailJS error:', err);
      alert(`Failed to send email. Error: ${err.text || err.message || 'Unknown error. Check console.'}`);
    }
  };

  const filtered = appointments.filter(app => {
    const matchesSearch = app.patientName.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;
    
    if (filterMode === 'All') return true;
    if (filterMode === 'Upcoming') return ['Scheduled', 'Rescheduled'].includes(app.status) && dayjs(app.date).isAfter(dayjs().subtract(1, 'day'));
    if (filterMode === 'Completed') return app.status === 'Completed';
    if (filterMode === 'Cancelled') return app.status === 'Cancelled';
    return true;
  });

  if (loading) return (
    <div className="max-w-7xl mx-auto w-full animate-pulse p-2">
      <div className="mb-6"><div className="skeleton h-8 w-48 mb-2"></div><div className="skeleton h-4 w-72"></div></div>
      <div className="glass-card p-6">
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <div className="skeleton h-5 w-32"></div>
              <div className="skeleton h-5 w-24"></div>
              <div className="skeleton h-5 w-36"></div>
              <div className="skeleton h-6 w-20 rounded-full"></div>
              <div className="flex-1"></div>
              <div className="skeleton h-8 w-8 rounded-md"></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-7xl mx-auto w-full flex flex-col h-full"
    >
      <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-end gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-gray-100 tracking-tight">Appointments</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2 font-medium">Manage and view patient consultations.</p>
        </div>
        
        <div className="flex flex-col md:flex-row gap-4 items-end">
          {/* View Toggle */}
          <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
            <button 
              onClick={() => setViewMode('List')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all ${viewMode === 'List' ? 'bg-white dark:bg-gray-800 text-brand-600 dark:text-brand-400 shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'}`}
            >
              <ListIcon size={16} /> List
            </button>
            <button 
              onClick={() => setViewMode('Calendar')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all ${viewMode === 'Calendar' ? 'bg-white dark:bg-gray-800 text-brand-600 dark:text-brand-400 shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'}`}
            >
              <CalendarIcon size={16} /> Calendar
            </button>
          </div>
          
          {viewMode === 'List' && (
            <div className="flex gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Search patients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-sm font-medium text-gray-900 dark:text-gray-100 placeholder-gray-400"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <select 
              value={filterMode}
              onChange={(e) => setFilterMode(e.target.value)}
              className="pl-10 pr-8 py-2 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none text-sm font-medium appearance-none font-medium text-gray-900 dark:text-gray-100"
            >
              <option value="All">All Status</option>
              <option value="Upcoming">Upcoming</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        </div>
        )}
      </div>
    </div>

      {viewMode === 'Calendar' ? (
        <div className="flex-1 w-full relative z-0">
          <Suspense fallback={<div className="w-full h-[600px] flex items-center justify-center bg-white rounded-2xl border border-gray-100 shadow-sm glass-card"><div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div></div>}>
            <SmartCalendar user={user} />
          </Suspense>
        </div>
      ) : (
        <div className="glass-card flex-1 overflow-hidden flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50">
                <th className="p-4 font-bold text-gray-600 dark:text-gray-300 text-sm">Patient</th>
                {user.role === 'Receptionist' && <th className="p-4 font-bold text-gray-600 dark:text-gray-300 text-sm">Doctor</th>}
                <th className="p-4 font-bold text-gray-600 dark:text-gray-300 text-sm">Date & Time</th>
                <th className="p-4 font-bold text-gray-600 dark:text-gray-300 text-sm">Status</th>
                <th className="p-4 font-bold text-gray-600 dark:text-gray-300 text-sm text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence>
                {filtered.map(app => (
                  <motion.tr 
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    key={app._id} 
                    className="border-b border-gray-50 dark:border-gray-700/50 hover:bg-gray-50/30 dark:hover:bg-gray-800/50 transition-colors group"
                  >
                    <td className="p-4 font-semibold text-gray-800 dark:text-gray-100">
                      <div>{app.patientName}</div>
                      {(app.patientPhone || app.patientEmail) && (
                        <div className="text-xs text-gray-500 dark:text-gray-400 font-normal mt-0.5">
                          {app.patientPhone} {app.patientPhone && app.patientEmail && '•'} {app.patientEmail}
                        </div>
                      )}
                      <p className="text-xs text-brand-600/70 font-normal mt-1 line-clamp-1">{app.notes || 'No notes provided'}</p>
                    </td>
                    {user.role === 'Receptionist' && (
                      <td className="p-4 text-sm font-medium text-gray-600 dark:text-gray-300">
                        Dr. {app.doctorId?.name || 'Unknown'}
                      </td>
                    )}
                    <td className="p-4 text-sm font-bold text-brand-600 dark:text-brand-400">
                      {dayjs(app.date).format('MMM D, YYYY')} <span className="text-gray-400 dark:text-gray-500 font-medium mx-1">•</span> {app.timeSlot}
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-full ${
                        app.status === 'Completed' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' :
                        app.status === 'Cancelled' ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400' :
                        app.status === 'Rescheduled' ? 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400' :
                        'bg-blue-100 dark:bg-blue-900/30 text-brand-700 dark:text-brand-300'
                      }`}>
                        {app.status}
                      </span>
                    </td>
                    <td className="p-4 flex gap-2 justify-end opacity-70 group-hover:opacity-100 transition-opacity">
                      {app.status !== 'Completed' && app.status !== 'Cancelled' && (
                        <>
                          <button 
                            onClick={() => handleUpdateStatus(app._id, 'Completed')}
                            className="p-1.5 bg-green-50 text-green-600 rounded-md hover:bg-green-100" 
                            title="Mark Completed"
                          >
                            <CheckCircle size={18} />
                          </button>
                          
                          {(app.status === 'Scheduled' || app.status === 'Rescheduled') && (
                            <button 
                              onClick={() => handleSendReminder(app)}
                              className="p-1.5 bg-blue-50 text-brand-600 rounded-md hover:bg-blue-100" 
                              title="Send Reminder"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg>
                            </button>
                          )}
                          
                          {user.role === 'Receptionist' && (
                            <button 
                              onClick={() => handleCancel(app._id)}
                              className="p-1.5 bg-red-50 text-red-600 rounded-md hover:bg-red-100" 
                              title="Cancel Appointment"
                            >
                              <XCircle size={18} />
                            </button>
                          )}
                        </>
                      )}
                      
                      <button 
                        onClick={() => handleCopyLink(app._id)}
                        className="p-1.5 bg-gray-100 text-gray-600 rounded-md hover:bg-gray-200" 
                        title="Copy Public Link"
                      >
                        <LinkIcon size={18} />
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
          {filtered.length === 0 && (
             <div className="p-12 text-center text-gray-500 dark:text-gray-400 font-medium">
               No appointments found matching your criteria.
             </div>
          )}
        </div>
      </div>
      )}
    </motion.div>
  );
};

export default AppointmentList;
