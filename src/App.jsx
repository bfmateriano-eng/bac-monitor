import React, { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import Login from './Login';
import ProcurementForm from './ProcurementForm';
import AdminDashboard from './AdminDashboard';
import { LayoutDashboard, PlusCircle, LogOut, ShieldCheck, Loader2, UserCircle } from 'lucide-react';

export default function App() {
  const [session, setSession] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [activeTab, setActiveTab] = useState('staff');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // 1. Initial Session Check
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) fetchRole(session.user.id);
      else setLoading(false);
    });

    // 2. Listen for Auth Changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) {
        fetchRole(session.user.id);
      } else {
        setUserRole(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchRole = async (userId) => {
    try {
      // We force a slight delay or retry if the profile hasn't been created yet by the trigger
      const { data, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .maybeSingle(); // maybeSingle avoids throwing error if not found
      
      if (data && data.role) {
        const normalizedRole = data.role.toLowerCase().trim();
        setUserRole(normalizedRole);
        
        // Auto-navigate Secretary to their specific dashboard on login
        if (normalizedRole === 'secretary') {
          setActiveTab('admin');
        } else {
          setActiveTab('staff');
        }
      } else {
        // Fallback for new accounts where trigger might be slow
        setUserRole('staff');
        setActiveTab('staff');
      }
    } catch (err) {
      console.error("Error fetching role:", err);
      setUserRole('staff'); // Default to staff on error for safety
    } finally {
      setLoading(false);
    }
  };

  // While checking auth or fetching roles, show the loading screen
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center">
        <Loader2 className="animate-spin text-indigo-600 mb-4" size={40} />
        <p className="text-slate-500 font-bold text-xs uppercase tracking-widest">Verifying Credentials...</p>
      </div>
    );
  }

  // If no session is active, show the Login screen
  if (!session) {
    return <Login onLoginSuccess={() => setLoading(true)} />;
  }

  // Role constants
  const isSecretary = userRole === 'secretary';

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* SIDEBAR */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col p-6 fixed h-full border-r border-slate-800 shadow-2xl z-20">
        <div className="mb-10">
          <h1 className="text-xl font-black italic uppercase tracking-tighter flex items-center gap-2">
            <ShieldCheck className="text-indigo-500" size={24} /> BAC MONITOR
          </h1>
          
          <div className="mt-6 p-4 bg-slate-800/40 rounded-2xl border border-slate-700/50">
            <div className="flex items-center gap-2 mb-2">
              <UserCircle size={14} className="text-indigo-400" />
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Active Session</p>
            </div>
            <p className="text-xs font-bold text-white truncate mb-2">{session?.user?.email}</p>
            <span className={`text-[9px] font-black uppercase px-2 py-1 rounded-lg ${
              isSecretary ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-300'
            }`}>
              {isSecretary ? 'Authorized Secretary' : 'Secretariat Staff'}
            </span>
          </div>
        </div>
        
        <nav className="space-y-2 flex-1">
          {/* STAFF TAB: Accessible to both roles */}
          <button 
            onClick={() => setActiveTab('staff')}
            className={`w-full flex items-center gap-3 p-4 rounded-2xl font-bold text-sm transition-all duration-200 ${
              activeTab === 'staff' 
              ? 'bg-indigo-600 shadow-lg shadow-indigo-900/50 text-white' 
              : 'hover:bg-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <PlusCircle size={20} /> Data Entry
          </button>

          {/* SECRETARY TAB: Physically restricted to 'secretary' role */}
          {isSecretary && (
            <button 
              onClick={() => setActiveTab('admin')}
              className={`w-full flex items-center gap-3 p-4 rounded-2xl font-bold text-sm transition-all duration-200 animate-in slide-in-from-left-2 ${
                activeTab === 'admin' 
                ? 'bg-indigo-600 shadow-lg shadow-indigo-900/50 text-white' 
                : 'hover:bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <LayoutDashboard size={20} /> Secretary Dashboard
            </button>
          )}
        </nav>

        {/* Footer Sidebar Actions */}
        <div className="mt-auto space-y-4">
          <div className="pt-4 border-t border-slate-800">
            <button 
              onClick={async () => {
                setLoading(true);
                await supabase.auth.signOut();
              }}
              className="w-full flex items-center gap-3 p-4 text-slate-500 font-bold text-sm hover:text-red-400 hover:bg-red-500/10 rounded-2xl transition-all group"
            >
              <LogOut size={20} className="group-hover:-translate-x-1 transition-transform" /> Sign Out
            </button>
          </div>
          <p className="text-[9px] text-center text-slate-600 font-bold uppercase tracking-widest">
            v2.1 Build • Secure Access
          </p>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 ml-64 p-10 bg-slate-50 min-h-screen">
        <div className="max-w-7xl mx-auto">
          {/* HARD GATE: Prevents URL or State hacking for non-secretaries */}
          {activeTab === 'admin' && !isSecretary ? (
            <div className="flex flex-col items-center justify-center h-[70vh] text-center bg-white rounded-[3rem] border border-slate-200 shadow-sm">
              <div className="bg-red-50 p-6 rounded-full mb-4">
                <ShieldCheck size={64} className="text-red-500" />
              </div>
              <h2 className="text-2xl font-black text-slate-800 uppercase italic tracking-tight">Access Restricted</h2>
              <p className="text-slate-500 mt-2 max-w-xs mx-auto">This terminal is reserved for the BAC Secretary. Your account lacks the necessary clearance.</p>
              <button 
                onClick={() => setActiveTab('staff')} 
                className="mt-8 px-8 py-3 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all shadow-xl"
              >
                Return to Authorized Area
              </button>
            </div>
          ) : (
            /* RENDERING LOGIC */
            <div className="animate-in fade-in duration-500">
              {activeTab === 'staff' ? <ProcurementForm /> : <AdminDashboard />}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}