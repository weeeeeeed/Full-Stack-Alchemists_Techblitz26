import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import dayjs from 'dayjs';
import { Calendar, User, Clock, FileText } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';

const CreateAppointment = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    patientName: '',
    patientEmail: '',
    patientPhone: '',
    doctorId: '',
    date: '',
    timeSlot: '',
    notes: ''
  });
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Auto-fill patient details if user is a Patient
  const { user } = React.useContext(AuthContext) || {};

  useEffect(() => {
    if (user?.role === 'Patient') {
      setFormData(prev => ({
        ...prev,
        patientName: user.name || '',
        patientEmail: user.email || ''
      }));
    }

    const fetchDoctors = async () => {
      try {
        const { data, error } = await supabase.from('doctors').select('*');
        if (error) throw error;
        
        // Map data back to expected UI format
        const formattedDoctors = data.map(d => ({ ...d, _id: d.id }));
        setDoctors(formattedDoctors);
        
        if (formattedDoctors.length > 0) {
          setFormData(prev => ({ ...prev, doctorId: formattedDoctors[0]._id }));
        }
      } catch (err) {
        console.error('Error fetching doctors:', err);
      }
    };
    fetchDoctors();
  }, [user]);

  const timeSlots = [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00'
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    try {
      // Manual double booking check
      const { data: existingApp, error: checkError } = await supabase
        .from('appointments')
        .select('id')
        .eq('doctor_id', formData.doctorId)
        .eq('date', formData.date)
        .eq('time_slot', formData.timeSlot)
        .maybeSingle();

      if (checkError) throw checkError;
      if (existingApp) throw new Error('This time slot is already booked for this doctor.');

      // Prepare payload
      const payload = {
        patient_name: formData.patientName,
        patient_phone: formData.patientPhone,
        patient_email: formData.patientEmail || null,
        doctor_id: formData.doctorId,
        date: formData.date,
        time_slot: formData.timeSlot,
        status: 'Scheduled',
        notes: formData.notes || null
      };

      // Add patient_id if the user is a logged-in patient
      if (user?.role === 'Patient') {
        payload.patient_id = user.id;
      }

      // Insert directly
      const { error: insertError } = await supabase
        .from('appointments')
        .insert([payload]);
        
      if (insertError) throw insertError;
      
      navigate('/appointments');
    } catch (err) {
      setError(err.message || 'Failed to create appointment');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-3xl mx-auto w-full"
    >
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-gray-100 tracking-tight">Book New Appointment</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-2 font-medium">Schedule a consultation for a patient.</p>
      </div>

      <div className="glass-card p-8">
        {error && (
          <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg border border-red-200 dark:border-red-800 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Patient Name</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <User size={18} />
                </div>
                <input 
                  type="text" 
                  name="patientName"
                  value={formData.patientName}
                  onChange={handleChange}
                  required 
                  className="pl-10 w-full p-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none font-medium text-gray-900 dark:text-gray-100 placeholder-gray-400"
                  placeholder="Jane Doe"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Patient Phone</label>
              <input 
                type="tel" 
                name="patientPhone"
                value={formData.patientPhone}
                onChange={handleChange}
                required
                className="w-full p-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none font-medium text-gray-900 dark:text-gray-100 placeholder-gray-400"
                placeholder="+1 (555) 000-0000"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Patient Email (Optional)</label>
              <input 
                type="email" 
                name="patientEmail"
                value={formData.patientEmail}
                onChange={handleChange}
                className="w-full p-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none font-medium text-gray-900 dark:text-gray-100 placeholder-gray-400"
                placeholder="jane@example.com"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Select Doctor</label>
              <select 
                name="doctorId"
                value={formData.doctorId}
                onChange={handleChange}
                required 
                className="w-full p-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none font-medium text-gray-900 dark:text-gray-100"
              >
                {doctors.length === 0 && <option value="">Loading doctors...</option>}
                {doctors.map(doc => (
                  <option key={doc._id} value={doc._id}>Dr. {doc.name} - {doc.specialization}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Date</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Calendar size={18} />
                </div>
                <input 
                  type="date" 
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  min={dayjs().format('YYYY-MM-DD')}
                  required 
                  className="pl-10 w-full p-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none font-medium text-gray-700 dark:text-gray-100"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Time Slot</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-400">
                  <Clock size={18} />
                </div>
                <select 
                  name="timeSlot"
                  value={formData.timeSlot}
                  onChange={handleChange}
                  required 
                  className="pl-10 w-full p-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none font-medium text-gray-700 dark:text-gray-100"
                >
                  <option value="" disabled>Select a time slot</option>
                  {timeSlots.map(time => (
                    <option key={time} value={time}>{time}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-gray-700 dark:text-gray-300">Notes (Optional)</label>
            <div className="relative">
              <div className="absolute top-3 left-3 text-gray-400 pointer-events-none">
                <FileText size={18} />
              </div>
              <textarea 
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                rows="4"
                className="pl-10 w-full p-3 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none font-medium text-gray-900 dark:text-gray-100 placeholder-gray-400"
                placeholder="Reason for visit, patient history..."
              ></textarea>
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <button 
              type="submit"
              disabled={loading}
              className="px-8 py-3 bg-brand-600 text-white font-bold rounded-xl shadow-lg shadow-brand-500/30 hover:bg-brand-700 transition-colors disabled:opacity-70 flex items-center gap-2"
            >
              {loading && <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>}
              Confirm Booking
            </button>
          </div>
        </form>
      </div>
    </motion.div>
  );
};

export default CreateAppointment;
