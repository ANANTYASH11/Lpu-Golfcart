import React, { useState, useEffect, useCallback } from 'react';
import { ArrowLeft, Home, Menu, Sun, Moon, X, AlertCircle, AlertTriangle, ShieldAlert } from 'lucide-react';
import { useTheme } from '../theme/ThemeContext';

export interface FeatureShellProps {
  title: string;
  subtitle?: string;
  featureName?: string;
  onBack?: () => void;
  onExit: () => void;
  onOpenMenu?: () => void;
  badge?: React.ReactNode;
  rightAction?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  contentClassName?: string;
  // Smart exit guard props:
  hasUnsavedChanges?: boolean;
  onDiscardChanges?: () => void;
  isPaymentInProgress?: boolean;
  onLeavePayment?: () => void;
  isSosActive?: boolean;
  onEndSos?: () => void | Promise<void>;
  hideHeader?: boolean;
}

export const FeatureShell: React.FC<FeatureShellProps> = ({
  title,
  subtitle = 'LPU Transit System',
  featureName,
  onBack,
  onExit,
  onOpenMenu,
  badge,
  rightAction,
  children,
  className = '',
  contentClassName = '',
  hasUnsavedChanges = false,
  onDiscardChanges,
  isPaymentInProgress = false,
  onLeavePayment,
  isSosActive = false,
  onEndSos,
  hideHeader = false,
}) => {
  const { mode, toggleTheme } = useTheme();

  // Smart Exit Dialog State
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showDiscardModal, setShowDiscardModal] = useState(false);
  const [showSosModal, setShowSosModal] = useState(false);

  const displayName = featureName || title;

  // Smart Exit Trigger
  const handleSmartExit = useCallback(() => {
    // 1. Payment in progress
    if (isPaymentInProgress) {
      setShowPaymentModal(true);
      return;
    }

    // 2. SOS alert is active
    if (isSosActive) {
      setShowSosModal(true);
      return;
    }

    // 3. Unsaved form changes
    if (hasUnsavedChanges) {
      setShowDiscardModal(true);
      return;
    }

    // Default: Immediate exit
    onExit();
  }, [isPaymentInProgress, isSosActive, hasUnsavedChanges, onExit]);

  // Back button handler (goes one step back inside a feature, falls back to exit)
  const handleBackClick = () => {
    if (onBack) {
      onBack();
    } else {
      handleSmartExit();
    }
  };

  // Keyboard Escape Handler (topmost modal first, then smart exit)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showPaymentModal) {
          setShowPaymentModal(false);
        } else if (showDiscardModal) {
          setShowDiscardModal(false);
        } else if (showSosModal) {
          setShowSosModal(false);
        } else {
          handleSmartExit();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSmartExit, showPaymentModal, showDiscardModal, showSosModal]);

  return (
    <div className={`min-h-screen bg-white dark:bg-black text-black dark:text-white font-sans transition-colors duration-200 flex flex-col ${className}`}>
      {/* Universal Header with Back, Title, Menu, Theme and Exit */}
      {!hideHeader && (
        <header
          id="feature-shell-header"
          className="sticky top-0 z-40 w-full bg-white/95 dark:bg-[#0b0f19]/95 backdrop-blur-md border-b border-[#E2E2E2] dark:border-gray-800 transition-colors shadow-sm"
        >
          <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
            {/* Left Section: Back Button + Home/UniCart Link */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              {/* Back Button (44x44px minimum tap target) */}
              <button
                id="app-back-button"
                onClick={handleBackClick}
                className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#F3F3F3] dark:bg-gray-800/80 hover:bg-[#EAEAEA] dark:hover:bg-gray-700 text-black dark:text-white flex items-center justify-center transition-all border border-[#E2E2E2] dark:border-gray-700/60 shadow-sm shrink-0 active:scale-95 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
                aria-label="Back"
                title="Go Back"
              >
                <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
              </button>

              {/* Home / UniCart Wordmark Link */}
              <button
                id="app-home-link"
                onClick={handleSmartExit}
                className="flex items-center gap-1.5 sm:gap-2 px-2 py-1 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 transition-colors group text-left shrink-0 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
                title="Return to Home"
              >
                <div className="w-7 h-7 rounded-lg bg-black dark:bg-white text-white dark:text-black flex items-center justify-center font-black text-xs shadow-sm group-hover:scale-105 transition-transform">
                  <Home className="w-3.5 h-3.5" />
                </div>
                <span className="font-extrabold text-base sm:text-lg tracking-tight text-black dark:text-white hidden xs:inline">
                  UniCart
                </span>
              </button>

              <span className="text-gray-300 dark:text-gray-700 hidden sm:inline">&middot;</span>

              {/* Page Title & Subtitle */}
              <div className="min-w-0 flex flex-col justify-center">
                <div className="flex items-center gap-2">
                  <h1 className="font-bold text-sm sm:text-base text-black dark:text-white truncate">
                    {title}
                  </h1>
                  {badge && <div className="shrink-0 hidden md:block">{badge}</div>}
                </div>
                {subtitle && (
                  <p className="text-[10px] sm:text-[11px] text-[#5E5E5E] dark:text-gray-400 truncate hidden sm:block">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            {/* Right Section: Custom Action + Theme Toggle + Menu Button + EXIT Button */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {rightAction}

              {/* Theme Toggle (44x44px minimum tap target) */}
              <button
                id="app-theme-toggle"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#F3F3F3] dark:bg-gray-800/80 hover:bg-[#EAEAEA] dark:hover:bg-gray-700 text-black dark:text-white flex items-center justify-center border border-[#E2E2E2] dark:border-gray-700/60 transition-colors focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
                title="Toggle theme"
              >
                {mode === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-gray-700" />}
              </button>

              {/* Persistent Menu Button on EVERY feature page */}
              {onOpenMenu && (
                <button
                  id="app-menu-button"
                  onClick={onOpenMenu}
                  aria-label="Open Menu"
                  className="h-11 px-3.5 rounded-full bg-black dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-gray-100 flex items-center gap-1.5 transition-all shadow-sm active:scale-95 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
                  title="Open UniCart Navigation Menu"
                >
                  <Menu className="w-4 h-4" />
                  <span className="hidden sm:inline">Menu</span>
                </button>
              )}

              {/* Standardized EXIT Button (44x44px minimum tap target, grey circle, black X, visible focus ring) */}
              <button
                id="app-exit-button"
                onClick={handleSmartExit}
                aria-label={`Exit ${displayName}`}
                title={`Exit ${displayName}`}
                className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#F3F3F3] dark:bg-gray-800/90 hover:bg-[#EAEAEA] dark:hover:bg-gray-700 text-black dark:text-white flex items-center justify-center border border-[#E2E2E2] dark:border-gray-700/60 shadow-sm transition-all active:scale-95 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white shrink-0"
              >
                <X className="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Main Feature Content Container */}
      <main className={`flex-1 w-full ${contentClassName}`}>
        {children}
      </main>

      {/* ------------------------------------------------------------- */}
      {/* SMART EXIT MODAL: Payment in Progress */}
      {/* ------------------------------------------------------------- */}
      {showPaymentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div
            id="leave-payment-modal"
            className="w-full max-w-sm bg-white dark:bg-[#181f30] text-black dark:text-white rounded-3xl p-6 border border-gray-200 dark:border-gray-700 shadow-2xl space-y-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-500 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-black dark:text-white">Leave payment?</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Your booking is held for 5 minutes.
                </p>
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                id="stay-payment-button"
                onClick={() => setShowPaymentModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-gray-200 dark:bg-gray-800 hover:bg-gray-300 dark:hover:bg-gray-700 text-xs font-bold transition focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white text-black dark:text-white"
              >
                Stay
              </button>
              <button
                id="leave-payment-button"
                onClick={() => {
                  setShowPaymentModal(false);
                  if (onLeavePayment) onLeavePayment();
                  onExit();
                }}
                className="flex-1 py-2.5 rounded-xl bg-black dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-gray-200 text-xs font-bold transition shadow-lg focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
              >
                Leave
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* SMART EXIT MODAL: Discard Unsaved Form Changes */}
      {/* ------------------------------------------------------------- */}
      {showDiscardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div
            id="discard-changes-modal"
            className="w-full max-w-sm bg-white dark:bg-[#181f30] text-black dark:text-white rounded-3xl p-6 border border-gray-200 dark:border-gray-700 shadow-2xl space-y-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/30 text-red-500 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-black dark:text-white">Discard changes?</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  You have unsaved form details that will be lost.
                </p>
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                id="keep-editing-button"
                onClick={() => setShowDiscardModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-gray-200 dark:bg-gray-800 hover:bg-gray-300 dark:hover:bg-gray-700 text-xs font-bold transition focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white text-black dark:text-white"
              >
                Keep editing
              </button>
              <button
                id="confirm-discard-button"
                onClick={() => {
                  setShowDiscardModal(false);
                  if (onDiscardChanges) onDiscardChanges();
                  onExit();
                }}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition shadow-lg focus:outline-none focus:ring-2 focus:ring-red-400"
              >
                Discard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* SMART EXIT MODAL: Active SOS Emergency Alert */}
      {/* ------------------------------------------------------------- */}
      {showSosModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div
            id="sos-active-modal"
            className="w-full max-w-sm bg-white dark:bg-[#181f30] text-black dark:text-white rounded-3xl p-6 border border-gray-200 dark:border-gray-700 shadow-2xl space-y-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-600/15 border border-red-600/30 text-red-600 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-black dark:text-white">Emergency Alert is Active</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Campus security and health center are responding. Exiting this screen will NOT cancel your alert.
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-2 pt-2">
              <button
                id="keep-alert-running-button"
                onClick={() => {
                  setShowSosModal(false);
                  onExit();
                }}
                className="w-full py-2.5 rounded-xl bg-gray-200 dark:bg-gray-800 hover:bg-gray-300 dark:hover:bg-gray-700 text-xs font-bold transition text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
              >
                Keep alert running
              </button>
              <button
                id="end-sos-alert-button"
                onClick={async () => {
                  setShowSosModal(false);
                  if (onEndSos) await onEndSos();
                  onExit();
                }}
                className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition shadow-lg focus:outline-none focus:ring-2 focus:ring-red-400"
              >
                I am safe, end alert
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FeatureShell;
