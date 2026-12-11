import React, { useEffect, useState } from 'react';
import { LogOut, Moon, Shield, Sun, X } from 'lucide-react';
import { BottomNavBar } from './components/BottomNavIcons';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeDashboardView } from './components/HomeDashboardView';
import { MatchesManagementView } from './components/MatchesManagementView';
import { ProfileManagementView } from './components/ProfileManagementView';
import { VgpuArenaBackdrop } from './components/VgpuArenaBackdrop';
import { WalletManagementView } from './components/WalletManagementView';
import { FIREBASE_PROJECT_ID, isFirebaseConfigured } from './firebase';
import { VelorixProvider, useVelorixStore } from './store/useVelorixStore';
import type { AdminTab } from './types';

const TAB_TITLES: Record<AdminTab, { title: string; subtitle: string }> = {
  home: {
    title: 'Home Dashboard',
    subtitle: 'Overview · Revenue & Engagement · Board UI Announcements · System Health',
  },
  matches: {
    title: 'Matches Management',
    subtitle: 'Free Fire Tournaments · Live Rosters · T-15 Room Credentials · Tied-Rank Settlement',
  },
  wallet: {
    title: 'Wallet Management',
    subtitle: 'Escrow Ledger · UPI UTR Verification · Atomic Payouts · Tactile Receipts',
  },
  profile: {
    title: 'Profile Management',
    subtitle: 'Player Stats · Request Hub & Live Chat · DPDP Compliance · Admin RBAC',
  },
};

