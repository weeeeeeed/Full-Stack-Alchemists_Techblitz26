import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { generateTriageResponse } from '../lib/groq';
import { supabase } from '../lib/supabase';
import { Send, Bot, User, AlertCircle, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

const TriageBot = () => {
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: 'ai',
      content: "Hello! I'm the ClinicFlow AI Triage Assistant. I can help evaluate your symptoms and recommend the next steps. What brings you in today?"
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [doctorsContext, setDoctorsContext] = useState('');
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const { data, error } = await supabase.from('doctors').select('name, specialization');
        if (error) throw error;
        
        if (data && data.length > 0) {
          const docList = data.map(d => `- Dr. ${d.name} (${d.specialization})`).join('\n');
          setDoctorsContext(`\n\nHere is the current list of available doctors at ClinicFlow:\n${docList}\n\nIf you recommend booking an appointment, please mention the appropriate doctor by name and specialty based on the patient's symptoms.`);
        }
      } catch (err) {
        console.error('Failed to load doctors context:', err);
      }
    };
    fetchDoctors();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessageText = input.trim();
    const newUserMessage = { id: Date.now(), role: 'user', content: userMessageText };
    
    // Add user message to UI immediately
    setMessages(prev => [...prev, newUserMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // Build the history we will send to the AI
      const historyToSend = [...messages, newUserMessage].map(m => ({
        role: m.role,
        content: m.content
      }));

      // If we have doctor context, inject it transparently into the very first AI message.
      // This is passed to the AI but hidden from the user's UI.
      const apiHistory = [...historyToSend];
      if (doctorsContext && apiHistory.length > 0 && apiHistory[0].role === 'ai') {
         apiHistory[0] = {
           ...apiHistory[0],
           content: apiHistory[0].content + doctorsContext
         };
      }

      const aiResponseText = await generateTriageResponse(apiHistory);
      
      setMessages(prev => [
        ...prev, 
        { id: Date.now() + 1, role: 'ai', content: aiResponseText }
      ]);
    } catch (error) {
      setMessages(prev => [
        ...prev, 
        { 
          id: Date.now() + 1, 
          role: 'ai', 
          content: `**Error:** ${error.message}` 
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-4xl mx-auto w-full h-[calc(100vh-6rem)] flex flex-col"
    >
      <div className="mb-4 shrink-0">
        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight flex items-center gap-3">
          <Bot className="text-brand-600" size={32} />
          AI Triage Assistant
        </h1>
        <p className="text-gray-500 mt-2 font-medium flex items-center gap-2">
          <AlertCircle size={16} className="text-orange-500" />
          For medical emergencies, call 911 immediately. This is not a substitute for a doctor.
        </p>
      </div>

      <div className="glass-card flex-1 flex flex-col overflow-hidden shadow-lg border border-gray-100">
        {/* Chat Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 bg-gray-50/30">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`flex max-w-[85%] md:max-w-[75%] gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                  
                  {/* Avatar */}
                  <div className={`shrink-0 w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center shadow-sm ${
                    msg.role === 'user' ? 'bg-brand-600 text-white' : 'bg-white border border-gray-200 text-brand-600'
                  }`}>
                    {msg.role === 'user' ? <User size={18} /> : <Bot size={20} />}
                  </div>

                  {/* Message Bubble */}
                  <div className={`p-4 rounded-2xl ${
                    msg.role === 'user' 
                      ? 'bg-brand-600 text-white rounded-tr-sm shadow-md shadow-brand-500/20' 
                      : 'bg-white text-gray-800 rounded-tl-sm shadow-sm border border-gray-100'
                  }`}>
                    {msg.role === 'user' ? (
                      <p className="whitespace-pre-wrap text-sm md:text-base">{msg.content}</p>
                    ) : (
                      <div className="prose prose-sm md:prose-base prose-brand max-w-none">
                         <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
            
            {/* Loading Indicator */}
            {isLoading && (
               <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex justify-start"
              >
                <div className="flex max-w-[85%] gap-3 flex-row">
                  <div className="shrink-0 w-8 h-8 md:w-10 md:h-10 rounded-full flex items-center justify-center shadow-sm bg-white border border-gray-200 text-brand-600">
                    <Bot size={20} />
                  </div>
                  <div className="p-4 rounded-2xl bg-white text-gray-800 rounded-tl-sm shadow-sm border border-gray-100 flex items-center gap-2">
                    <Loader2 className="animate-spin text-brand-500" size={20} />
                    <span className="text-sm font-medium text-gray-500 animate-pulse">Analyzing symptoms...</span>
                  </div>
                </div>
              </motion.div>
            )}
            
          </AnimatePresence>
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-white border-t border-gray-100 shrink-0">
          <form onSubmit={handleSubmit} className="flex gap-3 relative">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Describe your symptoms in detail..."
              disabled={isLoading}
              className="flex-1 p-4 pr-14 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-brand-500 outline-none font-medium transition-all disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="absolute right-2 top-2 bottom-2 aspect-square flex items-center justify-center bg-brand-600 text-white rounded-xl hover:bg-brand-700 transition-colors disabled:opacity-50 disabled:hover:bg-brand-600"
            >
              <Send size={18} className={input.trim() && !isLoading ? "ml-1" : ""} />
            </button>
          </form>
        </div>
      </div>
    </motion.div>
  );
};

export default TriageBot;
