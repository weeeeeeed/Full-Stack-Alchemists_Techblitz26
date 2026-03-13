import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { supabase } from '../lib/supabase';
import dayjs from 'dayjs';
import { QrCode, Share2, Calendar, Clock, User, CheckCircle, Home } from 'lucide-react';

const PublicAppointmentCheck = () => {
  const { id } = useParams();
  const [appointment, setAppointment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchAppt = async () => {
      try {
        const { data, error } = await supabase
          .from('appointments')
          .select('*, doctor:doctors!inner(name, specialization)')
          .eq('id', id)
          .single();
          
        if (error || !data) throw new Error('Not found');
        
        setAppointment({
          _id: data.id,
          patientName: data.patient_name,
          doctor: { name: data.doctor.name },
          date: data.date,
          timeSlot: data.time_slot,
          status: data.status,
        });
      } catch (err) {
        setError('Appointment not found or invalid link.');
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchAppt();
  }, [id]);

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex justify-center items-center">
      <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  if (error || !appointment) return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center p-6 text-center">
      <div className="bg-shape bg-red-200 w-96 h-96 top-[-10%] right-[-10%]"></div>
      <div className="glass-card p-10 max-w-md w-full z-10">
        <div className="w-16 h-16 bg-red-100 text-red-500 rounded-full flex items-center justify-center mx-auto mb-6">
          <Share2 size={32} />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Invalid Link</h2>
        <p className="text-gray-600 mb-8">{error}</p>
        <Link to="/" className="inline-flex items-center gap-2 px-6 py-3 bg-brand-600 text-white rounded-lg font-bold hover:bg-brand-700 transition">
          <Home size={18} /> Back to Home
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 flex justify-center items-center p-6 relative overflow-hidden">
      <div className="bg-shape bg-brand-200 w-96 h-96 top-[-10%] left-[-10%]"></div>
      <div className="bg-shape bg-teal-200 w-[500px] h-[500px] bottom-[-20%] right-[-10%] animate-pulse" style={{ animationDelay: '1s' }}></div>

      <motion.div 
        initial={{ y: 30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="glass-card w-full max-w-lg p-8 md:p-10 z-10 relative overflow-hidden text-center"
      >
        <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-brand-500 to-teal-400"></div>
        
        <div className="bg-green-100 w-20 h-20 rounded-full flex justify-center items-center mx-auto text-green-600 mb-6 shadow-inner">
           <CheckCircle size={40} />
        </div>

        <h2 className="text-3xl font-extrabold text-gray-900 mb-2">Appointment Confirmed</h2>
        <p className="text-gray-500 font-medium mb-8">Please review your booking details below.</p>

        <div className="bg-white/60 border border-gray-100 rounded-2xl p-6 text-left space-y-5 shadow-[0_4px_20px_rgb(0,0,0,0.02)] mb-8">
          <div className="flex items-start gap-4">
             <div className="bg-brand-50 p-2.5 rounded-xl text-brand-600 shrink-0">
               <User size={20} />
             </div>
             <div>
               <p className="text-sm font-bold text-gray-500 uppercase tracking-wide">Patient</p>
               <p className="font-bold text-gray-900 text-lg">{appointment.patientName}</p>
             </div>
          </div>
          
          <div className="flex items-start gap-4">
             <div className="bg-teal-50 p-2.5 rounded-xl text-teal-600 shrink-0">
               <Share2 size={20} />
             </div>
             <div>
               <p className="text-sm font-bold text-gray-500 uppercase tracking-wide">Doctor</p>
               <p className="font-bold text-gray-900 text-lg">Dr. {appointment.doctor.name}</p>
             </div>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-gray-100">
             <div className="flex items-center gap-3">
               <div className="bg-indigo-50 p-2 rounded-lg text-indigo-500">
                 <Calendar size={18} />
               </div>
               <div>
                  <p className="font-bold text-gray-900">{dayjs(appointment.date).format('MMM D')}</p>
               </div>
             </div>
             <div className="flex items-center gap-3">
               <div className="bg-orange-50 p-2 rounded-lg text-orange-500">
                 <Clock size={18} />
               </div>
               <div>
                  <p className="font-bold text-gray-900">{appointment.timeSlot}</p>
               </div>
             </div>
          </div>
        </div>

        <div className="flex flex-col items-center p-6 bg-gray-50/50 rounded-2xl border border-dashed border-gray-200">
           <QrCode size={80} className="text-gray-800 mb-3" />
           <p className="text-xs font-bold text-gray-500 uppercase tracking-widest text-center">Scan at Reception</p>
           <p className="text-[10px] text-gray-400 mt-1 uppercase tracking-widest">{appointment._id}</p>
        </div>
      </motion.div>
    </div>
  );
};

export default PublicAppointmentCheck;
