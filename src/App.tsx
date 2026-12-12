import React, { useEffect, useState } from 'react';
import { Fingerprint, LogOut, Moon, RefreshCw, ShieldAlert, ShieldCheck, Sun, X } from 'lucide-react';
import { BottomNavBar } from './components/BottomNavIcons';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeDashboardView } from './components/HomeDashboardView';
import { MatchesManagementView } from './components/MatchesManagementView';
import { ProfileManagementView } from './components/ProfileManagementView';
import { WalletManagementView } from './components/WalletManagementView';
import { FIREBASE_PROJECT_ID, isFirebaseConfigured } from './firebase';
import { VelorixProvider, useVelorixStore } from './store/useVelorixStore';
import type { AdminTab } from './types';
import { formatVisitorIdPreview } from './utils/velorixLogic';

const TAB_TITLES: Record<AdminTab, { title: string; subtitle: string }> = {
  home: {
    title: 'Home Dashboard',
    subtitle: 'Overview, banners, broadcasts, and system configuration',
  },
  matches: {
    title: 'Matches Management',
    subtitle: 'Tournaments, room credentials, rosters, and payouts',
  },
  wallet: {
    title: 'Wallet Management',
    subtitle: 'Escrow ledger, deposits, withdrawals, and receipts',
  },
  profile: {
    title: 'Profile Management',
    subtitle: 'Player profiles, support tickets, DPDP queues, and admins',
  },
};

