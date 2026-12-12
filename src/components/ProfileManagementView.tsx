import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FileDown,
  Fingerprint,
  MessageSquare,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Trophy,
  UserCog,
} from 'lucide-react';
import { useVelorixStore } from '../store/useVelorixStore';
import type { PlayerProfile, PlayerStatus, SupportTicket } from '../types';
import { formatInr, formatVisitorIdPreview } from '../utils/velorixLogic';
import { GeistAvatar, GeistAvatarGroup } from './GeistAvatar';

type ProfileSection = 'players' | 'support' | 'dpdp' | 'rbac';

function formatShortTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export const ProfileManagementView: React.FC = () => {
  const {
    players,
    history,
    rosters,
    tournaments,
    tickets,
    chatMessages,
    deletionRequests,
    exportLogs,
    admins,
    currentAdmin,
    deviceFingerprint,
    adminDevices,
    approveAdminDevice,
    revokeAdminDevice,
    setActiveSupportTicketId,
    updateAdminPhotoUrl,
    updatePlayerModeration,
    updateTicketStatus,
    sendSupportMessage,
    processDpdpDeletion,
    markDpdpExportDelivered,
  } = useVelorixStore();

  const [section, setSection] = useState<ProfileSection>('players');
  const [playerQuery, setPlayerQuery] = useState('');
  const [selectedPlayerUid, setSelectedPlayerUid] = useState<string>('');
  const [editIgn, setEditIgn] = useState('');
  const [editFfUid, setEditFfUid] = useState('');

  const [selectedTicketId, setSelectedTicketId] = useState<string>('');
  const [chatInput, setChatInput] = useState('');
  const [photoDraft, setPhotoDraft] = useState(currentAdmin.photoUrl ?? '');
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const filteredPlayers = useMemo(() => {
    const q = playerQuery.trim().toLowerCase();
    if (!q) return players;
    return players.filter(
      (p) =>
        p.inGameName.toLowerCase().includes(q) ||
        p.username.toLowerCase().includes(q) ||
        p.freeFireId.toLowerCase().includes(q) ||
        p.uid.toLowerCase().includes(q)
    );
  }, [players, playerQuery]);

  const activePlayer: PlayerProfile | undefined = useMemo(
    () => players.find((p) => p.uid === selectedPlayerUid) ?? filteredPlayers[0] ?? players[0],
    [players, filteredPlayers, selectedPlayerUid]
  );

  // Sync draft inputs whenever selected player changes
  useEffect(() => {
    if (activePlayer) {
      setEditIgn(activePlayer.inGameName);
      setEditFfUid(activePlayer.freeFireId);
    }
  }, [activePlayer?.uid, activePlayer?.inGameName, activePlayer?.freeFireId]);

  const playerMatchHistory = useMemo(() => {
    if (!activePlayer) return [];
    const records: Array<{
      id: string;
      title: string;
      rank: number;
      kills: number;
      prizeWon: number;
      status: string;
    }> = [];

    for (const h of history) {
      const entry = h.standings.find((s) => s.uid === activePlayer.uid);
      if (entry) {
        records.push({
          id: `hist_${h.tournamentId}`,
          title: h.title,
          rank: entry.rank,
          kills: entry.kills,
          prizeWon: entry.prizeWon,
          status: 'SETTLED',
        });
      }
    }

    for (const trn of tournaments) {
      if (trn.status === 'COMPLETED') continue;
      const entry = (rosters[trn.id] ?? []).find((r) => r.uid === activePlayer.uid);
      if (entry) {
        records.push({
          id: `live_${trn.id}`,
          title: trn.title,
          rank: entry.rank,
          kills: entry.kills,
          prizeWon: entry.prizeWon,
          status: trn.status,
        });
      }
    }
    return records;
  }, [activePlayer, history, tournaments, rosters]);

  const activeTicket: SupportTicket | undefined = useMemo(
    () => tickets.find((t) => t.id === selectedTicketId) ?? tickets[0],
    [tickets, selectedTicketId]
  );

  const activeMessages = activeTicket ? chatMessages[activeTicket.id] ?? [] : [];

  useEffect(() => {
    setActiveSupportTicketId(section === 'support' && activeTicket ? activeTicket.id : '');
  }, [section, activeTicket?.id, setActiveSupportTicketId]);

  useEffect(() => {
    if (section === 'support') {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [section, activeTicket?.id, activeMessages.length]);

  const handleSelectPlayer = (p: PlayerProfile) => {
    setSelectedPlayerUid(p.uid);
    setEditIgn(p.inGameName);
    setEditFfUid(p.freeFireId);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !chatInput.trim()) return;
    await sendSupportMessage(activeTicket.id, chatInput);
    setChatInput('');
  };

  return (
    <div className="space-y-6">
      {/* Section Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl geist-surface-2 border border-[#EBEBEB] dark:border-[#2E2E2E] w-full sm:w-fit">
        {(
          [
            { id: 'players', label: 'Players & Match Stats' },
            {
              id: 'support',
              label: `Request Hub & Live Chat (${tickets.filter((t) => t.status !== 'RESOLVED').length})`,
            },
            { id: 'dpdp', label: 'DPDP Compliance' },
            { id: 'rbac', label: 'Admin RBAC & Avatar' },
          ] as Array<{ id: ProfileSection; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              section === tab.id
                ? 'bg-[#171717] text-white dark:bg-[#EDEDED] dark:text-[#0A0A0A] font-semibold'
                : 'text-[#666666] dark:text-[#A1A1A1] hover:text-[#171717] dark:hover:text-[#EDEDED]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. PLAYERS & MATCH STATS */}
      {section === 'players' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-3">
            <input
              type="search"
              aria-label="Search players by IGN or Free Fire UID"
              value={playerQuery}
              onChange={(e) => setPlayerQuery(e.target.value)}
              placeholder="Search IGN, username, or Free Fire UID..."
              className="w-full rounded-lg geist-input px-3 py-2 text-sm placeholder:text-[#8F8F8F] dark:placeholder:text-[#666666]"
            />

            <div className="space-y-2">
              {filteredPlayers.length === 0 ? (
                <div className="rounded-xl geist-card p-5 text-center text-sm text-[#666666] dark:text-[#A1A1A1]">
                  {players.length === 0
                    ? 'No player profiles found in Firestore yet.'
                    : `No player profiles match "${playerQuery}".`}
                </div>
              ) : (
                filteredPlayers.map((p) => {
                  const isSelected = activePlayer?.uid === p.uid;
                  const badgeTone =
                    p.status === 'ACTIVE'
                      ? 'emerald'
                      : p.status === 'SUSPENDED'
                      ? 'amber'
                      : 'red';
                  return (
                    <button
                      key={p.uid}
                      type="button"
                      onClick={() => handleSelectPlayer(p)}
                      className={`w-full text-left rounded-xl border p-3.5 transition-colors ${
                        isSelected
                          ? 'border-[#171717] dark:border-[#EDEDED] bg-[#FAFAFA] dark:bg-[#1A1A1A]'
                          : 'border-[#EBEBEB] dark:border-[#2E2E2E] bg-white dark:bg-black hover:border-[#C9C9C9] dark:hover:border-[#454545] hover:bg-[#FAFAFA] dark:hover:bg-[#0A0A0A]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <GeistAvatar name={p.inGameName} size={32} badgeTone={badgeTone} />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#171717] dark:text-[#EDEDED] truncate">
                              {p.inGameName}
                            </div>
                            <div className="text-[11px] font-mono text-[#666666] dark:text-[#A1A1A1] truncate">
                              @{p.username}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`text-[11px] font-mono font-semibold shrink-0 ${
                            p.status === 'ACTIVE'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : p.status === 'SUSPENDED'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {p.status}
                        </span>
                      </div>
                      <div className="mt-2 text-xs font-mono tabular-nums text-[#666666] dark:text-[#A1A1A1]">
                        FF UID: {p.freeFireId} · {p.matchesPlayed} matches · {p.wins} wins · Bal{' '}
                        {formatInr(p.walletBalance)}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {activePlayer && (
            <div className="lg:col-span-7 rounded-xl geist-card p-5 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EBEBEB] dark:border-[#2E2E2E]">
                <div className="flex items-center gap-3.5">
                  <GeistAvatar
                    name={activePlayer.inGameName || activePlayer.fullName}
                    size={40}
                    badgeTone={
                      activePlayer.status === 'ACTIVE'
                        ? 'emerald'
                        : activePlayer.status === 'SUSPENDED'
                        ? 'amber'
                        : 'red'
                    }
                  />
                  <div>
                    <h2 className="text-lg font-semibold text-[#171717] dark:text-[#EDEDED]">
                      {activePlayer.fullName} ({activePlayer.inGameName})
                    </h2>
                    <p className="text-xs font-mono text-[#666666] dark:text-[#A1A1A1] mt-0.5">
                      @{activePlayer.username} · UID: {activePlayer.uid} · Theme: {activePlayer.themeMode}
                    </p>
                  </div>
                </div>

                <select
                  aria-label={`Account status for ${activePlayer.inGameName}`}
                  value={activePlayer.status}
                  onChange={(e) =>
                    updatePlayerModeration(activePlayer.uid, {
                      status: e.target.value as PlayerStatus,
                    })
                  }
                  className="rounded-lg geist-input px-3 py-1.5 text-xs font-semibold"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="SUSPENDED">SUSPENDED</option>
                  <option value="BANNED">BANNED</option>
                </select>
              </div>

              {/* Match History Stats */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                <div>
                  <div className="text-xs text-[#666666] dark:text-[#A1A1A1]">Matches</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-[#171717] dark:text-[#EDEDED]">
                    {activePlayer.matchesPlayed}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#666666] dark:text-[#A1A1A1]">Wins</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-[#171717] dark:text-[#EDEDED]">
                    {activePlayer.wins}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#666666] dark:text-[#A1A1A1]">Win Rate</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                    {Math.round((activePlayer.wins / Math.max(1, activePlayer.matchesPlayed)) * 100)}%
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#666666] dark:text-[#A1A1A1]">Total Kills</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-[#171717] dark:text-[#EDEDED]">
                    {activePlayer.kills}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#666666] dark:text-[#A1A1A1]">K/D Avg</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-[#171717] dark:text-[#EDEDED]">
                    {(activePlayer.kills / Math.max(1, activePlayer.matchesPlayed)).toFixed(2)}
                  </div>
                </div>
              </div>

              {/* Security & Onboarding Verification */}
              <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-y border-[#EBEBEB] dark:border-[#2E2E2E] text-xs">
                <div className="text-[#666666] dark:text-[#A1A1A1]">
                  Age Verified: {activePlayer.ageVerified ? 'Yes' : 'No'} · Legal Consent:{' '}
                  {activePlayer.legalConsentAccepted ? 'Accepted' : 'Pending'} · Tokens:{' '}
                  <span className="font-mono text-[#171717] dark:text-[#EDEDED]">{activePlayer.tokens}</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updatePlayerModeration(activePlayer.uid, {
                      vpnWarning: !activePlayer.vpnWarning,
                    })
                  }
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                    activePlayer.vpnWarning
                      ? 'border-amber-500/50 text-amber-600 dark:text-amber-400 bg-amber-500/10'
                      : 'geist-btn-secondary'
                  }`}
                >
                  <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                  {activePlayer.vpnWarning ? 'VPN Warning Flagged' : 'No VPN Flag'}
                </button>
              </div>

              {/* Edit IGN / Free Fire UID */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label
                    htmlFor="edit-ign"
                    className="block text-xs font-medium text-[#666666] dark:text-[#A1A1A1] mb-1"
                  >
                    In-Game Name
                  </label>
                  <input
                    id="edit-ign"
                    type="text"
                    value={editIgn}
                    onChange={(e) => setEditIgn(e.target.value)}
                    className="w-full rounded-lg geist-input px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="edit-ffuid"
                    className="block text-xs font-medium text-[#666666] dark:text-[#A1A1A1] mb-1"
                  >
                    Free Fire UID
                  </label>
                  <input
                    id="edit-ffuid"
                    type="text"
                    value={editFfUid}
                    onChange={(e) => setEditFfUid(e.target.value)}
                    className="w-full rounded-lg geist-input px-3 py-2 text-sm font-mono"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updatePlayerModeration(activePlayer.uid, {
                      inGameName: editIgn.trim() || activePlayer.inGameName,
                      freeFireId: editFfUid.trim() || activePlayer.freeFireId,
                    })
                  }
                  className="px-4 py-2 rounded-lg geist-btn-primary text-sm font-medium"
                >
                  Save Profile
                </button>
              </div>

              {/* Recent Match History Ledger for Selected Player */}
              <div className="pt-4 border-t border-[#EBEBEB] dark:border-[#2E2E2E] space-y-2.5">
                <h3 className="text-xs font-semibold text-[#666666] dark:text-[#A1A1A1] flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-[#171717] dark:text-[#EDEDED]" aria-hidden="true" />
                  Tournament Match History ({playerMatchHistory.length})
                </h3>
                {playerMatchHistory.length === 0 ? (
                  <p className="text-xs text-[#666666] dark:text-[#A1A1A1]">
                    No tournament placements recorded yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#EBEBEB] dark:divide-[#242424]">
                    {playerMatchHistory.map((m) => (
                      <div key={m.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="font-medium text-[#171717] dark:text-[#EDEDED] truncate">
                            {m.title}
                          </div>
                          <div className="font-mono text-[#666666] dark:text-[#A1A1A1]">
                            {m.status} · Rank #{m.rank} · {m.kills} kills
                          </div>
                        </div>
                        <div className="font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
                          {formatInr(m.prizeWon)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. UNIFIED REQUEST HUB & LIVE CHAT */}
      {section === 'support' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-2">
            <h2 className="text-xs font-semibold text-[#666666] dark:text-[#A1A1A1] mb-2">
              Support Tickets ({tickets.length})
            </h2>
            {tickets.length === 0 && (
              <div className="rounded-xl geist-card p-5 text-center text-xs text-[#666666] dark:text-[#A1A1A1]">
                No support tickets in queue.
              </div>
            )}
            {tickets.map((t) => {
              const isSelected = activeTicket?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTicketId(t.id)}
                  className={`w-full text-left rounded-xl border p-3.5 transition-colors ${
                    isSelected
                      ? 'border-[#171717] dark:border-[#EDEDED] bg-[#FAFAFA] dark:bg-[#1A1A1A]'
                      : 'border-[#EBEBEB] dark:border-[#2E2E2E] bg-white dark:bg-black hover:border-[#C9C9C9] dark:hover:border-[#454545] hover:bg-[#FAFAFA] dark:hover:bg-[#0A0A0A]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-semibold text-[#171717] dark:text-[#EDEDED]">
                      {t.ticketCode}
                    </span>
                    <span
                      className={`text-[11px] font-mono font-semibold ${
                        t.status === 'RESOLVED'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : t.priority === 'HIGH'
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-[#666666] dark:text-[#A1A1A1]'
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-medium text-[#171717] dark:text-[#EDEDED]">
                    {t.subject}
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 text-xs text-[#666666] dark:text-[#A1A1A1] font-mono">
                    <GeistAvatar name={t.userName} size={24} />
                    <span className="truncate">
                      {t.userName} · {t.category} · Priority {t.priority}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {activeTicket && (
            <div className="lg:col-span-7 rounded-xl geist-card p-5 flex flex-col h-[500px]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#EBEBEB] dark:border-[#2E2E2E]">
                <div>
                  <h3 className="text-base font-semibold text-[#171717] dark:text-[#EDEDED] flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[#171717] dark:text-[#EDEDED]" aria-hidden="true" />
                    {activeTicket.ticketCode} · {activeTicket.userName}
                  </h3>
                  <p className="text-xs text-[#666666] dark:text-[#A1A1A1] mt-0.5">
                    {activeTicket.subject}
                  </p>
                </div>

                <select
                  aria-label="Ticket resolution status"
                  value={activeTicket.status}
                  onChange={(e) =>
                    updateTicketStatus(
                      activeTicket.id,
                      e.target.value as SupportTicket['status']
                    )
                  }
                  className="rounded-lg geist-input px-3 py-1.5 text-xs font-semibold"
                >
                  <option value="OPEN">OPEN</option>
                  <option value="IN REVIEW">IN REVIEW</option>
                  <option value="RESOLVED">RESOLVED</option>
                </select>
              </div>

              <div className="flex-1 overflow-y-auto py-4 space-y-3 pr-1">
                {activeMessages.length === 0 ? (
                  <div className="text-xs text-center text-[#666666] dark:text-[#A1A1A1] py-8">
                    No messages in this ticket yet.
                  </div>
                ) : (
                  activeMessages.map((msg) => {
                    const isAdminMsg = msg.senderRole === 'ADMIN';
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isAdminMsg ? 'items-end' : 'items-start'}`}
                      >
                        <div className="flex items-center gap-1.5 text-[11px] text-[#666666] dark:text-[#A1A1A1] mb-1 font-mono tabular-nums">
                          <GeistAvatar name={msg.senderName} size={24} />
                          <span>
                            {msg.senderName} · {msg.senderRole} · {formatShortTime(msg.timestamp)}
                          </span>
                        </div>
                        <div
                          className={`max-w-[82%] rounded-xl px-3.5 py-2 text-sm leading-relaxed ${
                            isAdminMsg
                              ? 'bg-[#171717] text-white dark:bg-[#EDEDED] dark:text-[#0A0A0A]'
                              : 'geist-surface-2 border border-[#EBEBEB] dark:border-[#2E2E2E] text-[#171717] dark:text-[#EDEDED]'
                          }`}
                        >
                          {msg.text}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={chatBottomRef} />
              </div>

              <form
                onSubmit={handleSendChat}
                className="pt-3 border-t border-[#EBEBEB] dark:border-[#2E2E2E] flex items-center gap-2"
              >
                <input
                  type="text"
                  aria-label="Reply to participant"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Write live response to participant..."
                  className="flex-1 rounded-lg geist-input px-3 py-2 text-sm placeholder:text-[#8F8F8F] dark:placeholder:text-[#666666]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg geist-btn-primary text-sm font-medium whitespace-nowrap shrink-0"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  Send
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {/* 3. DPDP ACT 2023 COMPLIANCE QUEUES */}
      {section === 'dpdp' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl geist-card p-5 space-y-3">
            <h2 className="text-base font-semibold text-[#171717] dark:text-[#EDEDED] flex items-center gap-2">
              <Trash2 className="w-4 h-4 text-red-500" aria-hidden="true" />
              Account Deletion Queue (/account_deletion_requests)
            </h2>
            {deletionRequests.length === 0 ? (
              <p className="text-xs text-[#666666] dark:text-[#A1A1A1]">
                No pending account deletion requests.
              </p>
            ) : (
              deletionRequests.map((req) => (
                <div
                  key={req.uid}
                  className="py-3 border-b last:border-b-0 border-[#EBEBEB] dark:border-[#242424] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#171717] dark:text-[#EDEDED]">
                      @{req.username} ({req.uid})
                    </span>
                    <span
                      className={`text-xs font-mono font-semibold ${
                        req.status === 'COMPLETED'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : req.status === 'REJECTED'
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#666666] dark:text-[#A1A1A1]">{req.reason}</p>
                  {req.status === 'PENDING' && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => processDpdpDeletion(req.uid, 'COMPLETED')}
                        className="px-3 py-1 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-medium transition-colors"
                      >
                        Approve & Wipe Account
                      </button>
                      <button
                        type="button"
                        onClick={() => processDpdpDeletion(req.uid, 'REJECTED')}
                        className="px-3 py-1 rounded-lg geist-btn-secondary text-xs font-medium"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="rounded-xl geist-card p-5 space-y-3">
            <h2 className="text-base font-semibold text-[#171717] dark:text-[#EDEDED] flex items-center gap-2">
              <FileDown className="w-4 h-4 text-[#171717] dark:text-[#EDEDED]" aria-hidden="true" />
              Data Export Audit Logs (/data_export_logs)
            </h2>
            {exportLogs.length === 0 ? (
              <p className="text-xs text-[#666666] dark:text-[#A1A1A1]">
                No data export logs recorded.
              </p>
            ) : (
              exportLogs.map((exp) => (
                <div
                  key={exp.id}
                  className="flex items-center justify-between gap-3 py-3 border-b last:border-b-0 border-[#EBEBEB] dark:border-[#242424]"
                >
                  <div>
                    <div className="text-sm font-mono font-medium text-[#171717] dark:text-[#EDEDED]">
                      {exp.id}
                    </div>
                    <div className="text-xs text-[#666666] dark:text-[#A1A1A1] font-mono">
                      User: {exp.uid} · Status:{' '}
                      <span
                        className={
                          exp.status === 'DELIVERED'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }
                      >
                        {exp.status}
                      </span>
                    </div>
                  </div>
                  {exp.status !== 'DELIVERED' && (
                    <button
                      type="button"
                      onClick={() => markDpdpExportDelivered(exp.id)}
                      className="px-3 py-1.5 rounded-lg geist-btn-secondary text-xs font-medium"
                    >
                      Mark Delivered
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 4. ADMIN RBAC & PROFILE AVATAR */}
      {section === 'rbac' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl geist-card p-5 space-y-4">
            <h2 className="text-base font-semibold text-[#171717] dark:text-[#EDEDED] flex items-center gap-2">
              <UserCog className="w-4 h-4 text-[#171717] dark:text-[#EDEDED]" aria-hidden="true" />
              Active Admin Session & Frameless Nav Avatar
            </h2>
            <div className="flex items-center gap-3 text-xs text-[#666666] dark:text-[#A1A1A1]">
              <GeistAvatar
                name={currentAdmin.displayName}
                src={currentAdmin.photoUrl}
                size={40}
                badgeTone="emerald"
              />
              <div className="space-y-0.5">
                <div>
                  Signed in as{' '}
                  <span className="font-semibold text-[#171717] dark:text-[#EDEDED]">
                    {currentAdmin.displayName}
                  </span>{' '}
                  ({currentAdmin.email})
                </div>
                <div className="font-mono">
                  Role: {currentAdmin.role}
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-avatar-url"
                className="block text-xs font-medium text-[#666666] dark:text-[#A1A1A1] mb-1"
              >
                Admin Profile Photo URL (renders frameless on Bottom Nav)
              </label>
              <div className="flex gap-2">
                <input
                  id="admin-avatar-url"
                  type="url"
                  value={photoDraft}
                  onChange={(e) => setPhotoDraft(e.target.value)}
                  placeholder="Leave blank for official Profile SVG icon"
                  className="flex-1 rounded-lg geist-input px-3 py-2 text-sm placeholder:text-[#8F8F8F] dark:placeholder:text-[#666666]"
                />
                <button
                  type="button"
                  onClick={() => updateAdminPhotoUrl(photoDraft.trim())}
                  className="px-4 py-2 rounded-lg geist-btn-primary text-xs font-medium"
                >
                  Apply
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-xl geist-card p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#171717] dark:text-[#EDEDED] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500" aria-hidden="true" />
                Authorized Admin Roster (/admins)
              </h2>
              {admins.length > 0 && (
                <GeistAvatarGroup
                  members={admins.map((a) => ({
                    id: a.uid,
                    name: a.displayName,
                    src: a.photoUrl,
                  }))}
                  size={24}
                  limit={4}
                />
              )}
            </div>
            {admins.length === 0 ? (
              <p className="text-xs text-[#666666] dark:text-[#A1A1A1]">
                No admin records loaded from /admins yet.
              </p>
            ) : (
              admins.map((a) => (
                <div
                  key={a.uid}
                  className="flex items-center justify-between gap-3 py-2.5 border-b last:border-b-0 border-[#EBEBEB] dark:border-[#242424]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <GeistAvatar name={a.displayName} src={a.photoUrl} size={32} />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#171717] dark:text-[#EDEDED] truncate">
                        {a.displayName}
                      </div>
                      <div className="text-xs text-[#666666] dark:text-[#A1A1A1] truncate">
                        {a.email}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-semibold text-[#171717] dark:text-[#EDEDED] shrink-0">
                    {a.role}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="lg:col-span-2 rounded-xl geist-card p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#EBEBEB] dark:border-[#2E2E2E]">
              <div>
                <h2 className="text-base font-semibold text-[#171717] dark:text-[#EDEDED] flex items-center gap-2">
                  <Fingerprint className="w-4 h-4 text-[#171717] dark:text-[#EDEDED]" aria-hidden="true" />
                  Verified Admin Devices (/admin_devices)
                </h2>
                <p className="text-xs text-[#666666] dark:text-[#A1A1A1] mt-0.5">
                  Browser fingerprints verified via FingerprintJS v{deviceFingerprint.version}.
                </p>
              </div>
              <div className="text-xs font-mono tabular-nums text-[#666666] dark:text-[#A1A1A1]">
                This browser:{' '}
                <span className="text-[#171717] dark:text-[#EDEDED]">
                  {formatVisitorIdPreview(deviceFingerprint.visitorId)}
                </span>{' '}
                · {(deviceFingerprint.confidenceScore * 100).toFixed(0)}%
              </div>
            </div>

            {adminDevices.length === 0 ? (
              <p className="text-xs text-[#666666] dark:text-[#A1A1A1]">
                No device fingerprints recorded in /admin_devices yet.
              </p>
            ) : (
              <div className="divide-y divide-[#EBEBEB] dark:divide-[#242424]">
                {adminDevices.map((d) => {
                  const isCurrent = d.visitorId === deviceFingerprint.visitorId;
                  return (
                    <div
                      key={d.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium text-[#171717] dark:text-[#EDEDED]">
                            {d.deviceLabel}
                          </span>
                          <span className="text-xs font-mono text-[#666666] dark:text-[#A1A1A1]">
                            {d.email}
                          </span>
                          {isCurrent && (
                            <span className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">
                              Current Browser
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-mono tabular-nums text-[#666666] dark:text-[#A1A1A1] break-all">
                          ID: {d.visitorId} · Confidence {(d.confidenceScore * 100).toFixed(0)}% · Last
                          seen {new Date(d.lastSeenAt).toLocaleString('en-IN')}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-xs font-mono font-semibold ${
                            d.status === 'TRUSTED'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : d.status === 'PENDING'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {d.status}
                        </span>
                        {d.status !== 'TRUSTED' && (
                          <button
                            type="button"
                            onClick={() => approveAdminDevice(d.id)}
                            className="px-3 py-1.5 rounded-lg geist-btn-primary text-xs font-medium"
                          >
                            Approve
                          </button>
                        )}
                        {d.status !== 'REVOKED' && (
                          <button
                            type="button"
                            onClick={() => revokeAdminDevice(d.id)}
                            className="px-3 py-1.5 rounded-lg geist-btn-secondary text-xs font-medium"
                          >
                            Revoke
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
