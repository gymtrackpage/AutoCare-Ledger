import { useEffect, useState } from 'react';
import { db } from '../lib/firebase';
import { collection, onSnapshot, query } from 'firebase/firestore';
import { User } from 'firebase/auth';
import MaintenanceForm from './MaintenanceForm';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';

export default function VehicleDetails({ user, vehicleId }: { user: User, vehicleId: string }) {
  const [records, setRecords] = useState<any[]>([]);
  const [activeRecordAction, setActiveRecordAction] = useState<{record: any, type: 'edit' | 'renew'} | null>(null);

  useEffect(() => {
    const q = query(collection(db, `users/${user.uid}/vehicles/${vehicleId}/records`));
    return onSnapshot(q, (snapshot) => {
      const recs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      // Sort so most recent is first
      recs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      setRecords(recs);
    });
  }, [user, vehicleId]);

  const activeRecords = records.filter(r => !r.archived);
  const archivedRecords = records.filter(r => r.archived);

  const renderRecordItem = (r: any) => {
    const docs = r.documents || (r.documentUrl ? [{ name: 'Document', url: r.documentUrl }] : []);
    return (
      <li key={r.id} className={`text-sm p-4 border ${r.archived ? 'border-gray-100 bg-gray-50 opacity-80' : 'border-gray-200 bg-white'} rounded-xl shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3`}>
        <div className="w-full sm:w-auto overflow-hidden">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-bold text-brand-blue block">{r.type.toUpperCase()}</span>
            {r.archived && <span className="bg-gray-200 text-gray-600 px-2 py-0.5 rounded text-xs font-semibold">Archived</span>}
            {r.type === 'insurance' && r.company && <span className="bg-brand-orange/10 text-brand-orange px-2 py-0.5 rounded text-xs font-semibold">{r.company}</span>}
          </div>
          <span className="text-gray-600 block">Date: {r.date} (Expires: {r.expiryDate || 'N/A'})</span>
          
          {docs.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {docs.map((d: any, idx: number) => (
                <a key={idx} href={d.url} target="_blank" className="text-xs bg-brand-orange/10 text-brand-orange hover:bg-brand-orange/20 px-2 py-1 rounded-md font-medium truncate max-w-[200px]" rel="noreferrer">
                  {d.name.length > 25 ? d.name.substring(0, 22) + '...' : d.name}
                </a>
              ))}
            </div>
          )}
        </div>
        <div className="flex gap-2 shrink-0">
          {!r.archived && (
            <button onClick={() => setActiveRecordAction({record: r, type: 'renew'})} className="text-xs font-medium text-white bg-green-600 px-3 py-1.5 rounded-lg hover:bg-green-700 transition-all">Renew</button>
          )}
          <button onClick={() => setActiveRecordAction({record: r, type: 'edit'})} className={`text-xs font-medium px-3 py-1.5 rounded-lg transition-all ${r.archived ? 'text-gray-600 bg-gray-200 hover:bg-gray-300' : 'text-brand-blue bg-brand-blue/10 hover:bg-brand-blue/20'}`}>Edit</button>
        </div>
      </li>
    );
  };

  return (
    <div className="mt-4 border-t pt-4">
      <h4 className="font-semibold mb-3">Maintenance Records</h4>
      
      {activeRecords.length > 0 && (
        <div className="mb-6">
          <h5 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Active</h5>
          <ul className="space-y-3">
            {activeRecords.map(renderRecordItem)}
          </ul>
        </div>
      )}

      {archivedRecords.length > 0 && (
        <div>
          <h5 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Archived History</h5>
          <ul className="space-y-3">
            {archivedRecords.map(renderRecordItem)}
          </ul>
        </div>
      )}

      {records.length === 0 && <p className="text-sm text-gray-500">No records yet.</p>}

      <AnimatePresence>
        {activeRecordAction && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={() => setActiveRecordAction(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: "spring", duration: 0.3 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center p-5 border-b border-gray-100">
                <h5 className="font-bold text-xl text-brand-blue">
                  {activeRecordAction.type === 'renew' ? 'Renew Record' : 'Edit Record'}
                </h5>
                <button 
                  onClick={() => setActiveRecordAction(null)} 
                  className="text-gray-400 hover:text-red-500 transition-colors p-1.5 rounded-full hover:bg-red-50 focus:outline-none"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-5 overflow-y-auto">
                <MaintenanceForm 
                  user={user} 
                  vehicleId={vehicleId} 
                  initialData={activeRecordAction.record} 
                  isRenewal={activeRecordAction.type === 'renew'}
                  onAdded={() => setActiveRecordAction(null)} 
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
