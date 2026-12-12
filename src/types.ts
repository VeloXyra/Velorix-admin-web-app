export type AdminTab = 'home' | 'matches' | 'wallet' | 'profile';

export type AdminRole =
  | 'SUPER_ADMIN'
  | 'TOURNAMENT_ADMIN'
  | 'FINANCE_ADMIN'
  | 'SUPPORT_MODERATOR';

export interface AdminMember {
  uid: string;
  email: string;
  role: AdminRole;
  displayName: string;
  photoUrl?: string;
  createdAt: number;
}

export interface GlobalAppState {
  eventId: string;
  eventType: string;
  source: 'ADMIN_PANEL' | 'SYSTEM';
  tournamentId?: string;
  affectedUserId?: string;
  lastUpdatedAt: number;
  version: number;
}

export interface SystemConfig {
  isMaintenance: boolean;
  maintenanceMessage: string;
  maintenanceUntil: string;
  allowedAdminUids: string[];
  upiId: string;
  upiMerchantName: string;
  forceUpdate: boolean;
  latestVersion: string;
  apkDownloadUrl: string;
  otaPatchVersion: string;
  otaPatchNotes: string;
  updatedAt: number;
}

export type BannerCategory = 'ANNOUNCEMENT' | 'BROADCAST' | 'ALERT' | 'NOTICE';
export type BannerActionType = 'TOURNAMENT' | 'WALLET' | 'NOTIFICATIONS' | 'URL';

export interface AnnouncementBanner {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  ctaText: string;
  category: BannerCategory;
  badgeText: string;
  actionType: BannerActionType;
  targetId: string;
  active: boolean;
  order: number;
  updatedAt: number;
}

export interface BroadcastNotification {
  id: string;
  title: string;
  message: string;
  type: 'ANNOUNCEMENT' | 'BROADCAST' | 'SYSTEM' | 'UPDATE';
  tournamentId?: string;
  isRead: boolean;
  timestamp: number;
}

export type TournamentMode = 'SOLO' | 'DUO' | 'SQUAD' | 'CLASH_SQUAD';
export type FreeFireMap = 'Bermuda' | 'Purgatory' | 'Kalahari' | 'Alpine' | 'NeXTerra';
export type TournamentStatus =
  | 'DRAFT'
  | 'UPCOMING'
  | 'LOBBY_LOCKED'
  | 'LIVE'
  | 'VERIFICATION'
  | 'COMPLETED'
  | 'CANCELLED';

export type TieBreakMode = 'SPLIT_TIED_POOL' | 'KILL_TIEBREAKER';

export interface Tournament {
  id: string;
  title: string;
  mode: TournamentMode;
  map: FreeFireMap;
  entryFee: number;
  prizePool: number;
  maxSlots: number;
  filledSlots: number;
  status: TournamentStatus;
  scheduledAt: number;
  roomId: string;
  roomPass: string;
  tieBreakMode: TieBreakMode;
  updatedAt: number;
}

export interface RosterPlayer {
  uid: string;
  inGameName: string;
  freeFireId: string;
  slotNumber: number;
  kills: number;
  rank: number;
  prizeWon: number;
  joinedAt: number;
}

export interface StandingEntry {
  uid: string;
  inGameName: string;
  freeFireId: string;
  rank: number;
  kills: number;
  prizeWon: number;
}

export interface TournamentHistory {
  tournamentId: string;
  title: string;
  tieBreakMode: TieBreakMode;
  standings: StandingEntry[];
  totalPayout: number;
  settledAt: number;
}

export type PlayerStatus = 'ACTIVE' | 'SUSPENDED' | 'BANNED';

export interface PlayerProfile {
  uid: string;
  fullName: string;
  username: string;
  inGameName: string;
  freeFireId: string;
  walletBalance: number;
  tokens: number;
  matchesPlayed: number;
  wins: number;
  kills: number;
  status: PlayerStatus;
  vpnWarning: boolean;
  ageVerified: boolean;
  legalConsentAccepted: boolean;
  legalConsentTimestamp: number;
  themeMode: 'DARK' | 'LIGHT' | 'SYSTEM';
  updatedAt: number;
}

export type TransactionType =
  | 'DEPOSIT'
  | 'WITHDRAWAL'
  | 'ENTRY_FEE'
  | 'PRIZE'
  | 'REFUND'
  | 'BONUS';

export type TransactionStatus = 'COMPLETED' | 'PENDING' | 'FAILED' | 'REJECTED';

export interface WalletTransaction {
  id: string;
  userId: string;
  amount: number;
  type: TransactionType;
  status: TransactionStatus;
  detail: string;
  utrNumber?: string;
  timestamp: number;
}

export interface SupportTicket {
  id: string;
  ticketCode: string;
  userId: string;
  userName: string;
  subject: string;
  category: 'PAYMENT' | 'MATCH_DISPUTE' | 'CHEAT_REPORT' | 'ACCOUNT' | 'FEEDBACK';
  status: 'OPEN' | 'IN REVIEW' | 'RESOLVED';
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  updatedAt: number;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: 'ADMIN' | 'PLAYER';
  text: string;
  timestamp: number;
}

export interface DpdpDeletionRequest {
  uid: string;
  username: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'COMPLETED' | 'REJECTED';
  requestedAt: number;
}

export interface DpdpExportLog {
  id: string;
  uid: string;
  status: 'QUEUED' | 'GENERATED' | 'DELIVERED';
  requestedAt: number;
}

export interface AnalyticsPoint {
  label: string;
  dateKey: string;
  volumeInr: number;
  participantsCount: number;
  fillRatePct: number;
}

export type AdminDeviceStatus = 'TRUSTED' | 'PENDING' | 'REVOKED';

export type AdminDeviceVerificationState =
  | 'LOADING'
  | 'UNAVAILABLE'
  | 'TRUSTED'
  | 'ENROLL_REQUIRED'
  | 'PENDING_APPROVAL'
  | 'REVOKED';

export interface AdminDevice {
  id: string;
  uid: string;
  email: string;
  visitorId: string;
  confidenceScore: number;
  deviceLabel: string;
  status: AdminDeviceStatus;
  createdAt: number;
  lastSeenAt: number;
}

