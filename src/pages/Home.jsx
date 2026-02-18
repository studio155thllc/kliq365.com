import { useState, useEffect } from 'react';
import DesktopApp from '../components/DesktopApp';
import MobileApp from '../components/MobileApp';

export default function Home() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return isMobile ? <MobileApp /> : <DesktopApp />;
}