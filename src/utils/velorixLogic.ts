import type {
  AdminDevice,
  AdminDeviceVerificationState,
  AdminRole,
  AnalyticsPoint,
  AnnouncementBanner,
  BannerActionType,
  BannerCategory,
  GlobalAppState,
  PlayerProfile,
  RosterPlayer,
  StandingEntry,
  TieBreakMode,
  Tournament,
  WalletTransaction,
} from '../types';

export const DEFAULT_PRIZE_SPLITS: Record<number, number> = {
  1: 0.5,
  2: 0.3,
  3: 0.2,
};

export function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
}

export function generateUniqueId(prefix: string, nowMs = Date.now()): string {
  const d = new Date(nowMs);
  const stamp = [
    d.getUTCFullYear(),
    String(d.getUTCMonth() + 1).padStart(2, '0'),
    String(d.getUTCDate()).padStart(2, '0'),
  ].join('');
  const rand = Math.random().toString(36).slice(2, 7);
  return sanitizeId(`${prefix}_${stamp}_${rand}`);
}

export function calculateTiedRankPayouts(
  prizePool: number,
  players: Array<Pick<RosterPlayer, 'uid' | 'inGameName' | 'freeFireId' | 'rank' | 'kills'>>,
  tieBreakMode: TieBreakMode,
  tierShares: Record<number, number> = DEFAULT_PRIZE_SPLITS
): { standings: StandingEntry[]; totalPayout: number } {
  if (prizePool <= 0 || players.length === 0) {
    return {
      standings: players.map((p) => ({
        uid: p.uid,
        inGameName: p.inGameName,
        freeFireId: p.freeFireId,
        rank: Math.max(1, Math.floor(p.rank || 1)),
        kills: Math.max(0, Math.floor(p.kills || 0)),
        prizeWon: 0,
      })),
      totalPayout: 0,
    };
  }

  const normalized = players.map((p) => ({
    uid: p.uid,
    inGameName: p.inGameName,
    freeFireId: p.freeFireId,
    rank: Math.max(1, Math.floor(p.rank || 1)),
    kills: Math.max(0, Math.floor(p.kills || 0)),
  }));

  if (tieBreakMode === 'KILL_TIEBREAKER') {
    const sorted = [...normalized].sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank;
      return b.kills - a.kills;
    });
    const standings: StandingEntry[] = sorted.map((p, idx) => {
      const effectiveRank = idx + 1;
      const share = tierShares[effectiveRank] ?? 0;
      const prizeWon = Math.round(prizePool * share * 100) / 100;
      return {
        ...p,
        rank: effectiveRank,
        prizeWon,
      };
    });
    const totalPayout = Math.round(standings.reduce((acc, s) => acc + s.prizeWon, 0) * 100) / 100;
    return { standings, totalPayout };
  }

  // SPLIT_TIED_POOL: group by assigned rank, sum shares across occupied slots [startSlot .. startSlot + count - 1]
  const sortedByRank = [...normalized].sort((a, b) => a.rank - b.rank || b.kills - a.kills);
  const rankGroups = new Map<number, typeof sortedByRank>();
  for (const player of sortedByRank) {
    const list = rankGroups.get(player.rank) ?? [];
    list.push(player);
    rankGroups.set(player.rank, list);
  }

  const orderedRanks = Array.from(rankGroups.keys()).sort((a, b) => a - b);
  let nextSlot = 1;
  const standings: StandingEntry[] = [];

  for (const rank of orderedRanks) {
    const group = rankGroups.get(rank) ?? [];
    const startSlot = Math.max(rank, nextSlot);
    let combinedShare = 0;
    for (let slot = startSlot; slot < startSlot + group.length; slot++) {
      combinedShare += tierShares[slot] ?? 0;
    }
    const perPlayerPrize = Math.round(((prizePool * combinedShare) / group.length) * 100) / 100;
    for (const player of group) {
      standings.push({
        ...player,
        rank,
        prizeWon: perPlayerPrize,
      });
    }
    nextSlot = startSlot + group.length;
  }

  const totalPayout = Math.round(standings.reduce((acc, s) => acc + s.prizeWon, 0) * 100) / 100;
  return { standings, totalPayout };
}

export function validateUtrFormat(utr: string): boolean {
  const trimmed = utr.trim();
  return /^[a-zA-Z0-9]{10,22}$/.test(trimmed);
}

export function checkUtrReplay(
  utrNumber: string,
  currentTxId: string,
  existingTransactions: WalletTransaction[]
): { isReplay: boolean; conflictingTxId?: string } {
  const normalized = utrNumber.trim().toUpperCase();
  if (!normalized) return { isReplay: false };
  const conflict = existingTransactions.find(
    (tx) =>
      tx.id !== currentTxId &&
      tx.status === 'COMPLETED' &&
      (tx.utrNumber ?? '').trim().toUpperCase() === normalized
  );
  return conflict ? { isReplay: true, conflictingTxId: conflict.id } : { isReplay: false };
}

