import React, { useEffect, useState, useContext } from 'react';
import { motion } from 'framer-motion';
import { AuthContext } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import StatCard from '../components/StatCard';
import { Users, Calendar, Clock, AlertTriangle } from 'lucide-react';
import dayjs from 'dayjs';

const SkeletonDashboard = () => (
  <div className="p-2 max-w-7xl mx-auto w-full animate-pulse">
    <div className="mb-8">
      <div className="skeleton h-8 w-72 mb-3"></div>
      <div className="skeleton h-4 w-56"></div>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="glass-card p-6 flex items-center justify-between">
          <div>
            <div className="skeleton h-3 w-24 mb-3"></div>
            <div className="skeleton h-8 w-12"></div>
          </div>
          <div className="skeleton w-14 h-14 rounded-2xl"></div>
        </div>
      ))}
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      <div className="lg:col-span-2 glass-card p-6">
        <div className="skeleton h-6 w-40 mb-6"></div>
        {[...Array(3)].map((_, i) => (
          <div key={i} className="flex items-center p-4 mb-3 rounded-xl">
            <div className="skeleton w-16 h-5"></div>
            <div className="skeleton w-1 h-10 mx-4"></div>
            <div className="flex-1"><div className="skeleton h-4 w-40 mb-2"></div><div className="skeleton h-3 w-64"></div></div>
          </div>
        ))}
      </div>
      <div className="glass-card p-6">
        <div className="skeleton h-6 w-36 mb-6"></div>
        {[...Array(4)].map((_, i) => (
          <div key={i} className="flex items-center gap-3 mb-4">
            <div className="skeleton-circle"></div>
            <div className="flex-1"><div className="skeleton h-4 w-32 mb-1"></div><div className="skeleton h-3 w-20"></div></div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

const Dashboard = () => {
  const { user } = useContext(AuthContext);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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
          doctorId: { name: app.doctor.name, specialization: app.doctor.specialization },
          date: app.date,
          timeSlot: app.time_slot,
          notes: app.notes,
          status: app.status
        }));
        
        setAppointments(formattedData);
      } catch (error) {
        console.error('Error fetching appointments', error);
      } finally {
        setLoading(false);
      }
    };
    if (user) {
      fetchAppointments();
    }
  }, [user]);

  const todayStr = dayjs().format('YYYY-MM-DD');
  
  const todayApps = appointments.filter(a => dayjs(a.date).format('YYYY-MM-DD') === todayStr);
  const upcomingApps = appointments.filter(a => dayjs(a.date).isAfter(dayjs()) && ['Scheduled', 'Rescheduled'].includes(a.status));
  const cancelledApps = appointments.filter(a => a.status === 'Cancelled');
  
  const uniquePatients = new Set(appointments.map(a => a.patientName)).size;

  if (loading) return <SkeletonDashboard />;

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="p-2 max-w-7xl mx-auto w-full"
    >
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-gray-100 tracking-tight">
          Welcome back, {user.name} 👋
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-2 font-medium">Here's your schedule overview for today.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <StatCard 
          title="Appointments Today" 
          value={todayApps.length} 
          icon={Calendar} 
          colorClass="bg-blue-100 dark:bg-blue-900/40 text-brand-600 dark:text-brand-400" 
          delay={0.1}
        />
        <StatCard 
          title="Active Patients" 
          value={uniquePatients} 
          icon={Users} 
          colorClass="bg-teal-100 dark:bg-teal-900/40 text-teal-600 dark:text-teal-400"
          delay={0.2} 
        />
        <StatCard 
          title="Upcoming Consults" 
          value={upcomingApps.length} 
          icon={Clock} 
          colorClass="bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400"
          delay={0.3} 
        />
        <StatCard 
          title="Cancelled" 
          value={cancelledApps.length} 
          icon={AlertTriangle} 
          colorClass="bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400"
          delay={0.4} 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="lg:col-span-2 glass-card p-6"
        >
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Today's Schedule</h2>
            <div className="px-3 py-1 bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 text-sm font-semibold rounded-full">
               {dayjs().format('MMM D, YYYY')}
            </div>
          </div>
          
          <div className="space-y-4">
            {todayApps.length === 0 ? (
              <p className="text-gray-500 dark:text-gray-400 text-center py-8 font-medium bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-dashed border-gray-200 dark:border-gray-700">
                No appointments scheduled for today.
              </p>
            ) : (
              todayApps.map(app => (
                <div key={app._id} className="flex items-center p-4 bg-white/50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-700/50 rounded-xl hover:shadow-md dark:hover:shadow-brand-500/5 transition-all hover:-translate-y-0.5 cursor-default group">
                  <div className="w-16 text-center font-bold text-brand-600 dark:text-brand-400 shrink-0">
                    {app.timeSlot}
                  </div>
                  <div className="w-1 h-10 bg-gradient-to-b from-brand-400 to-teal-400 rounded-full mx-4 shrink-0"></div>
                  <div className="flex-1">
                    <p className="font-bold text-gray-900 dark:text-gray-100">{app.patientName}</p>
                    <p className="text-sm text-gray-500 dark:text-gray-400 break-all line-clamp-1">{app.notes || 'No notes'}</p>
                  </div>
                  <div className="shrink-0 ml-4">
                    <span className={`px-3 py-1 text-xs font-bold rounded-full ${
                      app.status === 'Completed' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' :
                      app.status === 'Cancelled' ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400' :
                      'bg-blue-100 dark:bg-blue-900/30 text-brand-700 dark:text-brand-300'
                    }`}>
                      {app.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </motion.div>

        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="glass-card p-6"
        >
          <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-6">Recent Activity</h2>
          <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-gray-200 dark:before:via-gray-700 before:to-transparent">
            {appointments.slice(0, 5).map((app, idx) => (
              <div key={idx} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group">
                <div className="flex items-center justify-center w-10 h-10 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-brand-500 dark:text-brand-400 shadow shrink-0 z-10 font-bold">
                  {idx + 1}
                </div>
                <div className="w-full ml-4 md:ml-0 md:w-full glass p-4 rounded-xl shadow-sm border border-gray-50 dark:border-gray-700/30">
                   <div className="flex flex-col">
                      <span className="font-bold text-gray-800 dark:text-gray-100 text-sm">{app.patientName}</span>
                      <span className="text-xs text-brand-600 dark:text-brand-400 font-semibold">{app.status}</span>
                   </div>
                </div>
              </div>
            ))}
            {appointments.length === 0 && (
               <p className="text-sm text-gray-500 dark:text-gray-400 text-center relative z-10 w-full pt-4">No recent activity.</p>
            )}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};

export default Dashboard;
