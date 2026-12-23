import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, ChevronRight, X, AlertCircle, Star, Sparkles } from 'lucide-react';
import { api } from '../api/client';

export interface ActiveTripBannerProps {
  booking: any;
  onOpenBooking: () => void;
  onCancelled?: () => void;
  onDismissCompleted?: () => void;
}

export const ActiveTripBanner: React.FC<ActiveTripBannerProps> = ({
  booking,
  onOpenBooking,
  onCancelled,
  onDismissCompleted,
}) => {
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('Changed plans');
  const [cancelling, setCancelling] = useState(false);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showCancelModal) {
        setShowCancelModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showCancelModal]);

  if (!booking) {
    return null;
  }

  const validStatuses = ['REQUESTED', 'ACCEPTED', 'ARRIVING', 'PICKED_UP', 'COMPLETED'];
  if (!validStatuses.includes(booking.status)) {
    return null;
  }

  // Completed bookings are dismissible per session
  if (booking.status === 'COMPLETED') {
    try {
      const isDismissed = sessionStorage.getItem(`dismissed_completed_booking_${booking.id}`);
      if (isDismissed) {
        return null;
      }
    } catch {}
  }

  // Driver and vehicle info
  const cartNumber = booking.assigned_cart?.cart_code || booking.cart?.cart_number || 'GC-01';
  const driverName = booking.assigned_driver?.name || booking.cart?.assigned_driver_name || 'Campus Transit Driver';
  
  // Demo mode detection (demo driver / test booking)
  const isDemoRide = true; // In university campus demonstration mode, all autonomous simulated fleet rides carry the Demo label

  // Live state text from server
  const getLiveStatusText = () => {
    switch (booking.status) {
      case 'REQUESTED':
        return booking.queue_position > 0
          ? `Finding your ride · #${booking.queue_position} in queue`
          : 'Finding your ride';
      case 'ACCEPTED':
        return booking.estimated_wait_mins
          ? `Driver on the way · ${booking.estimated_wait_mins} min ETA`
          : 'Driver on the way';
      case 'ARRIVING':
        return 'Arriving';
      case 'PICKED_UP':
        return 'On trip';
      case 'COMPLETED':
        return 'Rate your ride';
      default:
        return 'Active Ride';
    }
  };

  const handleConfirmCancel = async () => {
    setCancelling(true);
    try {
      await api.cancelBooking(booking.id, cancelReason);
      setShowCancelModal(false);
      if (onCancelled) onCancelled();
    } catch (err) {
      console.error('Failed to cancel active trip:', err);
    } finally {
      setCancelling(false);
    }
  };

  const handleDismissCompleted = () => {
    try {
      sessionStorage.setItem(`dismissed_completed_booking_${booking.id}`, 'true');
    } catch {}
    if (onDismissCompleted) {
      onDismissCompleted();
    } else if (onCancelled) {
      onCancelled();
    }
  };

  const isCompleted = booking.status === 'COMPLETED';

  return (
    <>
      <aside aria-label="Active Ride Notification">
        <motion.div
          id="active-trip-banner"
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 50, opacity: 0 }}
          className="fixed bottom-4 left-3 right-3 sm:left-6 sm:right-6 max-w-xl mx-auto z-40 bg-black dark:bg-[#121826] text-white p-3.5 sm:p-4 rounded-2xl shadow-2xl border border-gray-700/80 flex items-center justify-between gap-3 backdrop-blur-lg"
        >
          {/* Left: Live pulsing status & vehicle info */}
          <div
            onClick={onOpenBooking}
            className="flex items-center gap-3 min-w-0 cursor-pointer flex-1"
          >
            <div className="relative shrink-0">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-md ${
                isCompleted 
                  ? 'bg-gradient-to-tr from-amber-500 to-yellow-400' 
                  : 'bg-gradient-to-tr from-emerald-600 to-teal-500'
              }`}>
                {isCompleted ? <Star className="w-5 h-5 fill-current" /> : <Zap className="w-5 h-5" />}
              </div>
              {!isCompleted && (
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                </span>
              )}
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                  isCompleted
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                }`}>
                  {isCompleted ? 'Trip Completed' : 'Active Ride'}
                </span>
                {isDemoRide && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/40">
                    Demo ride
                  </span>
                )}
                {!isCompleted && (
                  <span className="text-xs font-semibold text-gray-300 truncate">
                    {cartNumber} &middot; {driverName}
                  </span>
                )}
              </div>
              <h4 className="text-sm font-bold text-white truncate mt-0.5 flex items-center gap-1.5">
                {getLiveStatusText()}
                {isCompleted && <Sparkles className="w-3.5 h-3.5 text-amber-400 inline" />}
              </h4>
            </div>
          </div>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              id="view-trip-button"
              onClick={onOpenBooking}
              className="px-3 py-1.5 rounded-xl bg-white text-black hover:bg-gray-200 font-bold text-xs transition shadow-sm active:scale-95 flex items-center gap-1"
              title={isCompleted ? 'Rate ride & view receipt' : 'Reopen Active Ride Tracking'}
            >
              <span>{isCompleted ? 'Rate' : 'View'}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>

            {isCompleted ? (
              <button
                id="dismiss-completed-banner-button"
                onClick={handleDismissCompleted}
                className="w-8 h-8 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 flex items-center justify-center transition active:scale-95"
                title="Dismiss Completed Banner (This Session)"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <button
                id="cancel-active-trip-button"
                onClick={() => setShowCancelModal(true)}
                className="w-8 h-8 rounded-xl bg-red-950/60 hover:bg-red-900 border border-red-500/40 text-red-400 flex items-center justify-center transition active:scale-95"
                title="Cancel ride"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </motion.div>
      </aside>

      {/* Confirmed Cancellation Sheet / Modal */}
      <AnimatePresence>
        {showCancelModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-sm bg-white dark:bg-[#181f30] text-black dark:text-white rounded-3xl p-6 border border-gray-200 dark:border-gray-700 shadow-2xl space-y-4"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base">Cancel active ride?</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Your assigned vehicle will be released and any fare refunded.
                  </p>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-gray-400 block mb-1">
                  Reason for cancellation:
                </label>
                <select
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 outline-none text-black dark:text-white"
                >
                  <option value="Changed plans">Changed plans</option>
                  <option value="Wait time too long">Wait time too long</option>
                  <option value="Decided to walk">Decided to walk</option>
                  <option value="Found alternative transport">Found alternative transport</option>
                </select>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  id="keep-ride-button"
                  onClick={() => setShowCancelModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-gray-200 dark:bg-gray-800 hover:bg-gray-300 dark:hover:bg-gray-700 text-xs font-bold transition"
                >
                  Keep ride
                </button>
                <button
                  id="confirm-cancel-ride-button"
                  onClick={handleConfirmCancel}
                  disabled={cancelling}
                  className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition shadow-lg disabled:opacity-50"
                >
                  {cancelling ? 'Cancelling...' : 'Cancel ride'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default ActiveTripBanner;
