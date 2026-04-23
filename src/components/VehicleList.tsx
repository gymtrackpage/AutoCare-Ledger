import { useEffect, useState } from 'react';
import { db } from '../lib/firebase';
import { collection, onSnapshot, query } from 'firebase/firestore';
import { User } from 'firebase/auth';
import MaintenanceForm from './MaintenanceForm';
import VehicleDetails from './VehicleDetails';
import Modal from './Modal';

export default function VehicleList({ user }: { user: User }) {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<string | null>(null);
  const [addingRecord, setAddingRecord] = useState<string | null>(null);

  useEffect(() => {
    const q = query(collection(db, `users/${user.uid}/vehicles`));
    return onSnapshot(q, (snapshot) => {
      const vks = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setVehicles(vks);
    });
  }, [user]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {vehicles.map(v => (
        <div key={v.id} className="border p-4 rounded-lg shadow-sm cursor-pointer hover:bg-gray-50 bg-white"
             onClick={() => setSelectedVehicle(selectedVehicle === v.id ? null : v.id)}>
          <h3 className="font-bold text-lg">{v.make} {v.model} ({v.year})</h3>
          <p className="text-sm text-gray-600">Plate: {v.licensePlate}</p>
          
          {selectedVehicle === v.id && (
            <div onClick={e => e.stopPropagation()} className="mt-4 pt-4 border-t">
              <VehicleDetails user={user} vehicleId={v.id} />
              <button onClick={() => setAddingRecord(v.id)}
                className="text-sm bg-brand-orange text-white px-3 py-1.5 mt-4 rounded-lg font-medium hover:opacity-90 transition-all active:scale-95 w-full md:w-auto">
                + Add Record
              </button>
            </div>
          )}
        </div>
      ))}
      <Modal isOpen={!!addingRecord} onClose={() => setAddingRecord(null)} title="Add Maintenance Record">
        {addingRecord && <MaintenanceForm user={user} vehicleId={addingRecord} onAdded={() => setAddingRecord(null)} />}
      </Modal>
    </div>
  );
}
