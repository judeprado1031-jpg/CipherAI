import React from 'react';
import { AssistantMode, UserUsage, UserProfile, ColorTheme } from '../types';
import { CipherLogo } from './CipherLogo';
import { useTheme } from '../utils/themeConfig';
import {
  Menu,
  Zap,
} from 'lucide-react';

interface NavbarProps {
  assistantMode: AssistantMode;
  onAssistantModeChange: (mode: AssistantMode) => void;
  usage: UserUsage;
  profile: UserProfile;
  currentTheme: ColorTheme;
  onThemeChange: (theme: ColorTheme) => void;
  isSyncing: boolean;
  onOpenAccount: () => void;
  onOpenAuth?: () => void;
  onOpenSubscription: () => void;
  onOpenReviewCenter: () => void;
  isReviewCenterOpen: boolean;
  onToggleMobileMenu: () => void;
  onOpenQuiz?: () => void;
  onOpenGraphModal?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  usage,
  profile,
  onOpenAccount,
  onOpenSubscription,
  onToggleMobileMenu,
  onOpenQuiz,
}) => {
  const { themeConfig } = useTheme();

  return (
    <header
      className={`sticky top-0 z-30 h-16 ${themeConfig.classes.bgHeader} backdrop-blur-md border-b ${themeConfig.classes.border} px-3 sm:px-6 flex items-center justify-between transition-colors duration-200`}
    >
      {/* Left section: mobile hamburger & brand */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={onToggleMobileMenu}
          className={`lg:hidden h-9 w-9 flex items-center justify-center rounded-xl border opacity-75 hover:opacity-100 ${themeConfig.classes.bgCard} ${themeConfig.classes.border}`}
          aria-label="Toggle menu"
        >
          <Menu className="w-4 h-4" />
        </button>

        {/* Brand Logo in Navbar - Aligned & Themed */}
        <div className="flex items-center gap-2.5 mr-1 shrink-0">
          <div
            className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 shadow-sm transition-colors ${themeConfig.classes.bgCard} ${themeConfig.classes.border}`}
          >
            <CipherLogo className={`w-5 h-5 ${themeConfig.classes.accentText}`} />
          </div>
          <div className="flex flex-col justify-center select-none hidden sm:flex">
            <span
              className={`font-black text-sm tracking-tight leading-none ${themeConfig.classes.textMain}`}
            >
              Cipher
            </span>
            <span
              className={`text-[9px] font-bold tracking-wider uppercase leading-none mt-1 ${themeConfig.classes.accentText}`}
            >
              Decode the numbers
            </span>
          </div>
        </div>

      </div>

      {/* Right section: Cleanly aligned buttons */}
      <div className="flex items-center gap-2 sm:gap-2.5">
        {/* 15 Daily Uses Badge */}
        <button
          type="button"
          onClick={onOpenSubscription}
          className={`h-9 flex items-center gap-1.5 px-2.5 sm:px-3 rounded-xl border transition-all text-xs shadow-xs ${themeConfig.classes.bgCard} ${themeConfig.classes.border}`}
          title={`${usage.remainingUses} of 15 daily answer uses remaining (resets every 24h)`}
        >
          <Zap className="w-3.5 h-3.5 text-amber-400" />
          <span className="font-mono font-bold text-xs">
            {`${usage.remainingUses}/15`}
          </span>
          <span className="hidden xl:inline text-[11px] opacity-70">
            Uses
          </span>
        </button>

        {/* User Account / Avatar button */}
        <button
          type="button"
          onClick={onOpenAccount}
          className={`h-9 flex items-center gap-2 p-1 pl-2.5 rounded-xl border transition-all shadow-xs ${themeConfig.classes.bgCard} ${themeConfig.classes.border}`}
          title="Account Settings"
        >
          <span className="hidden md:inline text-xs font-semibold max-w-[100px] truncate">
            {profile.isGuest ? 'Guest' : profile.name}
          </span>
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-sky-600 to-indigo-500 flex items-center justify-center text-white text-xs font-bold shadow-sm">
            {profile.isGuest ? '?' : profile.name.charAt(0)}
          </div>
        </button>
      </div>
    </header>
  );
};