export function evaluateEscrowDecision(
  tx: WalletTransaction,
  player: PlayerProfile,
  decision: 'APPROVE' | 'REJECT',
  allTransactions: WalletTransaction[]
): {
  ok: boolean;
  error?: string;
  updatedStatus?: 'COMPLETED' | 'REJECTED';
  updatedBalance?: number;
} {
  if (tx.status !== 'PENDING') {
    return { ok: false, error: 'Transaction has already been finalized.' };
  }

  if (decision === 'REJECT') {
    return {
      ok: true,
      updatedStatus: 'REJECTED',
      updatedBalance: player.walletBalance,
    };
  }

  if (tx.type === 'DEPOSIT') {
    if (!tx.utrNumber || !validateUtrFormat(tx.utrNumber)) {
      return { ok: false, error: 'Valid 10-22 character UPI UTR is required before approval.' };
    }
    const replay = checkUtrReplay(tx.utrNumber, tx.id, allTransactions);
    if (replay.isReplay) {
      return {
        ok: false,
        error: `UTR replay detected: already settled in ${replay.conflictingTxId}.`,
      };
    }
    return {
      ok: true,
      updatedStatus: 'COMPLETED',
      updatedBalance: Math.round((player.walletBalance + tx.amount) * 100) / 100,
    };
  }

  if (tx.type === 'WITHDRAWAL') {
    if (player.walletBalance < tx.amount) {
      return {
        ok: false,
        error: `Insufficient player balance (₹${player.walletBalance.toFixed(2)}) for withdrawal of ₹${tx.amount.toFixed(2)}.`,
      };
    }
    return {
      ok: true,
      updatedStatus: 'COMPLETED',
      updatedBalance: Math.round((player.walletBalance - tx.amount) * 100) / 100,
    };
  }

  return {
    ok: true,
    updatedStatus: 'COMPLETED',
    updatedBalance: Math.round((player.walletBalance + tx.amount) * 100) / 100,
  };
}

export function getRoomCredentialGateStatus(
  scheduledAtMs: number,
  nowMs = Date.now()
): {
  isRevealedToPlayers: boolean;
  minutesRemaining: number;
  label: string;
} {
  const diffMs = scheduledAtMs - nowMs;
  const minutesRemaining = Math.ceil(diffMs / 60000);
  if (diffMs <= 15 * 60 * 1000) {
    return {
      isRevealedToPlayers: true,
      minutesRemaining: Math.max(0, minutesRemaining),
      label: diffMs <= 0 ? 'Live / Revealed' : `Revealed (T-${Math.max(1, minutesRemaining)}m)`,
    };
  }
  return {
    isRevealedToPlayers: false,
    minutesRemaining,
    label: `Locked until T-15m (${minutesRemaining}m left)`,
  };
}

export function buildAnnouncementBannerPayload(input: {
  title: string;
  subtitle: string;
  description?: string;
  ctaText?: string;
  category: BannerCategory;
  actionType: BannerActionType;
  targetId?: string;
  order?: number;
  active?: boolean;
  nowMs?: number;
}): AnnouncementBanner {
  const nowMs = input.nowMs ?? Date.now();
  return {
    id: generateUniqueId('ann', nowMs),
    title: input.title.trim().slice(0, 120),
    subtitle: input.subtitle.trim().slice(0, 280),
    description: (input.description ?? input.subtitle).trim().slice(0, 500),
    ctaText: (input.ctaText ?? '').trim().slice(0, 48),
    category: input.category,
    badgeText: input.category,
    actionType: input.actionType,
    targetId: (input.targetId ?? '').trim().slice(0, 512),
    active: input.active ?? true,
    order: Math.max(0, Math.floor(input.order ?? 1)),
    updatedAt: nowMs,
  };
}

export function buildGlobalAppStatePayload(
  eventType: string,
  prevVersion: number,
  opts?: { tournamentId?: string; affectedUserId?: string; nowMs?: number }
): GlobalAppState {
  const nowMs = opts?.nowMs ?? Date.now();
  return {
    eventId: generateUniqueId('evt', nowMs),
    eventType: eventType.slice(0, 64),
    source: 'ADMIN_PANEL',
    ...(opts?.tournamentId ? { tournamentId: opts.tournamentId.slice(0, 128) } : {}),
    ...(opts?.affectedUserId ? { affectedUserId: opts.affectedUserId.slice(0, 128) } : {}),
    lastUpdatedAt: nowMs,
    version: Math.max(1, Math.floor(prevVersion) + 1),
  };
}

export function canPerformAdminAction(
  role: AdminRole,
  capability:
    | 'MANAGE_BANNERS'
    | 'MANAGE_TOURNAMENTS'
    | 'SETTLE_PRIZES'
    | 'APPROVE_ESCROW'
    | 'MANAGE_USERS'
    | 'MANAGE_CONFIG'
    | 'REPLY_SUPPORT'
): boolean {
  if (role === 'SUPER_ADMIN') return true;
  switch (role) {
    case 'TOURNAMENT_ADMIN':
      return (
        capability === 'MANAGE_TOURNAMENTS' ||
        capability === 'SETTLE_PRIZES' ||
        capability === 'MANAGE_BANNERS' ||
        capability === 'REPLY_SUPPORT'
      );
    case 'FINANCE_ADMIN':
      return capability === 'APPROVE_ESCROW' || capability === 'SETTLE_PRIZES';
    case 'SUPPORT_MODERATOR':
      return capability === 'REPLY_SUPPORT' || capability === 'MANAGE_USERS';
    default:
      return false;
  }
}

