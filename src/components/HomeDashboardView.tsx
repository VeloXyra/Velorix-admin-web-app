import React, { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  BellRing,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Flame,
  IndianRupee,
  Megaphone,
  Power,
  Send,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react';
import { useVelorixStore } from '../store/useVelorixStore';
import type { AdminTab, BannerActionType, BannerCategory, BroadcastNotification } from '../types';
import { formatInr } from '../utils/velorixLogic';
import { AnalyticsCharts } from './AnalyticsCharts';
import { GeistGauge } from './GeistAvatar';

interface HomeDashboardViewProps {
  onNavigateTab: (tab: AdminTab) => void;
}

export const HomeDashboardView: React.FC<HomeDashboardViewProps> = ({ onNavigateTab }) => {
  const {
    players,
    tournaments,
    transactions,
    banners,
    notifications,
    systemConfig,
    publishBanner,
    toggleBannerActive,
    publishBroadcastNotification,
    updateSystemConfig,
  } = useVelorixStore();

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [ctaText, setCtaText] = useState('');
  const [category, setCategory] = useState<BannerCategory>('ANNOUNCEMENT');
  const [actionType, setActionType] = useState<BannerActionType>('TOURNAMENT');
  const [targetId, setTargetId] = useState('');
  const [previewDark, setPreviewDark] = useState(true);

  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [notifType, setNotifType] = useState<BroadcastNotification['type']>('ANNOUNCEMENT');
  const [notifTournamentId, setNotifTournamentId] = useState('');

  const [maintMsg, setMaintMsg] = useState(systemConfig.maintenanceMessage);
  const [upiId, setUpiId] = useState(systemConfig.upiId);
  const [upiMerchant, setUpiMerchant] = useState(systemConfig.upiMerchantName);
  const [otaVersion, setOtaVersion] = useState(systemConfig.otaPatchVersion);
  const [otaNotes, setOtaNotes] = useState(systemConfig.otaPatchNotes);

  useEffect(() => {
    setMaintMsg(systemConfig.maintenanceMessage);
    setUpiId(systemConfig.upiId);
    setUpiMerchant(systemConfig.upiMerchantName);
    setOtaVersion(systemConfig.otaPatchVersion);
    setOtaNotes(systemConfig.otaPatchNotes);
  }, [
    systemConfig.maintenanceMessage,
    systemConfig.upiId,
    systemConfig.upiMerchantName,
    systemConfig.otaPatchVersion,
    systemConfig.otaPatchNotes,
  ]);

  const activePlayersCount = players.filter((p) => p.status === 'ACTIVE').length;
  const activePlayerPct =
    players.length > 0 ? Math.round((activePlayersCount / players.length) * 100) : 0;

  const liveTournaments = tournaments.filter(
    (t) => t.status === 'LIVE' || t.status === 'UPCOMING' || t.status === 'LOBBY_LOCKED'
  );
  const activeMaps = Array.from(new Set(liveTournaments.map((t) => t.map)));

  const pendingEscrowList = transactions.filter((tx) => tx.status === 'PENDING');
  const pendingEscrowTotal = pendingEscrowList.reduce((acc, tx) => acc + tx.amount, 0);
  const completedTransactions = transactions.filter((tx) => tx.status === 'COMPLETED');
  const completedVolume = completedTransactions.reduce((acc, tx) => acc + tx.amount, 0);

  const activeBanner = banners.find((b) => b.active) ?? null;
  const hasDraft = Boolean(title.trim() || subtitle.trim());

  const handlePublishBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    await publishBanner({
      title,
      subtitle,
      description: subtitle,
      ctaText,
      category,
      actionType,
      targetId,
    });
    if (title.trim()) {
      setTitle('');
      setSubtitle('');
      setCtaText('');
      setTargetId('');
    }
  };

  const handlePublishNotif = async (e: React.FormEvent) => {
    e.preventDefault();
    await publishBroadcastNotification({
      title: notifTitle,
      message: notifMessage,
      type: notifType,
      tournamentId: notifTournamentId || undefined,
    });
    if (notifTitle.trim() && notifMessage.trim()) {
      setNotifTitle('');
      setNotifMessage('');
      setNotifTournamentId('');
    }
  };

  return (
    <div className="space-y-8">
      {/* Live KPI Strip */}
      <section aria-label="Platform Live KPIs" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab('profile')}
          className="group text-left rounded-xl geist-card-interactive p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#666666] dark:text-[#A1A1A1]">
              Active Players
            </span>
            <GeistGauge value={activePlayerPct} label="Active Player Ratio" tone="emerald" size={32} />
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#171717] dark:text-[#EDEDED]">
            {activePlayersCount} / {players.length}
          </div>
          <div className="mt-1 text-xs text-[#666666] dark:text-[#A1A1A1] flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{players.length} registered accounts</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('wallet')}
          className="group text-left rounded-xl geist-card-interactive p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#666666] dark:text-[#A1A1A1]">
              Settled Escrow Volume
            </span>
            <IndianRupee
              className="w-4 h-4 text-[#8F8F8F] group-hover:text-emerald-500 transition-colors"
              aria-hidden="true"
            />
          </div>
          <div className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-[#171717] dark:text-[#EDEDED]">
            {formatInr(completedVolume)}
          </div>
          <div className="mt-1 text-xs text-[#666666] dark:text-[#A1A1A1]">
            {completedTransactions.length} completed transactions
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('matches')}
          className="group text-left rounded-xl geist-card-interactive p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#666666] dark:text-[#A1A1A1]">
              Active & Upcoming Matches
            </span>
            <Flame
              className="w-4 h-4 text-[#8F8F8F] group-hover:text-[#171717] dark:group-hover:text-[#EDEDED] transition-colors"
              aria-hidden="true"
            />
          </div>
          <div className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-[#171717] dark:text-[#EDEDED]">
            {liveTournaments.length}
          </div>
          <div className="mt-1 text-xs text-[#666666] dark:text-[#A1A1A1] truncate">
            {activeMaps.length > 0 ? activeMaps.join(' · ') : 'No active matches'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('wallet')}
          className="group text-left rounded-xl geist-card-interactive p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#666666] dark:text-[#A1A1A1]">
              Pending Escrow Queue
            </span>
            <ArrowUpRight className="w-4 h-4 text-amber-500" aria-hidden="true" />
          </div>
          <div className="mt-2.5 text-2xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
            {formatInr(pendingEscrowTotal)}
          </div>
          <div className="mt-1 text-xs text-[#666666] dark:text-[#A1A1A1] flex items-center gap-1">
            <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
            {pendingEscrowList.length} pending requests
          </div>
        </button>
      </section>

      {/* Revenue & Participation Charts */}
      <AnalyticsCharts />

      {/* Board UI Announcement Banner Manager + Live Preview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl geist-card p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-[#171717] dark:text-[#EDEDED] flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#171717] dark:text-[#EDEDED]" aria-hidden="true" />
              Board UI Announcements
            </h2>
            <p className="text-xs text-[#666666] dark:text-[#A1A1A1] mt-0.5">
              Publish dismissible announcement banners to /banners.
            </p>
          </div>

          <form onSubmit={handlePublishBanner} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="banner-title"
                  className="block text-xs font-medium text-[#666666] dark:text-[#A1A1A1] mb-1"
                >
                  Banner Title
                </label>
                <input
                  id="banner-title"
                  type="text"
                  required
                  maxLength={120}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Announcement title"
                  className="w-full rounded-lg geist-input px-3 py-2 text-sm placeholder:text-[#8F8F8F] dark:placeholder:text-[#666666]"
                />
              </div>

              <div>
                <label
                  htmlFor="banner-cta"
                  className="block text-xs font-medium text-[#666666] dark:text-[#A1A1A1] mb-1"
                >
                  CTA Button Label
                </label>
                <input
                  id="banner-cta"
                  type="text"
                  maxLength={48}
                  value={ctaText}
                  onChange={(e) => setCtaText(e.target.value)}
                  placeholder="Optional button label"
                  className="w-full rounded-lg geist-input px-3 py-2 text-sm placeholder:text-[#8F8F8F] dark:placeholder:text-[#666666]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="banner-subtitle"
                className="block text-xs font-medium text-[#666666] dark:text-[#A1A1A1] mb-1"
              >
                Description
              </label>
              <textarea
                id="banner-subtitle"
                rows={2}
                maxLength={280}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Short announcement summary..."
                className="w-full rounded-lg geist-input px-3 py-2 text-sm placeholder:text-[#8F8F8F] dark:placeholder:text-[#666666]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="banner-category"
                  className="block text-xs font-medium text-[#666666] dark:text-[#A1A1A1] mb-1"
                >
                  Category
                </label>
                <select
                  id="banner-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as BannerCategory)}
                  className="w-full rounded-lg geist-input px-3 py-2 text-sm"
                >
                  <option value="ANNOUNCEMENT">ANNOUNCEMENT</option>
                  <option value="BROADCAST">BROADCAST</option>
                  <option value="ALERT">ALERT</option>
                  <option value="NOTICE">NOTICE</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="banner-action"
                  className="block text-xs font-medium text-[#666666] dark:text-[#A1A1A1] mb-1"
                >
                  Deep Link Target
                </label>
                <select
                  id="banner-action"
                  value={actionType}
                  onChange={(e) => setActionType(e.target.value as BannerActionType)}
                  className="w-full rounded-lg geist-input px-3 py-2 text-sm"
                >
                  <option value="TOURNAMENT">TOURNAMENT</option>
                  <option value="WALLET">WALLET</option>
                  <option value="NOTIFICATIONS">NOTIFICATIONS</option>
                  <option value="URL">URL</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="banner-target"
                  className="block text-xs font-medium text-[#666666] dark:text-[#A1A1A1] mb-1"
                >
                  Target ID / URL
                </label>
                <input
                  id="banner-target"
                  type="text"
                  value={targetId}
                  onChange={(e) => setTargetId(e.target.value)}
                  placeholder="Tournament ID or URL"
                  className="w-full rounded-lg geist-input px-3 py-2 text-sm font-mono placeholder:text-[#8F8F8F] dark:placeholder:text-[#666666]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end">
              <button
                type="submit"
                className="px-4 py-2 rounded-lg geist-btn-primary text-sm font-medium whitespace-nowrap shrink-0"
              >
                Publish Announcement
              </button>
            </div>
          </form>

          <div className="mt-6 pt-5 border-t border-[#EBEBEB] dark:border-[#2E2E2E] space-y-3">
            <h3 className="text-xs font-semibold text-[#666666] dark:text-[#A1A1A1]">
              Published Banners ({banners.length})
            </h3>
            {banners.length === 0 ? (
              <p className="text-xs text-[#666666] dark:text-[#A1A1A1]">
                No banners published yet.
              </p>
            ) : (
              banners.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2.5 border-b last:border-b-0 border-[#EBEBEB] dark:border-[#242424]"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#171717] dark:text-[#EDEDED] truncate">
                      {b.title}
                    </div>
                    <div className="text-xs text-[#666666] dark:text-[#A1A1A1] font-mono truncate">
                      {b.id} · {b.category} · {b.actionType} ·{' '}
                      <span className={b.active ? 'text-emerald-600 dark:text-emerald-400' : ''}>
                        {b.active ? 'LIVE' : 'HIDDEN'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleBannerActive(b.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg geist-btn-secondary text-xs font-medium whitespace-nowrap shrink-0"
                  >
                    {b.active ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                        Hide Banner
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        Activate
                      </>
                    )}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Live Banner Preview + Broadcast Notification */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-xl geist-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-[#171717] dark:text-[#EDEDED]">
                Banner Preview
              </h2>
              <button
                type="button"
                onClick={() => setPreviewDark((p) => !p)}
                className="px-2.5 py-1 rounded-lg geist-btn-secondary text-xs font-medium"
              >
                {previewDark ? 'Dark' : 'Light'}
              </button>
            </div>

            {hasDraft || activeBanner ? (
              <div
                className={`rounded-xl p-4 border transition-colors ${
                  previewDark
                    ? 'bg-black border-[#2E2E2E] text-[#EDEDED]'
                    : 'bg-[#FAFAFA] border-[#EBEBEB] text-[#171717]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      previewDark
                        ? 'bg-[#1A1A1A] border border-[#2E2E2E] text-[#EDEDED]'
                        : 'bg-[#EBEBEB] text-[#171717]'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-[11px] font-mono font-semibold tracking-wide mb-0.5 truncate ${
                        previewDark ? 'text-[#A1A1A1]' : 'text-[#666666]'
                      }`}
                    >
                      {hasDraft ? category : activeBanner!.category}
                      {!hasDraft && activeBanner ? ` · ${activeBanner.id}` : ''}
                    </div>
                    <div className="text-sm font-semibold leading-snug line-clamp-2">
                      {title.trim() || activeBanner?.title}
                    </div>
                    {(subtitle.trim() || activeBanner?.subtitle) && (
                      <p
                        className={`text-xs mt-1 leading-relaxed line-clamp-3 ${
                          previewDark ? 'text-[#A1A1A1]' : 'text-[#666666]'
                        }`}
                      >
                        {subtitle.trim() || activeBanner?.subtitle}
                      </p>
                    )}
                  </div>
                </div>
                {(ctaText.trim() || (!hasDraft && activeBanner?.ctaText)) && (
                  <div
                    className={`mt-3 w-full py-2 px-3 rounded-lg text-center text-xs font-semibold ${
                      previewDark ? 'bg-[#EDEDED] text-[#0A0A0A]' : 'bg-[#171717] text-white'
                    }`}
                  >
                    {hasDraft ? ctaText : activeBanner?.ctaText}
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl p-5 border border-dashed border-[#EBEBEB] dark:border-[#2E2E2E] text-center text-xs text-[#666666] dark:text-[#A1A1A1]">
                No active banner published. Type a draft to preview.
              </div>
            )}
          </div>

          <div className="rounded-xl geist-card p-5">
            <h2 className="text-base font-semibold text-[#171717] dark:text-[#EDEDED] flex items-center gap-2 mb-3">
              <BellRing className="w-4 h-4 text-[#171717] dark:text-[#EDEDED]" aria-hidden="true" />
              Push Broadcast Notification
            </h2>
            <form onSubmit={handlePublishNotif} className="space-y-3">
              <input
                type="text"
                required
                aria-label="Notification Title"
                value={notifTitle}
                onChange={(e) => setNotifTitle(e.target.value)}
                placeholder="Notification title"
                className="w-full rounded-lg geist-input px-3 py-2 text-sm placeholder:text-[#8F8F8F] dark:placeholder:text-[#666666]"
              />
              <textarea
                rows={2}
                required
                aria-label="Notification Message"
                value={notifMessage}
                onChange={(e) => setNotifMessage(e.target.value)}
                placeholder="Message body..."
                className="w-full rounded-lg geist-input px-3 py-2 text-sm placeholder:text-[#8F8F8F] dark:placeholder:text-[#666666]"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  aria-label="Notification Type"
                  value={notifType}
                  onChange={(e) => setNotifType(e.target.value as BroadcastNotification['type'])}
                  className="rounded-lg geist-input px-3 py-2 text-sm"
                >
                  <option value="ANNOUNCEMENT">ANNOUNCEMENT</option>
                  <option value="BROADCAST">BROADCAST</option>
                  <option value="SYSTEM">SYSTEM</option>
                  <option value="UPDATE">UPDATE</option>
                </select>
                <input
                  type="text"
                  aria-label="Optional Tournament ID"
                  value={notifTournamentId}
                  onChange={(e) => setNotifTournamentId(e.target.value)}
                  placeholder="Optional tournamentId"
                  className="rounded-lg geist-input px-3 py-2 text-sm font-mono placeholder:text-[#8F8F8F] dark:placeholder:text-[#666666]"
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg geist-btn-secondary text-sm font-medium"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                Send Broadcast ({notifications.length})
              </button>
            </form>

            {notifications.length > 0 && (
              <div className="mt-4 pt-3 border-t border-[#EBEBEB] dark:border-[#2E2E2E] space-y-1.5">
                <div className="text-[11px] font-medium text-[#666666] dark:text-[#A1A1A1]">
                  Recent Broadcasts
                </div>
                {notifications.slice(0, 3).map((n) => (
                  <div
                    key={n.id}
                    className="text-xs px-2.5 py-2 rounded-md geist-surface-2 border border-[#EBEBEB] dark:border-[#242424]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[#171717] dark:text-[#EDEDED] truncate">
                        {n.title}
                      </span>
                      <span className="font-mono text-[10px] text-[#666666] dark:text-[#A1A1A1] shrink-0">
                        {n.type}
                      </span>
                    </div>
                    <p className="text-[#666666] dark:text-[#A1A1A1] truncate mt-0.5">
                      {n.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* System Configuration & Killswitch */}
      <section className="rounded-xl geist-card p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#EBEBEB] dark:border-[#2E2E2E]">
          <div>
            <h2 className="text-base font-semibold text-[#171717] dark:text-[#EDEDED] flex items-center gap-2">
              <Settings className="w-4 h-4 text-[#171717] dark:text-[#EDEDED]" aria-hidden="true" />
              System Configuration
            </h2>
            <p className="text-xs text-[#666666] dark:text-[#A1A1A1] mt-0.5 font-mono">
              {systemConfig.latestVersion || 'V1-0.0-Dev'}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              updateSystemConfig(
                { isMaintenance: !systemConfig.isMaintenance, maintenanceMessage: maintMsg },
                'MAINTENANCE_TOGGLED'
              )
            }
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              systemConfig.isMaintenance
                ? 'bg-red-600 hover:bg-red-500 text-white'
                : 'geist-btn-secondary'
            }`}
          >
            <Power className="w-4 h-4" aria-hidden="true" />
            {systemConfig.isMaintenance ? 'Maintenance Mode: ON' : 'Maintenance Mode: OFF'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 items-stretch">
          <div className="flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <label
                htmlFor="maint-msg"
                className="block text-xs font-medium text-[#666666] dark:text-[#A1A1A1]"
              >
                Maintenance Notice
              </label>
              <input
                id="maint-msg"
                type="text"
                value={maintMsg}
                onChange={(e) => setMaintMsg(e.target.value)}
                placeholder="Maintenance banner message"
                className="w-full rounded-lg geist-input px-3 py-2 text-sm placeholder:text-[#8F8F8F] dark:placeholder:text-[#666666]"
              />
            </div>
            <div>
              <button
                type="button"
                onClick={() =>
                  updateSystemConfig({ maintenanceMessage: maintMsg }, 'MAINTENANCE_MESSAGE_UPDATED')
                }
                className="px-3 py-1.5 rounded-lg geist-btn-secondary text-xs font-medium"
              >
                Save Notice
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <label
                htmlFor="upi-id-input"
                className="block text-xs font-medium text-[#666666] dark:text-[#A1A1A1]"
              >
                Escrow UPI VPA & Merchant Name
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  id="upi-id-input"
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="UPI VPA"
                  className="rounded-lg geist-input px-3 py-2 text-xs font-mono placeholder:text-[#8F8F8F] dark:placeholder:text-[#666666]"
                />
                <input
                  type="text"
                  aria-label="UPI Merchant Name"
                  value={upiMerchant}
                  onChange={(e) => setUpiMerchant(e.target.value)}
                  placeholder="Merchant name"
                  className="rounded-lg geist-input px-3 py-2 text-xs placeholder:text-[#8F8F8F] dark:placeholder:text-[#666666]"
                />
              </div>
            </div>
            <div>
              <button
                type="button"
                onClick={() =>
                  updateSystemConfig({ upiId, upiMerchantName: upiMerchant }, 'UPI_CONFIG_UPDATED')
                }
                className="px-3 py-1.5 rounded-lg geist-btn-secondary text-xs font-medium"
              >
                Save UPI Settings
              </button>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3">
            <div className="space-y-2">
              <label
                htmlFor="ota-version-input"
                className="block text-xs font-medium text-[#666666] dark:text-[#A1A1A1]"
              >
                OTA Live Patch & Release Notes
              </label>
              <div className="grid grid-cols-3 gap-2">
                <input
                  id="ota-version-input"
                  type="text"
                  value={otaVersion}
                  onChange={(e) => setOtaVersion(e.target.value)}
                  placeholder="Version"
                  className="col-span-1 rounded-lg geist-input px-2.5 py-2 text-xs font-mono placeholder:text-[#8F8F8F] dark:placeholder:text-[#666666]"
                />
                <input
                  type="text"
                  aria-label="OTA Release Notes"
                  value={otaNotes}
                  onChange={(e) => setOtaNotes(e.target.value)}
                  placeholder="Release notes"
                  className="col-span-2 rounded-lg geist-input px-2.5 py-2 text-xs placeholder:text-[#8F8F8F] dark:placeholder:text-[#666666]"
                />
              </div>
            </div>
            <div>
              <button
                type="button"
                onClick={() =>
                  updateSystemConfig(
                    { otaPatchVersion: otaVersion, otaPatchNotes: otaNotes },
                    'OTA_LIVE_PATCH_PUBLISHED'
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg geist-btn-primary text-xs font-medium"
              >
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                Publish OTA Patch
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
