import React from 'react';
import { motion } from 'framer-motion';
import { Share2, Clock, CalendarCheck, ShieldCheck, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const FeatureCard = ({ icon: Icon, title, desc, delay }) => (
  <motion.div 
    initial={{ opacity: 0, y: 50 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.6 }}
    className="glass-card glow-card p-6 flex flex-col items-center text-center"
  >
    <div className="w-16 h-16 rounded-full bg-brand-100 dark:bg-brand-900/40 flex items-center justify-center text-brand-600 dark:text-brand-400 mb-4">
      <Icon size={32} />
    </div>
    <h3 className="text-xl font-bold text-gray-800 dark:text-gray-100 mb-2">{title}</h3>
    <p className="text-gray-600 dark:text-gray-400">{desc}</p>
  </motion.div>
);

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col relative overflow-hidden transition-colors duration-300">
      {/* Animated Background Shapes */}
      <div className="bg-shape bg-brand-200 dark:bg-brand-800 w-96 h-96 top-[-10%] left-[-10%]"></div>
      <div className="bg-shape bg-teal-200 dark:bg-teal-800 w-[500px] h-[500px] bottom-[-20%] right-[-10%] animate-pulse" style={{ animationDelay: '2s' }}></div>
      <div className="bg-shape bg-brand-100 dark:bg-brand-900 w-72 h-72 top-[40%] left-[20%] opacity-50"></div>

      <nav className="glass sticky top-0 z-50 px-8 py-4 flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-2">
          <div className="bg-gradient-to-br from-brand-500 to-teal-400 text-white p-2 rounded-lg">
            <Share2 size={24} />
          </div>
          <span className="text-2xl font-black bg-clip-text text-transparent bg-gradient-to-r from-brand-600 to-teal-500">
            ClinicFlow
          </span>
        </div>
        <div className="flex gap-4">
          <Link to="/login" className="px-5 py-2 text-brand-700 dark:text-brand-300 font-semibold hover:bg-brand-50 dark:hover:bg-brand-900/30 rounded-lg transition-colors">
            Login
          </Link>
          <Link to="/login" className="px-5 py-2 bg-gradient-to-r from-brand-600 to-teal-500 text-white font-semibold rounded-lg shadow-lg hover:shadow-xl hover:scale-105 transition-all">
            Get Started
          </Link>
        </div>
      </nav>

      <main className="flex-1 flex flex-col items-center justify-center px-4 z-10 text-center mt-16 mb-24 cursor-default">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="max-w-4xl"
        >
          <h1 className="text-6xl md:text-7xl font-extrabold text-gray-900 dark:text-gray-100 tracking-tight leading-tight mb-6 drop-shadow-sm">
             Smart Clinic Scheduling<br/>
             <span className="gradient-text">Powered by Automation</span>
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-400 mb-10 max-w-2xl mx-auto leading-relaxed">
            Eliminate double bookings, streamline reception workflows, and give your doctors the clarity they need. A complete solution for modern healthcare clinics.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link to="/login">
              <motion.button 
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="group flex items-center gap-2 px-8 py-4 bg-brand-600 text-white rounded-full font-bold text-lg shadow-xl shadow-brand-500/30 hover:bg-brand-700 transition-colors"
              >
                Start Managing Appointments 
                <ArrowRight className="group-hover:translate-x-1 transition-transform" />
              </motion.button>
            </Link>
          </div>
        </motion.div>

        <div className="mt-32 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl w-full px-6">
          <FeatureCard 
            icon={CalendarCheck} 
            title="Appointment Booking" 
            desc="Intuitive interface for receptionists to quickly book patient slots." 
            delay={0.2} 
          />
          <FeatureCard 
            icon={Clock} 
            title="Schedule Management" 
            desc="Automated conflict detection prevents overlapping appointments." 
            delay={0.4} 
          />
          <FeatureCard 
            icon={ShieldCheck} 
            title="Easy Rescheduling" 
            desc="Seamlessly drag or update appointments with real-time availability." 
            delay={0.6} 
          />
        </div>
      </main>
    </div>
  );
};

export default LandingPage;
