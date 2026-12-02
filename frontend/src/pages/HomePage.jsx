import { useCallback, useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import CategoryPreview from '../components/CategoryPreview';
import AboutSection from '../components/AboutSection';
import Footer from '../components/Footer';
import { checkBackendHealth } from '../services/api';

/**
 * SeedLink Phase 1 Landing Page.
 * Fetches backend health status from GET /api/health and displays UI-only role entry notices.
 */
function HomePage() {
  const [healthState, setHealthState] = useState({
    status: 'checking',
    message: '',
    error: '',
  });

  const [selectedRoleNotice, setSelectedRoleNotice] = useState(null);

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
      <Navbar onRoleAction={setSelectedRoleNotice} />

      <main className="flex-1">
        <Hero
          healthState={healthState}
          onRetryHealth={verifyBackendConnection}
          onRoleAction={setSelectedRoleNotice}
        />
        <CategoryPreview />
        <AboutSection />
      </main>

      <Footer />

      {/* UI-only Phase 1 notification modal when Farmer or Supplier buttons are clicked */}
      {selectedRoleNotice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="role-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-green-100 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-block rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800">
                  Phase 1 UI Preview
                </span>
                <h3
                  id="role-modal-title"
                  className="mt-2 text-lg font-bold text-slate-900"
                >
                  {selectedRoleNotice} Portal Coming Soon
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRoleNotice(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
                aria-label="Close modal"
              >
                <svg
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              {selectedRoleNotice} registration, authentication, and dashboard
              workflows are scheduled for the next development phase. Phase 1
              focuses on the project setup, responsive landing UI, and verified
              MongoDB + Express backend integration.
            </p>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedRoleNotice(null)}
                className="rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800 cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default HomePage;
