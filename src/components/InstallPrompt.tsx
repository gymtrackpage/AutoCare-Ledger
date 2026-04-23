import { useState, useEffect } from 'react';
import { Download, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isInstalled, setIsInstalled] = useState(true); // Default to true to prevent flash

  useEffect(() => {
    // Check if already in standalone mode
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || ('standalone' in window.navigator && (window.navigator as any).standalone);
    const hasDismissed = localStorage.getItem('hideInstallBanner') === 'true';

    setIsInstalled(isStandalone);

    // Detect iOS for custom instructions since it doesn't support beforeinstallprompt natively
    const ua = window.navigator.userAgent;
    const isIOSDevice = /iPad|iPhone|iPod/.test(ua) && !(window as any).MSStream;
    setIsIOS(isIOSDevice);

    if (!isStandalone && !hasDismissed) {
      if (isIOSDevice) {
        // iOS doesn't fire beforeinstallprompt. Show the instruction banner immediately.
        setShowPrompt(true);
      } else {
        // Wait for Chrome/Edge to fire the event
        const handleBeforeInstallPrompt = (e: Event) => {
          e.preventDefault();
          setDeferredPrompt(e);
          setShowPrompt(true);
        };
        window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

        return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      }
    }
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setShowPrompt(false);
      }
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem('hideInstallBanner', 'true');
  };

  if (isInstalled) return null;

  return (
    <AnimatePresence>
      {showPrompt && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="fixed bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 bg-white border border-gray-200 shadow-2xl rounded-2xl p-4 z-50 flex gap-4 items-start"
        >
          <div className="bg-brand-blue/10 p-2.5 rounded-xl shrink-0">
            <Download className="w-6 h-6 text-brand-blue" />
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-gray-900 text-sm mb-1">Install AutoCare Ledger</h3>
            {isIOS ? (
              <p className="text-xs text-gray-500 font-medium leading-relaxed">
                To install this app on your iOS device, tap the <strong>Share</strong> icon and then select <strong>"Add to Home Screen"</strong>.
              </p>
            ) : (
              <p className="text-xs text-gray-500 font-medium mb-3">Install this app on your device for quick access and offline features.</p>
            )}
            
            {!isIOS && (
              <div className="flex gap-2">
                 <button 
                   onClick={handleInstallClick}
                   className="bg-brand-blue text-white text-xs font-bold px-4 py-2 rounded-lg hover:opacity-90 transition-opacity"
                 >
                   Install App
                 </button>
                 <button 
                   onClick={handleDismiss}
                   className="bg-gray-100 text-gray-600 text-xs font-bold px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors"
                 >
                   Not Now
                 </button>
              </div>
            )}
          </div>
          {isIOS && (
            <button onClick={handleDismiss} className="text-gray-400 hover:text-gray-600 shrink-0 p-1">
              <X className="w-4 h-4" />
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
