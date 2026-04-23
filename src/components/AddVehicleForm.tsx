import React, { useState } from 'react';
import { db } from '../lib/firebase';
import { collection, addDoc } from 'firebase/firestore';
import { User } from 'firebase/auth';

export default function AddVehicleForm({ user, onVehicleAdded }: { user: User, onVehicleAdded: () => void }) {
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [licensePlate, setLicensePlate] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, `users/${user.uid}/vehicles`), {
        make,
        model,
        year: parseInt(year),
        licensePlate,
        createdAt: new Date().toISOString(),
      });
      onVehicleAdded();
      setMake(''); setModel(''); setYear(''); setLicensePlate('');
    } catch (e) { console.error(e); }
  };

  return (
    <form onSubmit={handleSubmit} className="border border-brand-blue/10 p-5 rounded-xl bg-brand-blue/5 mb-6">
      <h3 className="font-bold text-brand-blue mb-4">New Vehicle Details</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Make
          <input placeholder="e.g. Toyota" value={make} onChange={e => setMake(e.target.value)} className="p-2.5 border border-gray-300 rounded-lg outline-none focus:border-brand-orange bg-white" required />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Model
          <input placeholder="e.g. Corolla" value={model} onChange={e => setModel(e.target.value)} className="p-2.5 border border-gray-300 rounded-lg outline-none focus:border-brand-orange bg-white" required />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Year
          <input placeholder="e.g. 2018" type="number" value={year} onChange={e => setYear(e.target.value)} className="p-2.5 border border-gray-300 rounded-lg outline-none focus:border-brand-orange bg-white" required />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          License Plate
          <input placeholder="e.g. ABC 123" value={licensePlate} onChange={e => setLicensePlate(e.target.value)} className="p-2.5 border border-gray-300 rounded-lg outline-none focus:border-brand-orange bg-white" required />
        </label>
      </div>
      <button type="submit" className="bg-brand-blue text-white px-5 py-2.5 mt-2 rounded-lg font-medium hover:bg-opacity-90 transition-all active:scale-95 w-full md:w-auto">
        Save Vehicle
      </button>
    </form>
  );
}
