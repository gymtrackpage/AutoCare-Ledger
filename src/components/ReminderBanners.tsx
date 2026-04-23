import { useEffect, useState } from 'react';
import { db } from '../lib/firebase';
import { collection, onSnapshot, query, getDocs } from 'firebase/firestore';
import { User } from 'firebase/auth';

export default function ReminderBanners({ user }: { user: User }) {
  const [reminders, setReminders] = useState<any[]>([]);

  useEffect(() => {
    async function fetchAllRecords() {
      const vehiclesSnapshot = await getDocs(collection(db, `users/${user.uid}/vehicles`));
      const allRecords: any[] = [];
      const today = new Date();

      for (const vehicleDoc of vehiclesSnapshot.docs) {
        const recordsSnapshot = await getDocs(collection(db, `users/${user.uid}/vehicles/${vehicleDoc.id}/records`));
        recordsSnapshot.docs.forEach(doc => {
          const data = doc.data();
          if (data.expiryDate && data.reminderDaysBefore && !data.archived) {
            const expiry = new Date(data.expiryDate);
            const diffDays = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
            if (diffDays >= 0 && diffDays <= data.reminderDaysBefore) {
              allRecords.push({ 
                id: doc.id, 
                ...data, 
                vehicle: `${vehicleDoc.data().make} ${vehicleDoc.data().model}`,
                daysRemaining: diffDays
              });
            }
          }
        });
      }
      setReminders(allRecords);
    }
    
    if (user) fetchAllRecords();
  }, [user]);

  if (reminders.length === 0) return null;

  return (
    <div className="flex flex-col gap-2 mb-6">
      {reminders.map(r => (
        <div key={r.id} className="bg-brand-orange/10 text-brand-blue p-4 rounded-lg border border-brand-orange/20">
          <strong>Reminder ({r.vehicle}):</strong> {r.type} expires in {r.daysRemaining} days (on {r.expiryDate}).
        </div>
      ))}
    </div>
  );
}
