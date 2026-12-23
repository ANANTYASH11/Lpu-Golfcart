import React, { useEffect } from 'react';
import { ArrowLeft, Home, Menu, Sun, Moon, X } from 'lucide-react';
import { useTheme } from '../theme/ThemeContext';

export interface AppShellHeaderProps {
  title: string;
  subtitle?: string;
  featureName?: string;
  onBack?: () => void;
  onHome?: () => void;
  onExit?: () => void;
  onOpenMenu?: () => void;
  rightAction?: React.ReactNode;
  badge?: React.ReactNode;
}

export const AppShellHeader: React.FC<AppShellHeaderProps> = ({
  title,
  subtitle = 'LPU Transit System',
  featureName,
  onBack,
  onHome,
  onExit,
  onOpenMenu,
  rightAction,
  badge,
}) => {
  const { mode, toggleTheme } = useTheme();
  const displayName = featureName || title;

  const handleBackClick = () => {
    if (onBack) {
      onBack();
    } else if (typeof window !== 'undefined' && window.history.length > 1) {
      window.history.back();
    } else if (onExit) {
      onExit();
    } else if (onHome) {
      onHome();
    }
  };

  const handleHomeClick = () => {
    if (onExit) {
      onExit();
    } else if (onHome) {
      onHome();
    } else if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
  };

  const handleExitClick = () => {
    if (onExit) {
      onExit();
    } else if (onHome) {
      onHome();
    } else if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
  };

  // Keyboard Escape Handler for Exit
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleExitClick();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onExit, onHome]);

  return (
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
            onClick={handleHomeClick}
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

          {/* Persistent Menu Button on EVERY page */}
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
            onClick={handleExitClick}
            aria-label={`Exit ${displayName}`}
            title={`Exit ${displayName}`}
            className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#F3F3F3] dark:bg-gray-800/90 hover:bg-[#EAEAEA] dark:hover:bg-gray-700 text-black dark:text-white flex items-center justify-center border border-[#E2E2E2] dark:border-gray-700/60 shadow-sm transition-all active:scale-95 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white shrink-0"
          >
            <X className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default AppShellHeader;
