import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ArrowRight,
  PhoneCall,
  Car,
  Bus,
  Calculator,
  Calendar,
  MapPin,
  ShieldCheck,
  ShieldAlert,
  Wallet,
  Grid,
  Users,
  Shield
} from 'lucide-react';

interface GlobalMenuOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  activeView: string;
  onNavigate: (view: string) => void;
}

export const GlobalMenuOverlay: React.FC<GlobalMenuOverlayProps> = ({
  isOpen,
  onClose,
  activeView,
  onNavigate,
}) => {
  // Escape key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const menuItems = [
    {
      id: 'book',
      label: 'Book a Ride',
      hint: '2 min away',
      icon: Car,
    },
    {
      id: 'shuttles',
      label: 'Live Shuttles & Arrivals',
      hint: 'Next shuttle 4 min',
      icon: Bus,
    },
    {
      id: 'fare_calc',
      label: 'Fare Calculator',
      hint: '₹0 - ₹15 flat',
      icon: Calculator,
    },
    {
      id: 'timetable',
      label: 'Timetable & Peak Hours',
      hint: '3 rush peaks today',
      icon: Calendar,
    },
    {
      id: 'map',
      label: 'Campus Map',
      hint: 'Live 3D Fleet',
      icon: MapPin,
    },
    {
      id: 'priority',
      label: 'Priority Access',
      hint: 'Fast-track pass',
      icon: ShieldCheck,
    },
    {
      id: 'safety',
      label: 'Campus Safety & SOS',
      hint: '24x7 Beacon',
      icon: ShieldAlert,
    },
  ];

  const secondaryLinks = [
    { id: 'wallet', label: 'Campus Wallet', icon: Wallet },
    { id: 'features', label: 'All Services Hub', icon: Grid },
    { id: 'driver', label: 'Driver Console', icon: Users },
    { id: 'admin', label: 'Dispatch Admin', icon: Shield },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          id="global-menu-overlay"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 bg-white/98 dark:bg-[#07090e]/98 backdrop-blur-xl text-black dark:text-white flex flex-col p-4 sm:p-8 md:p-12 overflow-y-auto"
        >
          {/* Top Bar inside Menu */}
          <div className="flex items-center justify-between pb-6 border-b border-[#E2E2E2] dark:border-gray-800 max-w-2xl mx-auto w-full">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-black dark:bg-white text-white dark:text-black flex items-center justify-center font-black text-sm shadow-md">
                UC
              </div>
              <div>
                <span className="font-black text-xl sm:text-2xl tracking-tight block">UniCart</span>
                <span className="text-[11px] text-gray-500 dark:text-gray-400">Lovely Professional University</span>
              </div>
            </div>

            <button
              id="app-exit-button"
              data-testid="close-menu-button"
              onClick={onClose}
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#F3F3F3] dark:bg-gray-800/90 hover:bg-[#EAEAEA] dark:hover:bg-gray-700 flex items-center justify-center text-black dark:text-white transition-all border border-[#E2E2E2] dark:border-gray-700/60 shadow-sm active:scale-95 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white shrink-0"
              aria-label="Exit Menu"
              title="Exit Menu (Press Esc)"
            >
              <X className="w-5 h-5 stroke-[2.5]" />
            </button>
          </div>

          {/* Main 7 Navigation Menu Links */}
          <div className="py-6 flex-1 flex flex-col justify-center max-w-2xl mx-auto w-full space-y-2.5">
            <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-3 mb-1">
              Core Transit Services
            </div>

            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onClose();
                    onNavigate(item.id);
                  }}
                  className={`text-left py-2.5 px-3.5 rounded-2xl transition-all flex items-center justify-between group ${
                    isActive
                      ? 'bg-black text-white dark:bg-white dark:text-black shadow-md'
                      : 'hover:bg-[#F3F3F3] dark:hover:bg-gray-900/80 text-black dark:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      isActive
                        ? 'bg-white/20 dark:bg-black/10 text-white dark:text-black'
                        : 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300'
                    }`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-base sm:text-xl font-bold tracking-tight group-hover:translate-x-1 transition-transform">
                      {item.label}
                    </span>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      isActive
                        ? 'bg-white/20 dark:bg-black/15 text-white dark:text-black'
                        : 'bg-black/5 dark:bg-white/10 text-gray-500 dark:text-gray-400'
                    }`}>
                      {item.hint}
                    </span>
                  </div>
                  <ArrowRight className={`w-4 h-4 transition-transform group-hover:translate-x-1 ${
                    isActive ? 'opacity-100' : 'opacity-40 group-hover:opacity-100'
                  }`} />
                </button>
              );
            })}

            {/* Secondary System Links */}
            <div className="pt-4 border-t border-gray-200 dark:border-gray-800">
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-3 mb-2">
                System & Account
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {secondaryLinks.map((sec) => {
                  const SecIcon = sec.icon;
                  const isSecActive = activeView === sec.id;
                  return (
                    <button
                      key={sec.id}
                      onClick={() => {
                        onClose();
                        onNavigate(sec.id);
                      }}
                      className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all ${
                        isSecActive
                          ? 'border-black dark:border-white bg-black/5 dark:bg-white/10 font-bold'
                          : 'border-gray-200 dark:border-gray-800 hover:bg-gray-100 dark:hover:bg-gray-900 text-gray-700 dark:text-gray-300'
                      }`}
                    >
                      <SecIcon className="w-3.5 h-3.5" />
                      <span className="text-xs font-semibold">{sec.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Footer with Helpline Number */}
          <div className="pt-6 border-t border-[#E2E2E2] dark:border-gray-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500 dark:text-gray-400 max-w-2xl mx-auto w-full">
            <a
              href="tel:+911824517000"
              className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Campus Security Helpline: <strong>+91 1824 517000</strong></span>
            </a>
            <div className="text-[11px]">
              Lovely Professional University &middot; UniCart Transit
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default GlobalMenuOverlay;
