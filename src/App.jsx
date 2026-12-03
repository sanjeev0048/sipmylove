import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Navbar from './components/layout/Navbar';
import CelebrationModal from './components/modals/CelebrationModal';
import RewardUnlockModal from './components/modals/RewardUnlockModal';
import LandingPage from './pages/LandingPage';
import GirlfriendDashboard from './pages/GirlfriendDashboard';
import BoyfriendDashboard from './pages/BoyfriendDashboard';
import CollectionPage from './pages/CollectionPage';
import ReportsPage from './pages/ReportsPage';
import RemindersPage from './pages/RemindersPage';
import AuthPage from './pages/AuthPage';

function MainLayout() {
  const { currentPage, userRole, user, authLoading, error, clearError, isConfigured } = useApp();

  const renderContent = () => {
    if (authLoading) {
      return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center text-rose-500 text-sm font-semibold">
          Loading your private space... ❤️
        </div>
      );
    }

    switch (currentPage) {
      case 'landing':
        return <LandingPage />;
      case 'login':
        return <AuthPage mode="login" />;
      case 'signup':
        return <AuthPage mode="signup" />;
      case 'forgot':
        return <AuthPage mode="forgot" />;
      case 'reset':
        return <AuthPage mode="reset" />;
      case 'collection':
        return user ? <CollectionPage /> : <AuthPage mode="login" />;
      case 'reports':
        return user ? <ReportsPage /> : <AuthPage mode="login" />;
      case 'reminders':
        return user ? <RemindersPage /> : <AuthPage mode="login" />;
      case 'dashboard':
      default:
        if (!user) return <AuthPage mode="login" />;
        return userRole === 'boyfriend' ? <BoyfriendDashboard /> : <GirlfriendDashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-rose-50/30 text-slate-800 max-md:bg-gradient-to-b max-md:from-[#120714] max-md:via-[#1d0a22] max-md:to-[#0d0510] max-md:text-rose-50 font-sans antialiased selection:bg-rose-200 selection:text-rose-900">
      <Navbar />
      {!isConfigured && (
        <div className="max-w-4xl mx-auto mt-4 px-4">
          <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-semibold">
            Supabase environment variables are not configured yet. Copy <code>.env.example</code> to <code>.env</code> and add your Supabase URL &amp; anon key.
          </div>
        </div>
      )}
      {error && (
        <div className="max-w-4xl mx-auto mt-4 px-4">
          <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold flex items-center justify-between">
            <span>{error}</span>
            <button onClick={clearError} className="underline ml-4">
              Dismiss
            </button>
          </div>
        </div>
      )}
      <main className="pb-16">{renderContent()}</main>
      <CelebrationModal />
      <RewardUnlockModal />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainLayout />
    </AppProvider>
  );
}
