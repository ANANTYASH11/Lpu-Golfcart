import React, { useState, useEffect, useCallback } from 'react';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './theme/ThemeContext';
import UberHomeView from './views/UberHomeView';
import UberBookingView from './views/UberBookingView';
import UberFeaturesView from './views/UberFeaturesView';
import UberDriverView from './views/UberDriverView';
import UberAdminView from './views/UberAdminView';
import LiveShuttlesView from './views/LiveShuttlesView';
import TimetablePeakView from './views/TimetablePeakView';
import CampusMapView from './views/CampusMapView';
import WalletView from './views/WalletView';
import PriorityAccessView from './views/PriorityAccessView';
import { CampusSafetySosView } from './views/CampusSafetySosView';
import { FareCalculatorView } from './views/FareCalculatorView';
import BusPreviewView from './views/BusPreviewView';
import RickshawPreviewView from './views/RickshawPreviewView';
import MapFleetView from './views/MapFleetView';
import NotificationToast from './components/NotificationToast';
import GlobalMenuOverlay from './components/GlobalMenuOverlay';
import ActiveTripBanner from './components/ActiveTripBanner';
import { api } from './api/client';
import { sseClient } from './api/sse';

function parseRoute(pathname) {
  const p = (pathname || '/').toLowerCase().replace(/\/$/, '') || '/';
  if (p === '/book' || p === '/booking' || p === '/app/book') return { view: 'book', tab: null };
  if (p === '/shuttles' || p === '/arrivals' || p === '/app/shuttles') return { view: 'shuttles', tab: null };
  if (p === '/timetable' || p === '/schedule' || p === '/app/timetable') return { view: 'timetable', tab: null };
  if (p === '/fare-calc' || p === '/fares' || p === '/calculator' || p === '/app/fares') return { view: 'fare_calc', tab: null };
  if (p === '/map' || p === '/app/map') return { view: 'map', tab: null };
  if (p === '/wallet' || p === '/app/wallet') return { view: 'wallet', tab: 'wallet' };
  if (p === '/payments' || p === '/app/payments') return { view: 'wallet', tab: 'payments' };
  if (p === '/receipts' || p === '/app/receipts') return { view: 'wallet', tab: 'receipts' };
  if (p === '/priority' || p === '/app/priority') return { view: 'priority', tab: null };
  if (p === '/safety' || p === '/sos' || p === '/app/safety') return { view: 'safety', tab: null };
  if (p === '/app' || p === '/features' || p === '/services' || p === '/account' || p === '/app/account') return { view: 'features', tab: null };
  if (p === '/driver') return { view: 'driver', tab: null };
  if (p === '/admin') return { view: 'admin', tab: null };
  if (p === '/bus-preview') return { view: 'bus_preview', tab: null };
  if (p === '/rickshaw-preview') return { view: 'rickshaw_preview', tab: null };
  if (p === '/map-fleet') return { view: 'map_fleet', tab: null };
  return { view: 'home', tab: null };
}

function getPathForView(view, tab = null) {
  if (view === 'book') return '/book';
  if (view === 'shuttles') return '/shuttles';
  if (view === 'timetable') return '/timetable';
  if (view === 'fare_calc') return '/fare-calc';
  if (view === 'map') return '/map';
  if (view === 'wallet') {
    if (tab === 'payments') return '/payments';
    if (tab === 'receipts') return '/receipts';
    return '/wallet';
  }
  if (view === 'priority') return '/priority';
  if (view === 'safety') return '/safety';
  if (view === 'features') return '/app';
  if (view === 'driver') return '/driver';
  if (view === 'admin') return '/admin';
  if (view === 'bus_preview') return '/bus-preview';
  if (view === 'rickshaw_preview') return '/rickshaw-preview';
  if (view === 'map_fleet') return '/map-fleet';
  return '/';
}

