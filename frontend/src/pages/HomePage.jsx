import { useCallback, useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import CategoryPreview from '../components/CategoryPreview';
import AboutSection from '../components/AboutSection';
import Footer from '../components/Footer';
import { checkBackendHealth } from '../services/api';

/**
 * SeedLink Landing Page.
 * Fetches backend health status from GET /api/health and links to Phase 2 authentication portals.
 */
function HomePage() {
  const [healthState, setHealthState] = useState({
    status: 'checking',
    message: '',
    error: '',
  });

  const verifyBackendConnection = useCallback(async () => {
    setHealthState({ status: 'checking', message: '', error: '' });
    try {
      const data = await checkBackendHealth();
      setHealthState({
        status: 'connected',
        message: data.message || 'SeedLink backend is running',
        error: '',
      });
    } catch (err) {
      setHealthState({
        status: 'error',
        message: '',
        error: err.message || 'Connection failed',
      });
    }
  }, []);

  useEffect(() => {
    verifyBackendConnection();
  }, [verifyBackendConnection]);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-800">
      <Navbar />

      <main className="flex-1">
        <Hero
          healthState={healthState}
          onRetryHealth={verifyBackendConnection}
        />
        <CategoryPreview />
        <AboutSection />
      </main>

      <Footer />
    </div>
  );
}

export default HomePage;
