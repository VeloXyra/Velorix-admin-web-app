import React, { useEffect, useMemo, useState } from 'react';
import { Award, CalendarClock, Info, KeyRound, Plus, Trophy, Users } from 'lucide-react';
import { useVelorixStore } from '../store/useVelorixStore';
import type { FreeFireMap, TieBreakMode, TournamentMode, TournamentStatus } from '../types';
import {
  calculateTiedRankPayouts,
  formatInr,
  getRoomCredentialGateStatus,
} from '../utils/velorixLogic';
import { GeistAvatar, GeistAvatarGroup, GeistGauge } from './GeistAvatar';

const STATUS_FILTERS: Array<'ALL' | TournamentStatus> = [
  'ALL',
  'UPCOMING',
  'LOBBY_LOCKED',
  'LIVE',
  'VERIFICATION',
  'COMPLETED',
];

const LIFECYCLE_STATES: TournamentStatus[] = [
  'DRAFT',
  'UPCOMING',
  'LOBBY_LOCKED',
  'LIVE',
  'VERIFICATION',
  'COMPLETED',
  'CANCELLED',
];

function formatEnumLabel(value: string): string {
  return value
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function formatScheduledTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export const MatchesManagementView: React.FC = () => {
  const {
    tournaments,
    rosters,
    history,
    setActiveRosterTournamentId,
    createTournament,
    updateTournamentStatus,
    updateRoomCredentials,
    updateRosterPlayerScore,
    settleTournament,
  } = useVelorixStore();

  const [statusFilter, setStatusFilter] = useState<'ALL' | TournamentStatus>('ALL');
  const [matchSearch, setMatchSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string>('');
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Create tournament form state
  const [newTitle, setNewTitle] = useState('');
  const [newMode, setNewMode] = useState<TournamentMode>('SQUAD');
  const [newMap, setNewMap] = useState<FreeFireMap>('Bermuda');
  const [newEntryFee, setNewEntryFee] = useState('50');
  const [newPrizePool, setNewPrizePool] = useState('10000');
  const [newMaxSlots, setNewMaxSlots] = useState('48');
  const [newMinutes, setNewMinutes] = useState('30');
  const [newTieMode, setNewTieMode] = useState<TieBreakMode>('SPLIT_TIED_POOL');

  const filteredTournaments = useMemo(() => {
    const q = matchSearch.trim().toLowerCase();
    return tournaments.filter((t) => {
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.map.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q)
      );
    });
  }, [tournaments, statusFilter, matchSearch]);

  const selected = useMemo(
    () => tournaments.find((t) => t.id === selectedId) ?? filteredTournaments[0] ?? tournaments[0],
    [tournaments, filteredTournaments, selectedId]
  );

  const [roomIdDraft, setRoomIdDraft] = useState(selected?.roomId ?? '');
  const [roomPassDraft, setRoomPassDraft] = useState(selected?.roomPass ?? '');
  const [settlementTieMode, setSettlementTieMode] = useState<TieBreakMode>(
    selected?.tieBreakMode ?? 'SPLIT_TIED_POOL'
  );

  useEffect(() => {
    setActiveRosterTournamentId(selected?.id ?? '');
    if (selected) {
      setRoomIdDraft(selected.roomId);
      setRoomPassDraft(selected.roomPass);
      setSettlementTieMode(selected.tieBreakMode);
    } else {
      setRoomIdDraft('');
      setRoomPassDraft('');
    }
  }, [selected?.id, selected?.roomId, selected?.roomPass, selected?.tieBreakMode, setActiveRosterTournamentId]);

  const activeRoster = selected ? rosters[selected.id] ?? [] : [];
  const payoutPreview = useMemo(() => {
    if (!selected) return { standings: [], totalPayout: 0 };
    return calculateTiedRankPayouts(selected.prizePool, activeRoster, settlementTieMode);
  }, [selected, activeRoster, settlementTieMode]);

  const tiedRanks = useMemo(() => {
    const counts = new Map<number, number>();
    for (const p of activeRoster) {
      counts.set(p.rank, (counts.get(p.rank) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .filter(([, count]) => count > 1)
      .map(([rank, count]) => ({ rank, count }));
  }, [activeRoster]);

  const gateStatus = selected
    ? getRoomCredentialGateStatus(selected.scheduledAt)
    : null;

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createTournament({
      title: newTitle,
      mode: newMode,
      map: newMap,
      entryFee: Number(newEntryFee) || 0,
      prizePool: Number(newPrizePool) || 0,
      maxSlots: Number(newMaxSlots) || 48,
      minutesFromNow: Number(newMinutes) || 30,
      tieBreakMode: newTieMode,
    });
    if (newTitle.trim()) {
      setNewTitle('');
      setShowCreateForm(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Organizer Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl geist-surface-2 border border-[#EBEBEB] dark:border-[#2E2E2E]">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === st
                  ? 'bg-[#171717] text-white dark:bg-[#EDEDED] dark:text-[#0A0A0A] font-semibold'
                  : 'text-[#666666] dark:text-[#A1A1A1] hover:text-[#171717] dark:hover:text-[#EDEDED]'
              }`}
            >
              {st === 'ALL' ? 'All Events' : formatEnumLabel(st)}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg geist-btn-primary text-sm font-medium whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          {showCreateForm ? 'Close Match Builder' : 'New Free Fire Match'}
        </button>
      </div>

      {/* Create New Match Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateSubmit}
          className="rounded-xl geist-card p-5 space-y-4"
        >
          <h2 className="text-base font-semibold text-[#171717] dark:text-[#EDEDED]">
            Schedule Free Fire Tournament
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="trn-title"
                className="block text-xs font-medium text-[#666666] dark:text-[#A1A1A1] mb-1"
              >
                Tournament Name
              </label>
              <input
                id="trn-title"
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Bermuda Night Qualifier #43"
                className="w-full rounded-lg geist-input px-3 py-2 text-sm placeholder:text-[#8F8F8F] dark:placeholder:text-[#666666]"
              />
            </div>

            <div>
              <label
                htmlFor="trn-mode"
                className="block text-xs font-medium text-[#666666] dark:text-[#A1A1A1] mb-1"
              >
                Mode
              </label>
              <select
                id="trn-mode"
                value={newMode}
                onChange={(e) => setNewMode(e.target.value as TournamentMode)}
                className="w-full rounded-lg geist-input px-3 py-2 text-sm"
              >
                <option value="SQUAD">Squad</option>
                <option value="CLASH_SQUAD">Clash Squad</option>
                <option value="DUO">Duo</option>
                <option value="SOLO">Solo</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="trn-map"
                className="block text-xs font-medium text-[#666666] dark:text-[#A1A1A1] mb-1"
              >
                Map
              </label>
              <select
                id="trn-map"
                value={newMap}
                onChange={(e) => setNewMap(e.target.value as FreeFireMap)}
                className="w-full rounded-lg geist-input px-3 py-2 text-sm"
              >
                <option value="Bermuda">Bermuda</option>
                <option value="Kalahari">Kalahari</option>
                <option value="Purgatory">Purgatory</option>
                <option value="Alpine">Alpine</option>
                <option value="NeXTerra">NeXTerra</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="trn-entry"
                className="block text-xs font-medium text-[#666666] dark:text-[#A1A1A1] mb-1"
              >
                Entry Fee (INR)
              </label>
              <input
                id="trn-entry"
                type="number"
                min={0}
                value={newEntryFee}
                onChange={(e) => setNewEntryFee(e.target.value)}
                className="w-full rounded-lg geist-input px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label
                htmlFor="trn-prize"
                className="block text-xs font-medium text-[#666666] dark:text-[#A1A1A1] mb-1"
              >
                Prize Pool (INR)
              </label>
              <input
                id="trn-prize"
                type="number"
                min={0}
                value={newPrizePool}
                onChange={(e) => setNewPrizePool(e.target.value)}
                className="w-full rounded-lg geist-input px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label
                htmlFor="trn-slots"
                className="block text-xs font-medium text-[#666666] dark:text-[#A1A1A1] mb-1"
              >
                Max Slots
              </label>
              <input
                id="trn-slots"
                type="number"
                min={2}
                max={100}
                value={newMaxSlots}
                onChange={(e) => setNewMaxSlots(e.target.value)}
                className="w-full rounded-lg geist-input px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label
                htmlFor="trn-minutes"
                className="block text-xs font-medium text-[#666666] dark:text-[#A1A1A1] mb-1"
              >
                Drop In (Minutes)
              </label>
              <input
                id="trn-minutes"
                type="number"
                min={5}
                value={newMinutes}
                onChange={(e) => setNewMinutes(e.target.value)}
                className="w-full rounded-lg geist-input px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-2">
            <select
              aria-label="Tie-break mode"
              value={newTieMode}
              onChange={(e) => setNewTieMode(e.target.value as TieBreakMode)}
              className="rounded-lg geist-input px-3 py-2 text-xs"
            >
              <option value="SPLIT_TIED_POOL">Tie Rule: Split Tied Pool</option>
              <option value="KILL_TIEBREAKER">Tie Rule: Kill Tiebreaker</option>
            </select>

            <button
              type="submit"
              className="px-4 py-2 rounded-lg geist-btn-primary text-sm font-medium"
            >
              Create Match
            </button>
          </div>
        </form>
      )}

      {/* Main Split: Tournament List & Active Control Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Tournament Selector List */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold text-[#666666] dark:text-[#A1A1A1]">
              Ongoing & Scheduled Events ({filteredTournaments.length})
            </h2>
          </div>

          <input
            type="search"
            aria-label="Search tournaments by name or map"
            value={matchSearch}
            onChange={(e) => setMatchSearch(e.target.value)}
            placeholder="Filter by match title or map..."
            className="w-full rounded-lg geist-input px-3 py-2 text-sm placeholder:text-[#8F8F8F] dark:placeholder:text-[#666666]"
          />

          {filteredTournaments.length === 0 ? (
            <div className="rounded-xl geist-card p-6 text-center space-y-2">
              <p className="text-sm text-[#666666] dark:text-[#A1A1A1]">
                {tournaments.length === 0
                  ? 'No tournaments found in Firestore yet.'
                  : 'No tournaments match the active filter.'}
              </p>
              {tournaments.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('ALL');
                    setMatchSearch('');
                  }}
                  className="text-xs font-medium text-[#171717] dark:text-[#EDEDED] underline underline-offset-4"
                >
                  Reset filters
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredTournaments.map((t) => {
                const isSelected = selected?.id === t.id;
                const fillPct = Math.min(100, Math.round((t.filledSlots / Math.max(1, t.maxSlots)) * 100));
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedId(t.id)}
                    className={`w-full text-left rounded-xl border p-4 transition-colors ${
                      isSelected
                        ? 'border-[#171717] dark:border-[#EDEDED] bg-[#FAFAFA] dark:bg-[#1A1A1A]'
                        : 'border-[#EBEBEB] dark:border-[#2E2E2E] bg-white dark:bg-black hover:border-[#C9C9C9] dark:hover:border-[#454545] hover:bg-[#FAFAFA] dark:hover:bg-[#0A0A0A]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-sm font-semibold text-[#171717] dark:text-[#EDEDED]">
                        {t.title}
                      </div>
                      <span
                        className={`text-[11px] font-mono font-semibold shrink-0 ${
                          t.status === 'LIVE'
                            ? 'text-red-600 dark:text-red-400'
                            : t.status === 'COMPLETED'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : t.status === 'DRAFT' || t.status === 'CANCELLED'
                            ? 'text-[#666666] dark:text-[#A1A1A1]'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {formatEnumLabel(t.status)}
                      </span>
                    </div>
                    <div className="mt-1.5 text-xs text-[#666666] dark:text-[#A1A1A1] font-mono tabular-nums">
                      {formatEnumLabel(t.mode)} · {t.map} · Pool {formatInr(t.prizePool)} ·{' '}
                      {formatScheduledTime(t.scheduledAt)} IST
                    </div>
                    <div className="mt-2.5 flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-[#EBEBEB] dark:bg-[#242424] overflow-hidden">
                        <div
                          style={{ width: `${fillPct}%` }}
                          className={`h-full rounded-full ${
                            fillPct >= 100 ? 'bg-emerald-500' : 'bg-[#171717] dark:bg-[#EDEDED]'
                          }`}
                        />
                      </div>
                      <span className="text-[11px] font-mono tabular-nums text-[#666666] dark:text-[#A1A1A1]">
                        {t.filledSlots}/{t.maxSlots}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Tournament Bracket, Room Credentials & Roster Settlement */}
        {selected && (
          <div className="lg:col-span-8 space-y-6">
            {/* Lifecycle & T-15 Room Credentials */}
            <div className="rounded-xl geist-card p-5 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EBEBEB] dark:border-[#2E2E2E]">
                <div>
                  <h2 className="text-lg font-semibold text-[#171717] dark:text-[#EDEDED] flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-[#171717] dark:text-[#EDEDED]" aria-hidden="true" />
                    {selected.title}
                  </h2>
                  <p className="text-xs text-[#666666] dark:text-[#A1A1A1] font-mono mt-0.5 flex flex-wrap items-center gap-x-2">
                    <span>{selected.id}</span>
                    <span>·</span>
                    <span>Entry {formatInr(selected.entryFee)}</span>
                    <span>·</span>
                    <span>Prize {formatInr(selected.prizePool)}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="w-3 h-3" aria-hidden="true" />
                      {formatScheduledTime(selected.scheduledAt)} IST
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <GeistGauge
                    value={Math.round((selected.filledSlots / Math.max(1, selected.maxSlots)) * 100)}
                    label="Lobby Capacity"
                    tone={selected.filledSlots >= selected.maxSlots ? 'emerald' : 'neutral'}
                    size={34}
                  />
                  <label htmlFor="lifecycle-select" className="sr-only">
                    Tournament Lifecycle State
                  </label>
                  <select
                    id="lifecycle-select"
                    value={selected.status}
                    onChange={(e) =>
                      updateTournamentStatus(selected.id, e.target.value as TournamentStatus)
                    }
                    className="rounded-lg geist-input px-3 py-2 text-xs font-semibold"
                  >
                    {LIFECYCLE_STATES.map((st) => (
                      <option key={st} value={st}>
                        State: {formatEnumLabel(st)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Time-Gated Room Credentials */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-4">
                  <label
                    htmlFor="room-id-input"
                    className="block text-xs font-medium text-[#666666] dark:text-[#A1A1A1] mb-1"
                  >
                    Free Fire Room ID
                  </label>
                  <input
                    id="room-id-input"
                    type="text"
                    value={roomIdDraft}
                    onChange={(e) => setRoomIdDraft(e.target.value)}
                    placeholder="e.g. 88412095"
                    className="w-full rounded-lg geist-input px-3 py-2 text-sm font-mono"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label
                    htmlFor="room-pass-input"
                    className="block text-xs font-medium text-[#666666] dark:text-[#A1A1A1] mb-1"
                  >
                    Room Password
                  </label>
                  <input
                    id="room-pass-input"
                    type="text"
                    value={roomPassDraft}
                    onChange={(e) => setRoomPassDraft(e.target.value)}
                    placeholder="e.g. VRX429"
                    className="w-full rounded-lg geist-input px-3 py-2 text-sm font-mono"
                  />
                </div>

                <div className="sm:col-span-4">
                  <button
                    type="button"
                    onClick={() => updateRoomCredentials(selected.id, roomIdDraft, roomPassDraft)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg geist-btn-secondary text-sm font-medium"
                  >
                    <KeyRound className="w-4 h-4" aria-hidden="true" />
                    Sync Credentials
                  </button>
                </div>
              </div>

              {gateStatus && (
                <div className="text-xs text-[#666666] dark:text-[#A1A1A1] font-mono">
                  T-15 Visibility Gate:{' '}
                  <span
                    className={
                      gateStatus.isRevealedToPlayers
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'text-amber-600 dark:text-amber-400 font-semibold'
                    }
                  >
                    {gateStatus.label}
                  </span>{' '}
                  · {gateStatus.isRevealedToPlayers ? 'Visible to joined players' : 'Hidden from players until T-15m'}
                </div>
              )}
            </div>

            {/* Live Roster & Tied-Rank Settlement */}
            <div className="rounded-xl geist-card p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="text-base font-semibold text-[#171717] dark:text-[#EDEDED] flex items-center gap-2">
                      <Users className="w-4 h-4 text-[#171717] dark:text-[#EDEDED]" aria-hidden="true" />
                      Live Match Roster & Settlement
                    </h3>
                    {activeRoster.length > 0 && (
                      <GeistAvatarGroup
                        members={activeRoster.map((p) => ({
                          id: p.uid,
                          name: p.inGameName,
                        }))}
                        size={24}
                        limit={3}
                      />
                    )}
                  </div>
                  <p className="text-xs text-[#666666] dark:text-[#A1A1A1] mt-0.5">
                    Assign ranks directly from registered roster players. Tied ranks split pools automatically.
                  </p>
                </div>

                <select
                  aria-label="Settlement Tie Break Mode"
                  value={settlementTieMode}
                  onChange={(e) => setSettlementTieMode(e.target.value as TieBreakMode)}
                  className="rounded-lg geist-input px-3 py-1.5 text-xs font-mono"
                >
                  <option value="SPLIT_TIED_POOL">SPLIT_TIED_POOL</option>
                  <option value="KILL_TIEBREAKER">KILL_TIEBREAKER</option>
                </select>
              </div>

              {tiedRanks.length > 0 && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
                  <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Tied placement detected ({tiedRanks.map((t) => `Rank #${t.rank} × ${t.count}`).join(', ')}). Active mode{' '}
                    <span className="font-mono font-semibold">{formatEnumLabel(settlementTieMode)}</span>{' '}
                    {settlementTieMode === 'SPLIT_TIED_POOL'
                      ? 'splits combined bracket prize shares evenly.'
                      : 'ranks tied players by highest kill count.'}
                  </span>
                </div>
              )}

              {activeRoster.length === 0 ? (
                <p className="text-sm text-[#666666] dark:text-[#A1A1A1] py-6 text-center">
                  No registered players in this lobby yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#EBEBEB] dark:border-[#2E2E2E] text-xs text-[#666666] dark:text-[#A1A1A1]">
                        <th className="py-2 pr-3 font-medium">Slot</th>
                        <th className="py-2 px-3 font-medium">In-Game Name</th>
                        <th className="py-2 px-3 font-medium">Free Fire UID</th>
                        <th className="py-2 px-3 font-medium">Rank</th>
                        <th className="py-2 px-3 font-medium">Kills</th>
                        <th className="py-2 pl-3 text-right font-medium">Projected Payout</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EBEBEB] dark:divide-[#242424] text-sm">
                      {activeRoster.map((player) => {
                        const projected = payoutPreview.standings.find((s) => s.uid === player.uid);
                        return (
                          <tr key={player.uid} className="hover:bg-[#FAFAFA] dark:hover:bg-[#1A1A1A]">
                            <td className="py-2.5 pr-3 font-mono tabular-nums text-xs text-[#666666] dark:text-[#A1A1A1]">
                              #{player.slotNumber}
                            </td>
                            <td className="py-2.5 px-3 font-medium text-[#171717] dark:text-[#EDEDED]">
                              <div className="inline-flex items-center gap-2.5">
                                <GeistAvatar name={player.inGameName} size={24} />
                                <span>{player.inGameName}</span>
                              </div>
                            </td>
                            <td className="py-2.5 px-3 font-mono tabular-nums text-xs text-[#666666] dark:text-[#A1A1A1]">
                              {player.freeFireId}
                            </td>
                            <td className="py-2.5 px-3">
                              <input
                                type="number"
                                min={1}
                                max={100}
                                aria-label={`Rank for ${player.inGameName}`}
                                value={player.rank}
                                onChange={(e) =>
                                  updateRosterPlayerScore(
                                    selected.id,
                                    player.uid,
                                    Number(e.target.value) || 1,
                                    player.kills
                                  )
                                }
                                className="w-16 rounded geist-input px-2 py-1 text-xs font-mono tabular-nums"
                              />
                            </td>
                            <td className="py-2.5 px-3">
                              <input
                                type="number"
                                min={0}
                                max={99}
                                aria-label={`Kills for ${player.inGameName}`}
                                value={player.kills}
                                onChange={(e) =>
                                  updateRosterPlayerScore(
                                    selected.id,
                                    player.uid,
                                    player.rank,
                                    Number(e.target.value) || 0
                                  )
                                }
                                className="w-16 rounded geist-input px-2 py-1 text-xs font-mono tabular-nums"
                              />
                            </td>
                            <td className="py-2.5 pl-3 text-right font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                              {formatInr(projected?.prizeWon ?? 0)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-[#EBEBEB] dark:border-[#2E2E2E]">
                <div className="text-xs font-mono tabular-nums text-[#666666] dark:text-[#A1A1A1]">
                  Total Calculated Payout:{' '}
                  <span className="font-semibold text-[#171717] dark:text-[#EDEDED]">
                    {formatInr(payoutPreview.totalPayout)}
                  </span>{' '}
                  / {formatInr(selected.prizePool)}
                </div>

                <button
                  type="button"
                  disabled={selected.status === 'COMPLETED' || activeRoster.length === 0}
                  onClick={() => settleTournament(selected.id, settlementTieMode)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg geist-btn-primary disabled:opacity-40 disabled:cursor-not-allowed text-sm font-medium"
                >
                  <Award className="w-4 h-4" aria-hidden="true" />
                  {selected.status === 'COMPLETED'
                    ? 'Already Settled'
                    : 'Settle Tournament & Credit Wallets'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Settled History Ledger */}
      <section className="rounded-xl geist-card p-5">
        <h3 className="text-base font-semibold text-[#171717] dark:text-[#EDEDED] mb-3">
          Settled Tournament History ({history.length})
        </h3>
        {history.length === 0 ? (
          <p className="text-xs text-[#666666] dark:text-[#A1A1A1]">
            No settled tournaments recorded yet.
          </p>
        ) : (
          <div className="space-y-3">
            {history.map((h) => (
              <div
                key={h.tournamentId}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2.5 border-b last:border-b-0 border-[#EBEBEB] dark:border-[#242424]"
              >
                <div>
                  <div className="text-sm font-medium text-[#171717] dark:text-[#EDEDED]">
                    {h.title}
                  </div>
                  <div className="text-xs text-[#666666] dark:text-[#A1A1A1] font-mono">
                    {formatEnumLabel(h.tieBreakMode)} ·{' '}
                    {h.standings.slice(0, 3).map((s) => `#${s.rank} ${s.inGameName}`).join(' · ')}
                  </div>
                </div>
                <div className="text-sm font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                  {formatInr(h.totalPayout)} settled
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