function VelorixAdminShell() {
  const {
    authReady,
    firebaseUser,
    mode,
    isAuthorizedAdmin,
    currentAdmin,
    deviceFingerprint,
    deviceVerification,
    refreshFingerprint,
    enrollCurrentDevice,
    requestDeviceApproval,
    globalState,
    signInWithGoogle,
    logout,
    feedback,
    clearFeedback,
  } = useVelorixStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('home');
  const [isDark, setIsDark] = useState<boolean>(true);
  const [submittingDevice, setSubmittingDevice] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(clearFeedback, 5000);
    return () => clearTimeout(timer);
  }, [feedback, clearFeedback]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeTab]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-black text-[#171717] dark:text-[#EDEDED]">
        <div className="text-sm font-medium text-[#666666] dark:text-[#A1A1A1]">
          Loading...
        </div>
      </div>
    );
  }

  const isTrustedDevice = deviceVerification.state === 'TRUSTED';

  if (mode === 'GATE' || !isAuthorizedAdmin || !isTrustedDevice) {
    const handleDeviceAction = async (fn: () => Promise<void>) => {
      setSubmittingDevice(true);
      try {
        await fn();
      } finally {
        setSubmittingDevice(false);
      }
    };

    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-white dark:bg-black text-[#171717] dark:text-[#EDEDED]">
        <div className="w-full max-w-[420px] rounded-xl geist-card geist-shadow-modal p-6 sm:p-7 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2.5">
                <svg
                  width="18"
                  height="16"
                  viewBox="0 0 76 65"
                  fill="none"
                  aria-hidden="true"
                  className="text-[#171717] dark:text-[#EDEDED]"
                >
                  <path d="M37.5274 0L75.0548 65H0L37.5274 0Z" fill="currentColor" />
                </svg>
                <h1 className="text-xl font-bold tracking-tight font-display text-[#171717] dark:text-[#EDEDED]">
                  Velorix Admin
                </h1>
              </div>
              <p className="text-xs font-mono text-[#666666] dark:text-[#A1A1A1]">
                {FIREBASE_PROJECT_ID} · com.tournaments.velorix
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-lg geist-btn-secondary text-[#666666] dark:text-[#A1A1A1] shrink-0"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>

          {!isFirebaseConfigured && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
              Configure <span className="font-mono">VITE_FIREBASE_API_KEY</span> in your
              environment to connect to Firebase Authentication and Firestore.
            </div>
          )}

          {/* Device Fingerprint Telemetry Card */}
          <div className="rounded-lg border border-[#EBEBEB] dark:border-[#2E2E2E] geist-surface-2 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#171717] dark:text-[#EDEDED]">
                <Fingerprint className="w-3.5 h-3.5 text-[#666666] dark:text-[#A1A1A1]" aria-hidden="true" />
                Device Verification
              </span>
              <span className="text-[11px] font-mono tabular-nums text-[#666666] dark:text-[#A1A1A1]">
                {deviceFingerprint.status === 'READY'
                  ? `Confidence ${(deviceFingerprint.confidenceScore * 100).toFixed(0)}%`
                  : deviceFingerprint.status === 'LOADING'
                  ? 'Scanning...'
                  : 'Blocked'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-xs font-mono">
              <span className="text-[#171717] dark:text-[#EDEDED] truncate" title={deviceFingerprint.visitorId}>
                {deviceFingerprint.status === 'READY'
                  ? formatVisitorIdPreview(deviceFingerprint.visitorId)
                  : deviceFingerprint.status === 'LOADING'
                  ? 'Computing visitor ID...'
                  : 'Fingerprint unavailable'}
              </span>
              <span className="text-[11px] text-[#666666] dark:text-[#A1A1A1] shrink-0">
                {deviceFingerprint.deviceLabel || 'Browser'}
              </span>
            </div>
          </div>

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

          {firebaseUser && !isAuthorizedAdmin && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-400 space-y-2.5">
              <p>
                Signed-in account ({firebaseUser.email || firebaseUser.uid}) is not authorized in{' '}
                <span className="font-mono">admins</span>.
              </p>
              <button
                type="button"
                onClick={logout}
                className="px-3 py-1.5 rounded-md geist-btn-secondary text-xs font-medium"
              >
                Sign out
              </button>
            </div>
          )}

          {firebaseUser && isAuthorizedAdmin && deviceVerification.state === 'LOADING' && (
            <div className="rounded-lg border border-[#EBEBEB] dark:border-[#2E2E2E] p-3.5 text-xs text-[#666666] dark:text-[#A1A1A1]">
              Checking device trust record in <span className="font-mono">/admin_devices</span>...
            </div>
          )}

          {firebaseUser && isAuthorizedAdmin && deviceVerification.state === 'UNAVAILABLE' && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3.5 text-xs text-red-600 dark:text-red-400 space-y-3">
              <p>
                {deviceFingerprint.error ||
                  'Browser fingerprint could not be computed. Disable strict anti-fingerprinting shields and retry.'}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDeviceAction(refreshFingerprint)}
                  disabled={submittingDevice}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md geist-btn-primary text-xs font-medium"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  Retry Scan
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="px-3 py-1.5 rounded-md geist-btn-secondary text-xs font-medium"
                >
                  Sign out
                </button>
              </div>
            </div>
          )}

          {firebaseUser && isAuthorizedAdmin && deviceVerification.state === 'ENROLL_REQUIRED' && (
            <div className="rounded-lg border border-[#EBEBEB] dark:border-[#2E2E2E] p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#171717] dark:text-[#EDEDED]">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" aria-hidden="true" />
                Register Trusted Admin Browser
              </div>
              <p className="text-xs text-[#666666] dark:text-[#A1A1A1] leading-relaxed">
                No trusted fingerprint is registered yet for{' '}
                <span className="font-mono text-[#171717] dark:text-[#EDEDED]">
                  {firebaseUser.email}
                </span>
                . Bind visitor ID{' '}
                <span className="font-mono text-[#171717] dark:text-[#EDEDED] break-all">
                  {deviceFingerprint.visitorId}
                </span>{' '}
                to unlock console access.
              </p>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleDeviceAction(enrollCurrentDevice)}
                  disabled={submittingDevice}
                  className="flex-1 py-2 px-3 rounded-lg geist-btn-primary text-xs font-medium disabled:opacity-50"
                >
                  {submittingDevice ? 'Verifying...' : 'Trust This Browser'}
                </button>
                <button
                  type="button"
                  onClick={logout}
                  className="py-2 px-3 rounded-lg geist-btn-secondary text-xs font-medium"
                >
                  Sign out
                </button>
              </div>
            </div>
          )}

          {firebaseUser && isAuthorizedAdmin && deviceVerification.state === 'PENDING_APPROVAL' && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
                <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                Unrecognized Browser Fingerprint
              </div>
              <p className="text-xs text-[#666666] dark:text-[#A1A1A1] leading-relaxed">
                Your account already has {deviceVerification.trustedCountForAdmin} trusted{' '}
                {deviceVerification.trustedCountForAdmin === 1 ? 'device' : 'devices'}. Current
                visitor ID{' '}
                <span className="font-mono text-[#171717] dark:text-[#EDEDED] break-all">
                  {deviceFingerprint.visitorId}
                </span>{' '}
                {deviceVerification.matchedDevice?.status === 'PENDING'
                  ? 'is awaiting approval from a trusted Super Admin session.'
                  : 'must be submitted and approved before unlocking admin access.'}
              </p>
              <div className="flex items-center gap-2 pt-1">
                {deviceVerification.matchedDevice?.status !== 'PENDING' && (
                  <button
                    type="button"
                    onClick={() => handleDeviceAction(requestDeviceApproval)}
                    disabled={submittingDevice}
                    className="flex-1 py-2 px-3 rounded-lg geist-btn-primary text-xs font-medium disabled:opacity-50"
                  >
                    {submittingDevice ? 'Submitting...' : 'Submit for Approval'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={logout}
                  className="py-2 px-3 rounded-lg geist-btn-secondary text-xs font-medium"
                >
                  Sign out
                </button>
              </div>
            </div>
          )}

          {firebaseUser && isAuthorizedAdmin && deviceVerification.state === 'REVOKED' && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-red-600 dark:text-red-400">
                <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                Device Fingerprint Revoked
              </div>
              <p className="text-xs text-[#666666] dark:text-[#A1A1A1] leading-relaxed">
                Access for browser fingerprint{' '}
                <span className="font-mono text-[#171717] dark:text-[#EDEDED] break-all">
                  {deviceFingerprint.visitorId}
                </span>{' '}
                has been revoked in <span className="font-mono">/admin_devices</span>.
              </p>
              <button
                type="button"
                onClick={logout}
                className="px-3 py-1.5 rounded-md geist-btn-secondary text-xs font-medium"
              >
                Sign out
              </button>
            </div>
          )}

          {!firebaseUser && (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="w-full py-2.5 px-4 rounded-lg geist-btn-primary text-sm font-medium"
            >
              Sign in with Google
            </button>
          )}
        </div>
      </div>
    );
  }

  const headerMeta = TAB_TITLES[activeTab];

  return (
    <div className="min-h-screen bg-white dark:bg-black text-[#171717] dark:text-[#EDEDED] pb-28">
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
            {currentAdmin.email && (
              <>
                <span aria-hidden="true">/</span>
                <span className="truncate">{currentAdmin.email}</span>
              </>
            )}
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
            {FIREBASE_PROJECT_ID}
            {globalState.version > 0 ? ` · v${globalState.version}` : ''}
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
