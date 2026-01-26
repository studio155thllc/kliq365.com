import { useState, useEffect } from 'react';
import { useSyncStore } from './store/syncStore';
import DesktopApp from './components/DesktopApp';
import MobileApp from './components/MobileApp';

function App() {
  const [isMobile, setIsMobile] = useState(false);
  const syncWithServer = useSyncStore((state) => state.syncWithServer);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    // Sync with server on mount
    syncWithServer();
    
    // Periodic sync every 30 seconds
    const syncInterval = setInterval(syncWithServer, 30000);
    
    return () => {
      window.removeEventListener('resize', checkMobile);
      clearInterval(syncInterval);
    };
  }, [syncWithServer]);

  return (
    <div className="min-h-screen">
      {isMobile ? <MobileApp /> : <DesktopApp />}
    </div>
  );
}

export default App;
