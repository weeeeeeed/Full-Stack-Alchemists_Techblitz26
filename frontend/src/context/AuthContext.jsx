import React, { createContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (authId) => {
    const { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authId)
      .maybeSingle();

    if (error) {
      console.error('Error fetching profile:', error);
      return null;
    }

    if (!profile) {
      return null;
    }

    // Attempt to fetch doctorId if role is Doctor
    let doctorId = null;
    if (profile.role === 'Doctor') {
      const { data: doc } = await supabase
        .from('doctors')
        .select('*')
        .eq('profile_id', authId)
        .maybeSingle();
      if (doc) doctorId = doc.id;
    }

    return { ...profile, doctorId };
  };

  useEffect(() => {
    const getSession = async () => {
      try {
        // Enforce a 3-second timeout so the app doesn't hang forever
        const sessionPromise = supabase.auth.getSession();
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Supabase session timeout')), 3000)
        );
        
        const { data: { session }, error } = await Promise.race([sessionPromise, timeoutPromise]);
        if (error) console.error("Session error:", error);
        
        if (session?.user) {
          const profileData = await fetchProfile(session.user.id);
          setUser(profileData);
        }
      } catch (err) {
        console.error("Auth initialization error:", err);
      } finally {
        setLoading(false);
      }
    };

    getSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        const profileData = await fetchProfile(session.user.id);
        setUser(profileData);
      } else {
        setUser(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const login = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    
    const profileData = await fetchProfile(data.user.id);
    setUser(profileData);
    return profileData;
  };

  const register = async (userData) => {
    // 1. Register Auth User
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: userData.email,
      password: userData.password,
    });

    if (authError) throw authError;
    if (!authData.user) throw new Error("Registration failed - no user returned");

    // 2. Create Profile
    const { error: profileError } = await supabase
      .from('profiles')
      .insert([
        { 
          id: authData.user.id, 
          name: userData.name, 
          email: userData.email, 
          role: userData.role 
        }
      ]);
      
    if (profileError) throw profileError;

    // 3. Create Doctor entry if needed
    let doctorId = null;
    if (userData.role === 'Doctor') {
      const { data: docData, error: docError } = await supabase
        .from('doctors')
        .insert([
          { 
            profile_id: authData.user.id, 
            name: userData.name, 
            specialization: userData.specialization 
          }
        ])
        .select()
        .single();
        
      if (docError) throw docError;
      if (docData) doctorId = docData.id;
    }

    const newProfile = { id: authData.user.id, name: userData.name, email: userData.email, role: userData.role, doctorId };
    setUser(newProfile);
    return newProfile;
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading }}>
      {!loading ? children : (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center transition-colors duration-300">
          <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      )}
    </AuthContext.Provider>
  );
};
