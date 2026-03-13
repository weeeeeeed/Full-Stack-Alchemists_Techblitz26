import React, { useContext } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthContext } from './context/AuthContext';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import CreateAppointment from './pages/CreateAppointment';
import AppointmentList from './pages/AppointmentList';
import PublicAppointmentCheck from './pages/PublicAppointmentCheck';
import TriageBot from './pages/TriageBot';
import Sidebar from './components/Sidebar';

const ProtectedRoute = ({ children, roleRequired }) => {
  const { user } = useContext(AuthContext);
  if (!user) return <Navigate to="/login" replace />;
  if (roleRequired) {
    const roles = Array.isArray(roleRequired) ? roleRequired : [roleRequired];
    if (!roles.includes(user.role)) {
      return <Navigate to="/dashboard" replace />;
    }
  }
  return children;
};

const AppLayout = ({ children }) => {
  const { user } = useContext(AuthContext);
  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-950 overflow-hidden relative transition-colors duration-300">
      <div className="bg-shape bg-brand-200 dark:bg-brand-800 w-96 h-96 top-[-10%] left-[-10%]"></div>
      <div className="bg-shape bg-teal-200 dark:bg-teal-800 w-96 h-96 bottom-[-10%] right-[-10%]" style={{ animationDelay: '2s' }}></div>
      
      {user && <Sidebar />}
      
      <div className="flex-1 flex flex-col overflow-y-auto z-10 p-6">
        {children}
      </div>
    </div>
  );
};

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/check/:id" element={<PublicAppointmentCheck />} />
        
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <AppLayout>
              <Dashboard />
            </AppLayout>
          </ProtectedRoute>
        } />
        
        <Route path="/appointments" element={
          <ProtectedRoute>
            <AppLayout>
              <AppointmentList />
            </AppLayout>
          </ProtectedRoute>
        } />
        
        <Route path="/appointments/create" element={
          <ProtectedRoute roleRequired={['Receptionist', 'Patient']}>
            <AppLayout>
              <CreateAppointment />
            </AppLayout>
          </ProtectedRoute>
        } />

        <Route path="/triage" element={
          <ProtectedRoute roleRequired={'Patient'}>
            <AppLayout>
              <TriageBot />
            </AppLayout>
          </ProtectedRoute>
        } />
        
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
