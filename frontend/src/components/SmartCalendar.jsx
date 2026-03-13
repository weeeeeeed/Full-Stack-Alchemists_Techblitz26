import React, { useState, useEffect, useCallback } from 'react';
import { Calendar, momentLocalizer } from 'react-big-calendar';
import withDragAndDrop from 'react-big-calendar/lib/addons/dragAndDrop';
import moment from 'moment';
import { supabase } from '../lib/supabase';
import emailjs from 'emailjs-com';
import dayjs from 'dayjs';

import 'react-big-calendar/lib/css/react-big-calendar.css';
import 'react-big-calendar/lib/addons/dragAndDrop/styles.css';

const localizer = momentLocalizer(moment);
const DnDCalendar = withDragAndDrop(Calendar);

const SmartCalendar = ({ user }) => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAppointments = useCallback(async () => {
    try {
      setLoading(true);
      let query = supabase.from('appointments').select('*, doctor:doctors!inner(name, specialization)');
      
      if (user.role === 'Doctor') {
        query = query.eq('doctor_id', user.doctorId);
      } else if (user.role === 'Patient') {
        query = query.eq('patient_id', user.id);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Transform data for react-big-calendar
      // Rbc needs JS Date objects for start and end
      const formattedEvents = data.map(app => {
        const [hours, minutes] = app.time_slot.split(':');
        // Parse the date in local time
        const startDate = dayjs(app.date).hour(parseInt(hours)).minute(parseInt(minutes)).second(0).toDate();
        // Assuming 30 minute appointments
        const endDate = dayjs(startDate).add(30, 'minute').toDate();

        return {
          id: app.id,
          title: `${app.patient_name} - Dr. ${app.doctor.name}`,
          start: startDate,
          end: endDate,
          resource: app, // Store full appointment data for the drop handler
        };
      });

      setEvents(formattedEvents);
    } catch (err) {
      console.error("Error fetching for calendar:", err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchAppointments();
  }, [fetchAppointments]);

  const sendRescheduleEmail = async (appointment, newDate, newTime) => {
    if (!appointment.patient_email) return;

    try {
      const templateParams = {
        to_email: appointment.patient_email,
        to_name: appointment.patient_name,
        doctor_name: appointment.doctor.name,
        new_date: newDate,
        new_time: newTime,
        message: `Your appointment with Dr. ${appointment.doctor.name} has been rescheduled to ${newDate} at ${newTime}.`
      };

      await emailjs.send(
        import.meta.env.VITE_EMAILJS_SERVICE_ID,
        import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
        templateParams,
        import.meta.env.VITE_EMAILJS_PUBLIC_KEY
      );
      console.log("Email notification sent to", appointment.patient_email);
    } catch (err) {
      console.error("Failed to send email notification", err);
    }
  };

  const onEventDrop = async ({ event, start, end }) => {
    // Determine the new date and time slot format
    const newDateStr = dayjs(start).format('YYYY-MM-DD');
    const newTimeSlot = dayjs(start).format('HH:mm');
    const oldDateStr = event.resource.date;
    const oldTimeSlot = event.resource.time_slot;

    // Don't do anything if they dropped it on the exact same slot
    if (newDateStr === oldDateStr && newTimeSlot === oldTimeSlot) return;

    // Optimistically update the UI
    const updatedEvents = events.map(e => e.id === event.id ? { ...e, start, end } : e);
    setEvents(updatedEvents);

    try {
      // 1. Verify double booking
      const { data: existingApp, error: checkError } = await supabase
        .from('appointments')
        .select('id')
        .eq('doctor_id', event.resource.doctor_id)
        .eq('date', newDateStr)
        .eq('time_slot', newTimeSlot)
        .maybeSingle();

      if (checkError) throw checkError;
      if (existingApp) throw new Error('Time slot already booked for this doctor!');

      // 2. Update Supabase
      const { error: updateError } = await supabase
        .from('appointments')
        .update({ 
          date: newDateStr, 
          time_slot: newTimeSlot,
          status: 'Rescheduled'
        })
        .eq('id', event.id);

      if (updateError) throw updateError;

      // 3. Send Email
      await sendRescheduleEmail(event.resource, newDateStr, newTimeSlot);
      
      // Update the resource securely in our local state
      setEvents(prev => prev.map(e => {
        if (e.id === event.id) {
          return {
             ...e,
             resource: { ...e.resource, date: newDateStr, time_slot: newTimeSlot, status: 'Rescheduled' }
          };
        }
        return e;
      }));

    } catch (err) {
      alert(err.message || 'Failed to reschedule appointment');
      // Revert optimistic update
      fetchAppointments();
    }
  };

  if (loading) {
    return (
      <div className="w-full h-[600px] flex items-center justify-center bg-white rounded-2xl border border-gray-100 shadow-sm glass-card">
        <div className="w-8 h-8 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  // Custom event styles based on status
  const eventPropGetter = (event) => {
    let backgroundColor = '#0d9488'; // brand-600
    if (event.resource.status === 'Completed') backgroundColor = '#10b981'; // emerald-500
    if (event.resource.status === 'Cancelled') backgroundColor = '#ef4444'; // red-500
    if (event.resource.status === 'Rescheduled') backgroundColor = '#f59e0b'; // amber-500

    return {
      style: {
        backgroundColor,
        borderRadius: '8px',
        opacity: 0.9,
        color: 'white',
        border: 'none',
        display: 'block',
        fontSize: '0.85rem',
        fontWeight: 'bold',
        padding: '2px 8px'
      }
    };
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 glass-card">
      <DnDCalendar
        localizer={localizer}
        events={events}
        onEventDrop={user.role === 'Receptionist' ? onEventDrop : undefined}
        resizable={false}
        defaultView="week"
        views={['month', 'week', 'day']}
        step={30}
        timeslots={1}
        min={new Date(0, 0, 0, 8, 0, 0)}
        max={new Date(0, 0, 0, 18, 0, 0)}
        style={{ height: 600 }}
        eventPropGetter={eventPropGetter}
        popup
        selectable={false}
        tooltipAccessor={(e) => `${e.title}\nStatus: ${e.resource.status}\nNotes: ${e.resource.notes || 'None'}`}
      />
    </div>
  );
};

export default SmartCalendar;
