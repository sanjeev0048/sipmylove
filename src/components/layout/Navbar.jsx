import React from 'react';
import { Heart, LogOut } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const Navbar = () => {
  const { user, userRole, currentPage, setCurrentPage, logout, loveNotes } = useApp();
  const unreadCount = loveNotes.filter((n) => !n.read && n.senderId !== user?.id).length;

  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl bg-white/70 border-b border-rose-100/60 shadow-sm max-md:bg-[#19091e]/85 max-md:border-pink-300/15 max-md:rounded-b-[24px] max-md:shadow-[0_10px_30px_-10px_rgba(236,72,153,0.35)] transition-all">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
        {/* Brand Logo */}
        <button
          type="button"
          onClick={() => setCurrentPage('landing')}
          aria-label="SipMyLove Home"
          className="flex items-center gap-2 sm:gap-2.5 cursor-pointer group text-left min-w-0 shrink"
        >
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-tr from-rose-500 to-pink-400 flex items-center justify-center shadow-md shadow-rose-200 group-hover:scale-105 transition-transform shrink-0">
            <Heart className="w-4 h-4 sm:w-5 sm:h-5 text-white fill-white" />
          </div>
          <div className="min-w-0">
            <span className="text-lg sm:text-xl font-black bg-gradient-to-r from-rose-600 via-pink-600 to-rose-400 bg-clip-text text-transparent font-serif tracking-tight truncate block sm:inline">
              SipMyLove
            </span>
            <span className="hidden sm:inline-block text-[10px] text-rose-500 font-bold ml-2 px-2.5 py-0.5 bg-rose-50 rounded-full border border-rose-200">
              ❤️ Every Sip A Gift
            </span>
          </div>
        </button>

        {/* Dynamic Nav Links */}
        <nav className="flex items-center gap-1 sm:gap-2 shrink-0">
          {user ? (
            <>
              <button
                onClick={() => setCurrentPage('dashboard')}
                className={`hidden md:flex items-center px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all relative ${
                  currentPage === 'dashboard'
                    ? 'bg-rose-500 text-white shadow-md shadow-rose-200'
                    : 'text-rose-700 hover:bg-rose-50'
                }`}
              >
                {userRole === 'boyfriend' ? 'His Care Hub 💙' : 'Her Dashboard 💕'}
                {unreadCount > 0 && (
                  <span className="ml-1.5 inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-bold bg-amber-400 text-rose-950 rounded-full">
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => setCurrentPage('collection')}
                className={`hidden md:flex px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                  currentPage === 'collection'
                    ? 'bg-rose-500 text-white shadow-md shadow-rose-200'
                    : 'text-rose-700 hover:bg-rose-50'
                }`}
              >
                Collection 🎁
              </button>

              <button
                onClick={() => setCurrentPage('reports')}
                className={`hidden md:flex px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                  currentPage === 'reports'
                    ? 'bg-rose-500 text-white shadow-md shadow-rose-200'
                    : 'text-rose-700 hover:bg-rose-50'
                }`}
              >
                Analytics 📊
              </button>

              <button
                onClick={() => setCurrentPage('reminders')}
                className={`hidden md:flex px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                  currentPage === 'reminders'
                    ? 'bg-rose-500 text-white shadow-md shadow-rose-200'
                    : 'text-rose-700 hover:bg-rose-50'
                }`}
              >
                Reminders 🔔
              </button>

              <span className="inline-block px-2 sm:px-2.5 py-1 rounded-full md:rounded-xl text-[11px] sm:text-xs font-bold bg-rose-100/70 text-rose-700 border border-rose-200/50 max-md:bg-pink-500/20 max-md:text-pink-100 max-md:border-pink-300/25">
                {userRole === 'boyfriend' ? 'Boyfriend 💙' : 'Girlfriend 💕'}
              </span>

              <button
                onClick={logout}
                aria-label="Logout"
                className="px-2.5 sm:px-3 py-1.5 rounded-full md:rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200/80 max-md:text-pink-100 max-md:border-pink-300/25 max-md:bg-white/5 max-md:hover:bg-white/10 transition-all flex items-center gap-1"
                title="Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          ) : (
            <div className="flex gap-1.5 sm:gap-2">
              <button
                onClick={() => setCurrentPage('login')}
                className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-full md:rounded-xl text-xs sm:text-sm font-bold text-rose-600 hover:bg-rose-50 border border-rose-200/80 max-md:text-pink-100 max-md:border-pink-300/25 max-md:bg-white/5 transition-all whitespace-nowrap"
              >
                Log In
              </button>
              <button
                onClick={() => setCurrentPage('signup')}
                className="px-3 sm:px-4 py-1.5 sm:py-2 rounded-full md:rounded-xl text-xs sm:text-sm font-bold text-white bg-rose-500 hover:bg-rose-600 max-md:bg-gradient-to-r max-md:from-rose-500 max-md:to-fuchsia-500 shadow-md shadow-rose-200 max-md:shadow-rose-500/30 transition-all whitespace-nowrap"
              >
                Get Started
              </button>
            </div>
          )}
        </nav>
      </div>

      {/* Mobile & Tablet Nav Bar (rounded pill navigation below md) */}
      {user && (
        <div className="md:hidden border-t border-pink-300/15 bg-white/5 px-2.5 py-2 flex flex-wrap items-center justify-around gap-1.5 text-[11px] font-semibold">
          <button
            onClick={() => setCurrentPage('dashboard')}
            className={`px-3 py-1.5 rounded-full transition-all flex items-center gap-1 ${
              currentPage === 'dashboard'
                ? 'bg-gradient-to-r from-rose-500 via-pink-500 to-fuchsia-500 text-white shadow-[0_4px_14px_rgba(244,63,94,0.45)]'
                : 'text-pink-100/80 hover:bg-white/10'
            }`}
          >
            <span>Dashboard</span>
            {unreadCount > 0 && (
              <span className="inline-flex items-center justify-center px-1.5 py-0.5 text-[9px] font-bold bg-amber-400 text-rose-950 rounded-full">
                {unreadCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setCurrentPage('collection')}
            className={`px-3 py-1.5 rounded-full transition-all ${
              currentPage === 'collection'
                ? 'bg-gradient-to-r from-rose-500 via-pink-500 to-fuchsia-500 text-white shadow-[0_4px_14px_rgba(244,63,94,0.45)]'
                : 'text-pink-100/80 hover:bg-white/10'
            }`}
          >
            Collection 🎁
          </button>
          <button
            onClick={() => setCurrentPage('reports')}
            className={`px-3 py-1.5 rounded-full transition-all ${
              currentPage === 'reports'
                ? 'bg-gradient-to-r from-rose-500 via-pink-500 to-fuchsia-500 text-white shadow-[0_4px_14px_rgba(244,63,94,0.45)]'
                : 'text-pink-100/80 hover:bg-white/10'
            }`}
          >
            Analytics 📊
          </button>
          <button
            onClick={() => setCurrentPage('reminders')}
            className={`px-3 py-1.5 rounded-full transition-all ${
              currentPage === 'reminders'
                ? 'bg-gradient-to-r from-rose-500 via-pink-500 to-fuchsia-500 text-white shadow-[0_4px_14px_rgba(244,63,94,0.45)]'
                : 'text-pink-100/80 hover:bg-white/10'
            }`}
          >
            Reminders 🔔
          </button>
        </div>
      )}
    </header>
  );
};

export default Navbar;