export function formatInr(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function getAvatarInitials(name: string): string {
  const cleaned = name
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim();
  if (!cleaned) return 'VX';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  const single = parts[0];
  if (single.length >= 2) {
    return single.slice(0, 2).toUpperCase();
  }
  return single.toUpperCase();
}

export function computeSevenDayAnalytics(
  transactions: WalletTransaction[],
  tournaments: Tournament[],
  nowMs = Date.now()
): AnalyticsPoint[] {
  const DAY_MS = 86_400_000;
  const endDate = new Date(nowMs);
  endDate.setHours(0, 0, 0, 0);

  const buckets = new Map<
    string,
    { label: string; volumeInr: number; participantsCount: number; maxSlots: number }
  >();
  const orderedKeys: string[] = [];

  for (let offset = 6; offset >= 0; offset--) {
    const day = new Date(endDate.getTime() - offset * DAY_MS);
    const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(
      day.getDate()
    ).padStart(2, '0')}`;
    const label = day.toLocaleDateString('en-US', { weekday: 'short' });
    orderedKeys.push(key);
    buckets.set(key, { label, volumeInr: 0, participantsCount: 0, maxSlots: 0 });
  }

  for (const tx of transactions) {
    if (tx.status !== 'COMPLETED') continue;
    if (tx.type !== 'DEPOSIT' && tx.type !== 'ENTRY_FEE' && tx.type !== 'PRIZE') continue;
    const d = new Date(tx.timestamp);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.volumeInr = Math.round((bucket.volumeInr + tx.amount) * 100) / 100;
    }
  }

  for (const trn of tournaments) {
    if (trn.status === 'CANCELLED' || trn.status === 'DRAFT') continue;
    const d = new Date(trn.scheduledAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.participantsCount += Math.max(0, trn.filledSlots);
      bucket.maxSlots += Math.max(0, trn.maxSlots);
    }
  }

  return orderedKeys.map((dateKey) => {
    const b = buckets.get(dateKey)!;
    const fillRatePct =
      b.maxSlots > 0 ? Math.min(100, Math.round((b.participantsCount / b.maxSlots) * 100)) : 0;
    return {
      label: b.label,
      dateKey,
      volumeInr: b.volumeInr,
      participantsCount: b.participantsCount,
      fillRatePct,
    };
  });
}

export function buildAdminDeviceId(uid: string, visitorId: string): string {
  return sanitizeId(`${uid}_${visitorId}`);
}

export function summarizeDeviceLabel(userAgent: string): string {
  const ua = userAgent || '';
  let browser = 'Browser';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = 'Chrome';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';

  let os = 'Unknown OS';
  if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  return `${browser} · ${os}`.slice(0, 128);
}

export function formatVisitorIdPreview(visitorId: string): string {
  const clean = visitorId.trim();
  if (!clean) return 'Unavailable';
  if (clean.length <= 16) return clean;
  return `${clean.slice(0, 6)}…${clean.slice(-6)}`;
}

export function evaluateAdminDeviceVerification(
  visitorId: string,
  adminUid: string,
  devices: AdminDevice[],
  devicesLoaded: boolean,
  fingerprintError?: string
): {
  state: AdminDeviceVerificationState;
  matchedDevice: AdminDevice | null;
  trustedCountForAdmin: number;
} {
  if (fingerprintError) {
    return { state: 'UNAVAILABLE', matchedDevice: null, trustedCountForAdmin: 0 };
  }
  if (!visitorId || !adminUid || !devicesLoaded) {
    return { state: 'LOADING', matchedDevice: null, trustedCountForAdmin: 0 };
  }

  const adminScopedDevices = devices.filter((d) => d.uid === adminUid);
  const trustedCountForAdmin = adminScopedDevices.filter((d) => d.status === 'TRUSTED').length;
  const matchedDevice =
    adminScopedDevices.find((d) => d.visitorId === visitorId) ?? null;

  if (matchedDevice) {
    if (matchedDevice.status === 'REVOKED') {
      return { state: 'REVOKED', matchedDevice, trustedCountForAdmin };
    }
    if (matchedDevice.status === 'TRUSTED') {
      return { state: 'TRUSTED', matchedDevice, trustedCountForAdmin };
    }
    if (trustedCountForAdmin === 0) {
      return { state: 'ENROLL_REQUIRED', matchedDevice, trustedCountForAdmin };
    }
    return { state: 'PENDING_APPROVAL', matchedDevice, trustedCountForAdmin };
  }

  if (trustedCountForAdmin === 0) {
    return { state: 'ENROLL_REQUIRED', matchedDevice: null, trustedCountForAdmin: 0 };
  }

  return { state: 'PENDING_APPROVAL', matchedDevice: null, trustedCountForAdmin };
}