function AppContent() {
  const [currentRoute, setCurrentRoute] = useState(() => {
    if (typeof window !== 'undefined') {
      return parseRoute(window.location.pathname);
    }
    return { view: 'home', tab: null };
  });

  const [historyStack, setHistoryStack] = useState([]);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeBooking, setActiveBooking] = useState(null);

  const activeView = currentRoute.view;
  const activeTab = currentRoute.tab;

  // Real-time active booking tracking (Server is single source of truth)
  const refreshActiveBooking = useCallback(async () => {
    try {
      const active = await api.getActiveBooking();
      if (active && active.id && ['REQUESTED', 'ACCEPTED', 'ARRIVING', 'PICKED_UP', 'COMPLETED'].includes(active.status)) {
        if (active.status === 'COMPLETED') {
          const isDismissed = sessionStorage.getItem(`dismissed_completed_booking_${active.id}`);
          if (isDismissed) {
            setActiveBooking(null);
            return;
          }
        }
        setActiveBooking(active);
      } else {
        setActiveBooking(null);
        // Clear any local lingering copies if server returns none
        try {
          localStorage.removeItem('campusride_active_booking');
          sessionStorage.removeItem('campusride_active_booking');
        } catch {}
      }
    } catch {
      setActiveBooking(null);
    }
  }, []);

  useEffect(() => {
    // Purge local storage booking copies on mount so server is always the authority
    try {
      localStorage.removeItem('campusride_active_booking');
      sessionStorage.removeItem('campusride_active_booking');
    } catch {}
    refreshActiveBooking();
    const interval = setInterval(refreshActiveBooking, 10000);
    const unsub = sseClient.subscribe((event) => {
      if (
        event.event_type === 'GOLF_CART_STATUS_UPDATED' ||
        event.event_type === 'GOLF_CART_ASSIGNED' ||
        event.event_type === 'BOOKING_STATUS_CHANGED'
      ) {
        refreshActiveBooking();
      }
    });
    return () => {
      clearInterval(interval);
      unsub();
    };
  }, [refreshActiveBooking]);

  // Handle browser & Android back button
  useEffect(() => {
    const handlePopState = () => {
      const parsed = parseRoute(window.location.pathname);
      setCurrentRoute(parsed);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Escape-to-close global overlays
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (isMenuOpen) {
          setIsMenuOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMenuOpen]);

  // Navigation handler
  const handleViewChange = useCallback((view, tab = null) => {
    const targetPath = getPathForView(view, tab);
    setHistoryStack((prev) => [...prev, { view: activeView, tab: activeTab }]);
    setCurrentRoute({ view, tab });
    if (view === 'home') {
      refreshActiveBooking();
    }

    if (typeof window !== 'undefined' && window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  }, [activeView, activeTab, refreshActiveBooking]);

  // Back button handler with history fallback:
  // "The back button goes to the previous screen using router history, and falls
  //  back to the Features hub, then Home, if there is no history."
  const handleBack = useCallback(() => {
    if (historyStack.length > 0) {
      const nextStack = [...historyStack];
      const previous = nextStack.pop();
      setHistoryStack(nextStack);
      setCurrentRoute(previous);
      if (previous.view === 'home') {
        refreshActiveBooking();
      }
      const targetPath = getPathForView(previous.view, previous.tab);
      if (typeof window !== 'undefined') {
        window.history.pushState({}, '', targetPath);
      }
    } else {
      // Fallback logic when no history:
      if (activeView !== 'features' && activeView !== 'home') {
        setCurrentRoute({ view: 'features', tab: null });
        if (typeof window !== 'undefined') {
          window.history.pushState({}, '', '/app');
        }
      } else if (activeView === 'features') {
        setCurrentRoute({ view: 'home', tab: null });
        refreshActiveBooking();
        if (typeof window !== 'undefined') {
          window.history.pushState({}, '', '/');
        }
      } else {
        // Already on home, do nothing or stay on home
        setCurrentRoute({ view: 'home', tab: null });
      }
    }
  }, [historyStack, activeView, refreshActiveBooking]);

  // Exit handler: "Exit leaves the feature completely and returns to Home
  // (or the Features hub if the user came from there)."
  const handleExit = useCallback(() => {
    refreshActiveBooking();
    const openedFromFeatures = historyStack.some((h) => h.view === 'features') && activeView !== 'features';
    if (openedFromFeatures) {
      handleViewChange('features');
    } else {
      handleViewChange('home');
    }
  }, [historyStack, activeView, handleViewChange, refreshActiveBooking]);

  return (
    <div className="min-h-screen bg-white dark:bg-black text-black dark:text-white font-sans transition-colors duration-200">
      {/* View Rendering */}
      {activeView === 'home' && (
        <UberHomeView
          onBookRide={() => handleViewChange('book')}
          onExploreFeatures={() => handleViewChange('features')}
          onOpenProfile={() => handleViewChange('features')}
          onOpenMenu={() => setIsMenuOpen(true)}
          onNavigate={(view) => handleViewChange(view)}
        />
      )}

      {activeView === 'book' && (
        <UberBookingView
          onBack={handleBack}
          onHome={() => handleViewChange('home')}
          onExit={handleExit}
          onOpenMenu={() => setIsMenuOpen(true)}
        />
      )}

      {activeView === 'shuttles' && (
        <LiveShuttlesView
          onBack={handleBack}
          onHome={() => handleViewChange('home')}
          onExit={handleExit}
          onOpenMenu={() => setIsMenuOpen(true)}
          onOpenMap={() => handleViewChange('map')}
        />
      )}

      {activeView === 'timetable' && (
        <TimetablePeakView
          onBack={handleBack}
          onHome={() => handleViewChange('home')}
          onExit={handleExit}
          onOpenMenu={() => setIsMenuOpen(true)}
          onBookRide={() => handleViewChange('book')}
        />
      )}

      {activeView === 'fare_calc' && (
        <FareCalculatorView
          onBack={handleBack}
          onHome={() => handleViewChange('home')}
          onExit={handleExit}
          onOpenMenu={() => setIsMenuOpen(true)}
          onBookRide={() => handleViewChange('book')}
        />
      )}

      {activeView === 'map' && (
        <CampusMapView
          onBack={handleBack}
          onHome={() => handleViewChange('home')}
          onExit={handleExit}
          onOpenMenu={() => setIsMenuOpen(true)}
          onBookRide={() => handleViewChange('book')}
        />
      )}

      {activeView === 'wallet' && (
        <WalletView
          onBack={handleBack}
          onHome={() => handleViewChange('home')}
          onExit={handleExit}
          onOpenMenu={() => setIsMenuOpen(true)}
          onBookRide={() => handleViewChange('book')}
          initialTab={activeTab || 'wallet'}
          onTabChange={(tab) => {
            const targetPath = getPathForView('wallet', tab);
            if (typeof window !== 'undefined' && window.location.pathname !== targetPath) {
              window.history.pushState({}, '', targetPath);
            }
          }}
        />
      )}

      {activeView === 'priority' && (
        <PriorityAccessView
          onBack={handleBack}
          onHome={() => handleViewChange('home')}
          onExit={handleExit}
          onOpenMenu={() => setIsMenuOpen(true)}
          onBookRide={() => handleViewChange('book')}
        />
      )}

      {activeView === 'safety' && (
        <CampusSafetySosView
          onBack={handleBack}
          onHome={() => handleViewChange('home')}
          onExit={handleExit}
          onOpenMenu={() => setIsMenuOpen(true)}
        />
      )}

      {activeView === 'features' && (
        <UberFeaturesView
          onBackToHome={() => handleViewChange('home')}
          onHome={() => handleViewChange('home')}
          onExit={handleExit}
          onOpenMenu={() => setIsMenuOpen(true)}
          onBookRide={() => handleViewChange('book')}
          onOpenLiveMap={() => handleViewChange('map')}
          onNavigateTo={(path) => {
            const parsed = parseRoute(path);
            handleViewChange(parsed.view, parsed.tab);
          }}
        />
      )}

      {activeView === 'driver' && (
        <UberDriverView
          onBack={handleBack}
          onHome={() => handleViewChange('home')}
          onExit={handleExit}
          onOpenMenu={() => setIsMenuOpen(true)}
        />
      )}

      {activeView === 'admin' && (
        <UberAdminView
          onBack={handleBack}
          onHome={() => handleViewChange('home')}
          onExit={handleExit}
          onOpenMenu={() => setIsMenuOpen(true)}
        />
      )}

      {/* Legacy 3D previews if visited directly */}
      {activeView === 'bus_preview' && <BusPreviewView />}
      {activeView === 'rickshaw_preview' && <RickshawPreviewView />}
      {activeView === 'map_fleet' && <MapFleetView />}

      {/* Global Persistent Menu Overlay */}
      <GlobalMenuOverlay
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        onNavigate={(view) => {
          handleViewChange(view);
          setIsMenuOpen(false);
        }}
      />

      {/* Active Trip Banner:
          Hidden on booking (/book) and payment/wallet pages to prevent duplication.
          Dismissible per session only for COMPLETED states. */}
      {activeBooking && activeView !== 'book' && activeView !== 'wallet' && (
        <ActiveTripBanner
          booking={activeBooking}
          onOpenBooking={() => handleViewChange('book')}
          onCancelled={() => {
            setActiveBooking(null);
            refreshActiveBooking();
          }}
          onDismissCompleted={() => {
            setActiveBooking(null);
          }}
        />
      )}

      {/* Global Realtime Notification Toasts */}
      <NotificationToast />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}
