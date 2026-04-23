import React, { useState } from 'react';
import { db, storage } from '../lib/firebase';
import { collection, addDoc, doc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { User } from 'firebase/auth';
import { X, FileText } from 'lucide-react';

export default function MaintenanceForm({ user, vehicleId, onAdded, initialData, isRenewal }: { 
  user: User, 
  vehicleId: string, 
  onAdded: () => void,
  initialData?: any,
  isRenewal?: boolean
}) {
  const [type, setType] = useState(initialData?.type || 'service');
  const [date, setDate] = useState(isRenewal ? '' : (initialData?.date || ''));
  const [expiryDate, setExpiryDate] = useState(isRenewal ? '' : (initialData?.expiryDate || ''));
  const [reminderDaysBefore, setReminderDaysBefore] = useState(initialData && initialData.reminderDaysBefore !== undefined ? initialData.reminderDaysBefore : '21');
  const [company, setCompany] = useState(initialData?.company || '');
  
  const [existingDocs, setExistingDocs] = useState<{name: string, url: string}[]>(() => {
    if (isRenewal) return []; // Renewals shouldn't carry over the old document files
    if (initialData?.documents && Array.isArray(initialData.documents)) return initialData.documents;
    if (initialData?.documentUrl) return [{ name: 'Legacy Document', url: initialData.documentUrl }];
    return [];
  });
  
  const [files, setFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const handleDateChange = (val: string) => {
    setDate(val);
    if (!expiryDate && val) {
      const d = new Date(val);
      d.setFullYear(d.getFullYear() + 1);
      setExpiryDate(d.toISOString().split('T')[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles(prev => [...prev, ...Array.from(e.target.files!)]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUploading(true);
    let newUploadedDocs: {name: string, url: string}[] = [];

    try {
      for (const file of files) {
        const storageRef = ref(storage, `users/${user.uid}/vehicles/${vehicleId}/records/${Date.now()}_${file.name}`);
        const uploadTask = uploadBytesResumable(storageRef, file);
        await uploadTask;
        const url = await getDownloadURL(storageRef);
        newUploadedDocs.push({ name: file.name, url });
      }

      const finalDocs = [...existingDocs, ...newUploadedDocs];
      const data: any = { type, date, expiryDate, reminderDaysBefore: parseInt(reminderDaysBefore) || 0, documents: finalDocs, userId: user.uid };
      if (type === 'insurance') {
        data.company = company;
      }
      
      if (initialData?.id && !isRenewal) {
        // Normal update
        await updateDoc(doc(db, `users/${user.uid}/vehicles/${vehicleId}/records`, initialData.id), data);
      } else {
        // Add new record (either brand new or renewal)
        await addDoc(collection(db, `users/${user.uid}/vehicles/${vehicleId}/records`), data);
        if (isRenewal && initialData?.id) {
          // Archive the old record
          await updateDoc(doc(db, `users/${user.uid}/vehicles/${vehicleId}/records`, initialData.id), { archived: true });
        }
      }
      onAdded();
    } catch (e) { 
      console.error(e); 
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Type
          <select value={type} onChange={e => setType(e.target.value)} className="p-2.5 border border-gray-300 rounded-lg outline-none focus:border-brand-orange bg-white">
            {['service', 'maintenance', 'tax', 'mot', 'insurance'].map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
          </select>
        </label>
        {type === 'insurance' && (
          <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
            Insurance Company
            <input type="text" value={company} onChange={e => setCompany(e.target.value)} className="p-2.5 border border-gray-300 rounded-lg outline-none focus:border-brand-orange bg-white" placeholder="e.g. Geico, State Farm" required />
          </label>
        )}
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Date
          <input type="date" value={date} onChange={e => handleDateChange(e.target.value)} className="p-2.5 border border-gray-300 rounded-lg outline-none focus:border-brand-orange bg-white" required />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Expiry Date
          <input type="date" value={expiryDate} onChange={e => setExpiryDate(e.target.value)} className="p-2.5 border border-gray-300 rounded-lg outline-none focus:border-brand-orange bg-white" placeholder="Expiry Date" />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          Remind (Days before)
          <input type="number" value={reminderDaysBefore} onChange={e => setReminderDaysBefore(e.target.value)} className="p-2.5 border border-gray-300 rounded-lg outline-none focus:border-brand-orange bg-white" placeholder="Remind X days before" />
        </label>
        <div className="flex flex-col gap-1 text-sm font-medium text-gray-700 md:col-span-2">
          Documents (Optional)
          <input type="file" multiple onChange={handleFileChange} className="p-2 border border-gray-300 rounded-lg outline-none focus:border-brand-orange bg-white text-sm file:mr-4 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-brand-blue/10 file:text-brand-blue hover:file:bg-brand-blue/20" />
          
          {(existingDocs.length > 0 || files.length > 0) && (
            <div className="mt-2 space-y-2">
              {existingDocs.map((doc, idx) => (
                <div key={`existing-${idx}`} className="flex items-center justify-between text-xs bg-gray-50 border border-gray-200 p-2 rounded">
                  <div className="flex items-center gap-2 truncate">
                    <FileText className="w-4 h-4 text-brand-orange flex-none" />
                    <span className="truncate">{doc.name}</span>
                  </div>
                  <button type="button" onClick={() => setExistingDocs(prev => prev.filter((_, i) => i !== idx))} className="text-gray-400 hover:text-red-500 p-1">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {files.map((file, idx) => (
                <div key={`new-${idx}`} className="flex items-center justify-between text-xs bg-brand-blue/5 border border-brand-blue/20 p-2 rounded">
                  <div className="flex items-center gap-2 truncate">
                    <FileText className="w-4 h-4 text-brand-blue flex-none" />
                    <span className="truncate font-medium">{file.name}</span>
                  </div>
                  <button type="button" onClick={() => setFiles(prev => prev.filter((_, i) => i !== idx))} className="text-gray-400 hover:text-red-500 p-1">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <button type="submit" disabled={isUploading} className="bg-brand-blue text-white px-5 py-2.5 mt-2 rounded-lg font-medium hover:opacity-90 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center">
        {isUploading ? 'Uploading & Saving...' : (isRenewal ? 'Renew Record' : (initialData ? 'Update Record' : 'Save Record'))}
      </button>
    </form>
  );
}