function VelorixAdminShell() {
  const {
    authReady,
    mode,
    isAuthorizedAdmin,
    currentAdmin,
    globalState,
    enterSandboxMode,
    signInWithGoogle,
    logout,
    feedback,
    clearFeedback,
  } = useVelorixStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('home');
  const [isDark, setIsDark] = useState<boolean>(true);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  // Auto-dismiss feedback toast after 5s
  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(clearFeedback, 5000);
    return () => clearTimeout(timer);
  }, [feedback, clearFeedback]);

  // Reset scroll position to top when switching primary tabs
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeTab]);

  if (!authReady && mode !== 'SANDBOX') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-black text-[#171717] dark:text-[#EDEDED]">
        <div className="text-sm font-medium text-[#666666] dark:text-[#A1A1A1]">
          Initializing Velorix Admin console...
        </div>
      </div>
    );
  }

  if (mode === 'GATE' || (mode === 'LIVE_FIREBASE' && !isAuthorizedAdmin)) {
    return (
      <div className="relative min-h-screen flex items-center justify-center p-6 bg-white dark:bg-black text-[#171717] dark:text-[#EDEDED] overflow-hidden">
        <VgpuArenaBackdrop isDark={isDark} />

        <div className="relative z-10 w-full max-w-[1040px] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Editorial Operations Overview */}
          <div className="lg:col-span-7 space-y-6">
            <div className="flex items-center justify-between lg:justify-start gap-4">
              <div className="inline-flex items-center gap-2.5">
                <svg
                  width="20"
                  height="18"
                  viewBox="0 0 76 65"
                  fill="none"
                  aria-hidden="true"
                  className="text-[#171717] dark:text-[#EDEDED]"
                >
                  <path d="M37.5274 0L75.0548 65H0L37.5274 0Z" fill="currentColor" />
                </svg>
                <span className="text-2xl font-bold tracking-tight font-display text-[#171717] dark:text-[#EDEDED]">
                  Velorix Admin
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsDark((d) => !d)}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                className="lg:hidden p-2 rounded-lg geist-btn-secondary text-[#666666] dark:text-[#A1A1A1]"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>

            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#666666] dark:text-[#A1A1A1]">
                <Shield className="w-4 h-4 text-[#171717] dark:text-[#EDEDED]" aria-hidden="true" />
                Restricted Esports Operations Console
              </div>
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#171717] dark:text-[#EDEDED] leading-[1.1] max-w-xl">
                Real-time Free Fire tournament & escrow governance.
              </h1>
              <p className="text-sm sm:text-base text-[#666666] dark:text-[#A1A1A1] leading-relaxed max-w-xl">
                Built for VeloRix operators on Firebase Authentication and role-based Firestore security rules for{' '}
                <span className="font-mono text-xs text-[#171717] dark:text-[#EDEDED]">{FIREBASE_PROJECT_ID}</span>.
              </p>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#EBEBEB] dark:border-[#2E2E2E]">
              <div>
                <dt className="text-xs font-medium text-[#666666] dark:text-[#A1A1A1]">
                  Room Credential Gate
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#171717] dark:text-[#EDEDED]">
                  T-15m Player Reveal
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#666666] dark:text-[#A1A1A1]">
                  Escrow Integrity
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#171717] dark:text-[#EDEDED]">
                  UTR Anti-Replay Lock
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#666666] dark:text-[#A1A1A1]">
                  Client Telemetry Sync
                </dt>
                <dd className="mt-1 text-sm font-semibold text-[#171717] dark:text-[#EDEDED]">
                  SSOT Firestore + RTDB
                </dd>
              </div>
            </dl>
          </div>

          {/* Auth Action Card */}
          <div className="lg:col-span-5 rounded-xl geist-card geist-shadow-modal p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-[#171717] dark:text-[#EDEDED]">
                  Operator Sign-In
                </h2>
                <p className="text-xs font-mono text-[#666666] dark:text-[#A1A1A1] mt-0.5">
                  com.tournaments.velorix
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsDark((d) => !d)}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                className="hidden lg:inline-flex p-2 rounded-lg geist-btn-secondary text-[#666666] dark:text-[#A1A1A1]"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>

            {!isFirebaseConfigured && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
                Live Firebase sign-in requires <span className="font-mono">VITE_FIREBASE_API_KEY</span>{' '}
                (or <span className="font-mono">FIREBASE_API_KEY</span>) in your environment. You can
                inspect and test every workflow immediately in Admin Sandbox below.
              </div>
            )}

            {feedback && (
              <div
                role="status"
                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs ${
                  feedback.type === 'error'
                    ? 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300'
                    : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                <span>{feedback.text}</span>
                <button
                  type="button"
                  onClick={clearFeedback}
                  aria-label="Dismiss notification"
                  className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {mode === 'LIVE_FIREBASE' && !isAuthorizedAdmin && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400">
                Your signed-in account is not listed in <span className="font-mono">admins</span> or{' '}
                <span className="font-mono">allowedAdminUids</span>. Sign out or launch the local preview sandbox.
              </div>
            )}

            <div className="space-y-3">
              <button
                type="button"
                onClick={signInWithGoogle}
                className="w-full py-2.5 px-4 rounded-lg geist-btn-primary text-sm font-medium"
              >
                Sign in with Google (Live Firestore)
              </button>

              <button
                type="button"
                onClick={enterSandboxMode}
                className="w-full py-2.5 px-4 rounded-lg geist-btn-secondary text-sm font-medium"
              >
                Launch Admin Sandbox
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const headerMeta = TAB_TITLES[activeTab];

  return (
    <div className="min-h-screen bg-white dark:bg-black text-[#171717] dark:text-[#EDEDED] pb-28">
      {/* Top Bar Contract: Brand wordmark — Contextual title — Primary utility actions */}
      <header className="md:sticky md:top-0 z-30 border-b border-[#EBEBEB] dark:border-[#2E2E2E] bg-white/95 dark:bg-black/95 backdrop-blur-md">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
          <div className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <svg
              width="16"
              height="14"
              viewBox="0 0 76 65"
              fill="none"
              aria-hidden="true"
              className="text-[#171717] dark:text-[#EDEDED]"
            >
              <path d="M37.5274 0L75.0548 65H0L37.5274 0Z" fill="currentColor" />
            </svg>
            <span className="text-base font-semibold tracking-tight font-display text-[#171717] dark:text-[#EDEDED]">
              Velorix Admin
            </span>
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs text-[#666666] dark:text-[#A1A1A1] truncate">
            <span className="font-medium text-[#171717] dark:text-[#EDEDED]">{headerMeta.title}</span>
            <span aria-hidden="true">/</span>
            <span className="font-mono">{currentAdmin.role}</span>
            <span aria-hidden="true">/</span>
            <span>{mode === 'LIVE_FIREBASE' ? 'Live Firebase' : 'Sandbox Preview'}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-lg geist-btn-secondary text-[#666666] dark:text-[#A1A1A1]"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={logout}
              aria-label="Sign out of Velorix Admin"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg geist-btn-secondary text-xs font-medium whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Exit
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-[#EBEBEB] dark:border-[#2E2E2E]">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#171717] dark:text-[#EDEDED]">
              {headerMeta.title}
            </h1>
            <p className="text-xs sm:text-sm text-[#666666] dark:text-[#A1A1A1] mt-0.5">
              {headerMeta.subtitle}
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-[#666666] dark:text-[#A1A1A1] whitespace-nowrap">
            {FIREBASE_PROJECT_ID} · SSOT v{globalState.version}
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
              feedback.type === 'error'
                ? 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300'
                : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={clearFeedback}
              aria-label="Dismiss notification"
              className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {activeTab === 'home' && <HomeDashboardView onNavigateTab={setActiveTab} />}
        {activeTab === 'matches' && <MatchesManagementView />}
        {activeTab === 'wallet' && <WalletManagementView />}
        {activeTab === 'profile' && <ProfileManagementView />}
      </main>

      {/* Official 4-Tab Bottom Navigation Bar */}
      <BottomNavBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        adminPhotoUrl={currentAdmin.photoUrl}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <VelorixProvider>
        <VelorixAdminShell />
      </VelorixProvider>
    </ErrorBoundary>
  );
}
