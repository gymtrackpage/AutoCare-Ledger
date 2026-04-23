/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Shield, CarFront } from 'lucide-react';
import { useState, useEffect } from 'react';
import { auth } from './lib/firebase';
import { signInWithPopup, GoogleAuthProvider, signOut, onAuthStateChanged, User } from 'firebase/auth';
import AddVehicleForm from './components/AddVehicleForm';
import VehicleList from './components/VehicleList';
import ReminderBanners from './components/ReminderBanners';
import TimelineView from './components/TimelineView';
import InstallPrompt from './components/InstallPrompt';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [activeTab, setActiveTab] = useState<'garage' | 'timeline'>('garage');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error('Login failed', error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Logout failed', error);
    }
  };

  return (
    <div className="h-screen bg-gray-100 p-4 font-sans text-brand-blue flex flex-col overflow-hidden">
      <header className="flex-none mb-4 flex justify-between items-center bg-white p-4 rounded-xl shadow-sm border border-gray-200">
        <div className="flex items-center gap-3">
          <div className="relative w-10 h-10 bg-brand-blue/10 rounded border border-brand-blue/20 flex flex-col items-center justify-center text-brand-blue">
             <Shield className="w-8 h-8 text-brand-orange absolute opacity-20" />
             <CarFront className="w-6 h-6 text-brand-blue z-10" />
          </div>
           <h1 className="text-xl font-bold tracking-tight">AutoCare Ledger</h1>
        </div>
        <div>
          {user ? (
            <button
              onClick={handleLogout}
              className="bg-gray-100 px-3 py-1.5 rounded-lg font-medium text-xs text-brand-blue hover:bg-gray-200 transition-all active:scale-95"
            >
              Sign out
            </button>
          ) : (
            <button
              onClick={handleLogin}
              className="bg-brand-orange text-white px-3 py-1.5 rounded-lg font-medium text-xs hover:opacity-90 shadow-sm transition-all active:scale-95"
            >
              Sign in
            </button>
          )}
        </div>
      </header>
      <main className="flex-1 overflow-y-auto space-y-4 pb-12">
        {user ? (
          <>
            <ReminderBanners user={user} />
            
            <div className="flex gap-2 bg-gray-200/50 p-1 rounded-xl w-full max-w-sm mx-auto md:mx-0">
               <button 
                 onClick={() => setActiveTab('garage')} 
                 className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${activeTab === 'garage' ? 'bg-white text-brand-blue shadow-sm' : 'text-gray-500 hover:text-brand-blue hover:bg-white/50'}`}
               >
                 Garage View
               </button>
               <button 
                 onClick={() => setActiveTab('timeline')} 
                 className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${activeTab === 'timeline' ? 'bg-white text-brand-blue shadow-sm' : 'text-gray-500 hover:text-brand-blue hover:bg-white/50'}`}
               >
                 Timeline
               </button>
            </div>

            {activeTab === 'garage' ? (
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
                <div className='flex justify-between items-center mb-4'>
                  <h2 className="text-lg font-bold">Garage</h2>
                  <button 
                    onClick={() => setShowAddForm(!showAddForm)}
                    className="bg-brand-orange text-white px-3 py-1.5 rounded-lg font-medium text-xs hover:opacity-90 transition-all active:scale-95"
                  >
                    {showAddForm ? 'Close' : '+ Add Vehicle'}
                  </button>
                </div>
                {showAddForm && <AddVehicleForm user={user} onVehicleAdded={() => setShowAddForm(false)} />}
                <VehicleList user={user} />
              </div>
            ) : (
              <TimelineView user={user} />
            )}
          </>
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-8 text-center mt-10">
            <h2 className="text-lg font-bold mb-4">Welcome Back</h2>
            <div className="flex justify-center mb-6">
              <div className="relative w-24 h-24 bg-brand-blue/5 rounded-2xl border border-brand-blue/10 flex flex-col items-center justify-center text-brand-blue">
                 <Shield className="w-20 h-20 text-brand-orange absolute opacity-20" />
                 <CarFront className="w-12 h-12 text-brand-blue z-10" />
              </div>
            </div>
            <p className="text-gray-600 text-sm max-w-sm mx-auto mb-6">Securely log in to view your maintenance history, track costs, and get upcoming reminders.</p>
            <button
              onClick={handleLogin}
              className="bg-brand-blue text-white w-full max-w-xs mx-auto block py-3 rounded-xl font-medium hover:opacity-95 shadow-lg transition-all active:scale-95"
            >
              Continue with Google
            </button>
          </div>
        )}
      </main>
      <InstallPrompt />
    </div>
  );
}
