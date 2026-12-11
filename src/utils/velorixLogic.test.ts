import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAnnouncementBannerPayload,
  buildGlobalAppStatePayload,
  calculateTiedRankPayouts,
  canPerformAdminAction,
  checkUtrReplay,
  evaluateEscrowDecision,
  getAvatarInitials,
  getRoomCredentialGateStatus,
  validateUtrFormat,
} from './velorixLogic';
import type { PlayerProfile, WalletTransaction } from '../types';

test('calculateTiedRankPayouts splits tied 1st place pool equally in SPLIT_TIED_POOL mode', () => {
  const result = calculateTiedRankPayouts(
    1000,
    [
      { uid: 'u1', inGameName: 'VortexFF', freeFireId: '111', rank: 1, kills: 8 },
      { uid: 'u2', inGameName: 'BlazeOP', freeFireId: '222', rank: 1, kills: 6 },
      { uid: 'u3', inGameName: 'NovaX', freeFireId: '333', rank: 3, kills: 5 },
    ],
    'SPLIT_TIED_POOL'
  );

  const u1 = result.standings.find((s) => s.uid === 'u1');
  const u2 = result.standings.find((s) => s.uid === 'u2');
  const u3 = result.standings.find((s) => s.uid === 'u3');

  assert.equal(u1?.prizeWon, 400);
  assert.equal(u2?.prizeWon, 400);
  assert.equal(u3?.prizeWon, 200);
  assert.equal(result.totalPayout, 1000);
});

test('calculateTiedRankPayouts breaks ties by kills in KILL_TIEBREAKER mode', () => {
  const result = calculateTiedRankPayouts(
    1000,
    [
      { uid: 'u1', inGameName: 'VortexFF', freeFireId: '111', rank: 1, kills: 4 },
      { uid: 'u2', inGameName: 'BlazeOP', freeFireId: '222', rank: 1, kills: 9 },
      { uid: 'u3', inGameName: 'NovaX', freeFireId: '333', rank: 3, kills: 5 },
    ],
    'KILL_TIEBREAKER'
  );

  const u2 = result.standings.find((s) => s.uid === 'u2');
  const u1 = result.standings.find((s) => s.uid === 'u1');
  assert.equal(u2?.rank, 1);
  assert.equal(u2?.prizeWon, 500);
  assert.equal(u1?.rank, 2);
  assert.equal(u1?.prizeWon, 300);
});

test('validateUtrFormat and checkUtrReplay block duplicate UTRs', () => {
  assert.equal(validateUtrFormat('434512908765'), true);
  assert.equal(validateUtrFormat('short'), false);

  const existing: WalletTransaction[] = [
    {
      id: 'tx_1',
      userId: 'u1',
      amount: 500,
      type: 'DEPOSIT',
      status: 'COMPLETED',
      detail: 'UPI Deposit UTR 434512908765',
      utrNumber: '434512908765',
      timestamp: 1000,
    },
  ];

  const replay = checkUtrReplay('434512908765', 'tx_2', existing);
  assert.equal(replay.isReplay, true);
  assert.equal(replay.conflictingTxId, 'tx_1');
});

test('evaluateEscrowDecision credits deposits atomically and blocks insufficient withdrawals', () => {
  const player: PlayerProfile = {
    uid: 'u1',
    fullName: 'Aarav',
    username: 'aarav_ff',
    inGameName: 'VortexFF',
    freeFireId: '20491029',
    walletBalance: 250,
    tokens: 10,
    matchesPlayed: 12,
    wins: 3,
    kills: 41,
    status: 'ACTIVE',
    vpnWarning: false,
    ageVerified: true,
    legalConsentAccepted: true,
    legalConsentTimestamp: 1000,
    themeMode: 'DARK',
    updatedAt: 1000,
  };

  const depositTx: WalletTransaction = {
    id: 'tx_dep',
    userId: 'u1',
    amount: 500,
    type: 'DEPOSIT',
    status: 'PENDING',
    detail: 'UPI Deposit',
    utrNumber: '612398761234',
    timestamp: 2000,
  };

  const approveDep = evaluateEscrowDecision(depositTx, player, 'APPROVE', [depositTx]);
  assert.equal(approveDep.ok, true);
  assert.equal(approveDep.updatedBalance, 750);

  const overdrawTx: WalletTransaction = {
    id: 'tx_wd',
    userId: 'u1',
    amount: 900,
    type: 'WITHDRAWAL',
    status: 'PENDING',
    detail: 'UPI Withdrawal',
    timestamp: 3000,
  };

  const failWd = evaluateEscrowDecision(overdrawTx, player, 'APPROVE', [overdrawTx]);
  assert.equal(failWd.ok, false);
});

test('getRoomCredentialGateStatus respects T-15 minute rule', () => {
  const now = 1_700_000_000_000;
  const locked = getRoomCredentialGateStatus(now + 25 * 60_000, now);
  assert.equal(locked.isRevealedToPlayers, false);

  const revealed = getRoomCredentialGateStatus(now + 10 * 60_000, now);
  assert.equal(revealed.isRevealedToPlayers, true);
});

test('buildAnnouncementBannerPayload and buildGlobalAppStatePayload generate unique IDs and increment version', () => {
  const b1 = buildAnnouncementBannerPayload({
    title: 'Weekend Bermuda Cup',
    subtitle: 'Registrations open now',
    category: 'ANNOUNCEMENT',
    actionType: 'TOURNAMENT',
    targetId: 't_bermuda_42',
  });
  const b2 = buildAnnouncementBannerPayload({
    title: 'Weekend Bermuda Cup',
    subtitle: 'Registrations open now',
    category: 'ANNOUNCEMENT',
    actionType: 'TOURNAMENT',
    targetId: 't_bermuda_42',
  });

  assert.notEqual(b1.id, b2.id);
  const evt = buildGlobalAppStatePayload('BANNER_PUBLISHED', 14);
  assert.equal(evt.source, 'ADMIN_PANEL');
  assert.equal(evt.version, 15);
});

test('canPerformAdminAction enforces RBAC permissions', () => {
  assert.equal(canPerformAdminAction('SUPER_ADMIN', 'MANAGE_CONFIG'), true);
  assert.equal(canPerformAdminAction('FINANCE_ADMIN', 'APPROVE_ESCROW'), true);
  assert.equal(canPerformAdminAction('FINANCE_ADMIN', 'MANAGE_TOURNAMENTS'), false);
  assert.equal(canPerformAdminAction('SUPPORT_MODERATOR', 'REPLY_SUPPORT'), true);
});

test('getAvatarInitials derives 2-letter uppercase initials cleanly', () => {
  assert.equal(getAvatarInitials('Anant Verma'), 'AV');
  assert.equal(getAvatarInitials('VortexFF'), 'VO');
  assert.equal(getAvatarInitials('  '), 'VX');
});

