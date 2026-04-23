import { useEffect, useState } from 'react';
import { db } from '../lib/firebase';
import { collection, getDocs } from 'firebase/firestore';
import { User } from 'firebase/auth';
import { CalendarClock, AlertTriangle, CheckCircle2 } from 'lucide-react';

export default function TimelineView({ user }: { user: User }) {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const vSnap = await getDocs(collection(db, `users/${user.uid}/vehicles`));
        let allRecords: any[] = [];
        
        for (const vDoc of vSnap.docs) {
          const vData = vDoc.data();
          const rSnap = await getDocs(collection(db, `users/${user.uid}/vehicles/${vDoc.id}/records`));
          rSnap.docs.forEach(rDoc => {
            const rData = rDoc.data();
            if (rData.expiryDate && !rData.archived) {
              allRecords.push({
                id: rDoc.id,
                ...rData,
                vehicleName: `${vData.make} ${vData.model} (${vData.licensePlate})`
              });
            }
          });
        }

        const todayStr = new Date().toISOString().split('T')[0];
        
        // Add a fake event to represent "Today" on the timeline
        allRecords.push({
          id: 'timeline-today-marker',
          isTodayMarker: true,
          expiryDate: todayStr
        });

        // Sort chronologically
        allRecords.sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime());
        setEvents(allRecords);
      } catch (error) {
        console.error("Failed to load timeline records:", error);
      } finally {
        setLoading(false);
      }
    }
    
    if (user) fetchData();
  }, [user]);

  if (loading) {
    return <div className="p-8 text-center text-gray-500">Loading timeline...</div>;
  }

  if (events.length <= 1) { // Only the 'today' marker exists
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
        <h2 className="text-xl font-bold mb-2 text-brand-blue">No Timeline Data</h2>
        <p className="text-gray-500">Add maintenance records with expiry dates to see them on your timeline.</p>
      </div>
    );
  }

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 md:p-8">
      <h2 className="text-2xl font-bold mb-8 text-brand-blue">Service & Expiry Timeline</h2>
      
      <div className="relative border-l-2 border-brand-blue/20 ml-4 md:ml-8 space-y-8 pb-8">
        
        {events.map((ev, idx) => {
          if (ev.isTodayMarker) {
            return (
              <div key={ev.id} className="relative pl-8 my-8">
                <div className="absolute -left-3.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full border-4 border-white bg-green-500 flex items-center justify-center shadow-sm z-10">
                   <div className="w-2 h-2 bg-white rounded-full"></div>
                </div>
                <div className="bg-green-50 border border-green-200 text-green-800 rounded-lg px-4 py-2 inline-block font-bold shadow-sm">
                  Today: {ev.expiryDate}
                </div>
              </div>
            );
          }

          const isPast = ev.expiryDate < todayStr;
          const remainingDays = (new Date(ev.expiryDate).getTime() - new Date(todayStr).getTime()) / (1000 * 3600 * 24);
          const isSoon = !isPast && remainingDays <= 30;
          
          return (
            <div key={ev.id} className="relative pl-8">
              {/* Timeline Marker Dot */}
              <div className={`absolute -left-4 top-1 w-8 h-8 rounded-full border-4 border-white flex items-center justify-center shadow-sm z-10
                ${isPast ? 'bg-red-500' : isSoon ? 'bg-brand-orange' : 'bg-brand-blue'}
              `}>
                {isPast ? <AlertTriangle className="w-4 h-4 text-white" /> : isSoon ? <CalendarClock className="w-4 h-4 text-white" /> : <CheckCircle2 className="w-4 h-4 text-white" />}
              </div>
              
              {/* Event Card */}
              <div className={`border rounded-xl p-5 shadow-sm transition-shadow hover:shadow-md
                 ${isPast ? 'bg-red-50 border-red-100' : isSoon ? 'bg-brand-orange/5 border-brand-orange/20' : 'bg-gray-50 border-gray-200'}
              `}>
                <div className="flex justify-between items-start mb-3">
                  <span className={`text-xs font-bold px-2.5 py-1 rounded uppercase tracking-wider
                    ${isPast ? 'bg-red-100 text-red-700' : isSoon ? 'bg-brand-orange/20 text-brand-orange' : 'bg-brand-blue/10 text-brand-blue'}
                  `}>
                    Due: {ev.expiryDate}
                  </span>
                  <span className="text-sm font-medium text-gray-500">
                    {isPast ? 'Overdue' : isSoon ? 'Due Soon' : 'Upcoming'}
                  </span>
                </div>
                <h3 className="font-bold text-lg text-brand-blue">{ev.type.toUpperCase()}</h3>
                <p className="text-brand-blue font-medium">{ev.vehicleName}</p>
                <div className="flex flex-col mt-3 pt-3 border-t border-black/5 gap-2">
                   <p className="text-gray-500 text-sm">Record applied: {ev.date}</p>
                   
                   {(() => {
                     const docs = ev.documents || (ev.documentUrl ? [{ name: 'Document', url: ev.documentUrl }] : []);
                     if (docs.length === 0) return null;
                     return (
                       <div className="flex flex-wrap gap-2">
                         {docs.map((d: any, idx: number) => (
                           <a key={idx} href={d.url} target="_blank" className="text-xs bg-brand-orange/10 text-brand-orange hover:bg-brand-orange/20 px-2 py-1 rounded-md font-medium truncate max-w-[200px]" rel="noreferrer">
                             {d.name.length > 25 ? d.name.substring(0, 22) + '...' : d.name}
                           </a>
                         ))}
                       </div>
                     );
                   })()}
                </div>
              </div>
            </div>
          )
        })}

      </div>
    </div>
  )
}
