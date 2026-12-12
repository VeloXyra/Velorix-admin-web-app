import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { ref as rtdbRef, set as rtdbSet } from 'firebase/database';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  where,
  writeBatch,
  type Firestore,
  type WriteBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  isFirebaseConfigured,
  OperationType,
  rtdb,
  testConnection,
} from '../firebase';
import type {
  AdminDevice,
  AdminDeviceVerificationState,
  AdminMember,
  AnnouncementBanner,
  BroadcastNotification,
  ChatMessage,
  DpdpDeletionRequest,
  DpdpExportLog,
  GlobalAppState,
  PlayerProfile,
  PlayerStatus,
  RosterPlayer,
  SupportTicket,
  SystemConfig,
  TieBreakMode,
  Tournament,
  TournamentHistory,
  TournamentStatus,
  WalletTransaction,
} from '../types';
import {
  collectDeviceFingerprint,
  type DeviceFingerprintSnapshot,
} from '../utils/deviceFingerprint';
import {
  buildAdminDeviceId,
  buildAnnouncementBannerPayload,
  buildGlobalAppStatePayload,
  calculateTiedRankPayouts,
  canPerformAdminAction,
  evaluateAdminDeviceVerification,
  evaluateEscrowDecision,
  generateUniqueId,
} from '../utils/velorixLogic';

interface ActionFeedback {
  type: 'success' | 'error';
  text: string;
}

const EMPTY_GLOBAL_STATE: GlobalAppState = {
  eventId: '',
  eventType: '',
  source: 'ADMIN_PANEL',
  lastUpdatedAt: 0,
  version: 0,
};

const EMPTY_SYSTEM_CONFIG: SystemConfig = {
  isMaintenance: false,
  maintenanceMessage: '',
  maintenanceUntil: '',
  allowedAdminUids: [],
  upiId: '',
  upiMerchantName: '',
  forceUpdate: false,
  latestVersion: '',
  apkDownloadUrl: '',
  otaPatchVersion: '',
  otaPatchNotes: '',
  updatedAt: 0,
};

const BOOTSTRAP_ADMIN_EMAILS = ['anantisback47@gmail.com', 'service.veloxyra@gmail.com'];

interface VelorixContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  mode: 'GATE' | 'LIVE_FIREBASE';
  isAuthorizedAdmin: boolean;
  currentAdmin: AdminMember;
  deviceFingerprint: DeviceFingerprintSnapshot;
  deviceVerification: {
    state: AdminDeviceVerificationState;
    matchedDevice: AdminDevice | null;
    trustedCountForAdmin: number;
  };
  adminDevices: AdminDevice[];
  refreshFingerprint: () => Promise<void>;
  enrollCurrentDevice: () => Promise<void>;
  requestDeviceApproval: () => Promise<void>;
  approveAdminDevice: (deviceId: string) => Promise<void>;
  revokeAdminDevice: (deviceId: string) => Promise<void>;
  updateAdminPhotoUrl: (url: string) => void;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  feedback: ActionFeedback | null;
  clearFeedback: () => void;

  globalState: GlobalAppState;
  systemConfig: SystemConfig;
  admins: AdminMember[];
  banners: AnnouncementBanner[];
  notifications: BroadcastNotification[];
  tournaments: Tournament[];
  rosters: Record<string, RosterPlayer[]>;
  history: TournamentHistory[];
  players: PlayerProfile[];
  transactions: WalletTransaction[];
  tickets: SupportTicket[];
  chatMessages: Record<string, ChatMessage[]>;
  deletionRequests: DpdpDeletionRequest[];
  exportLogs: DpdpExportLog[];

  setActiveRosterTournamentId: (tournamentId: string) => void;
  setActiveSupportTicketId: (ticketId: string) => void;

  publishBanner: (input: {
    title: string;
    subtitle: string;
    description: string;
    ctaText: string;
    category: AnnouncementBanner['category'];
    actionType: AnnouncementBanner['actionType'];
    targetId: string;
  }) => Promise<void>;
  toggleBannerActive: (bannerId: string) => Promise<void>;
  publishBroadcastNotification: (input: {
    title: string;
    message: string;
    type: BroadcastNotification['type'];
    tournamentId?: string;
  }) => Promise<void>;
  updateSystemConfig: (patch: Partial<SystemConfig>, eventType: string) => Promise<void>;

  createTournament: (input: {
    title: string;
    mode: Tournament['mode'];
    map: Tournament['map'];
    entryFee: number;
    prizePool: number;
    maxSlots: number;
    minutesFromNow: number;
    tieBreakMode: TieBreakMode;
  }) => Promise<void>;
  updateTournamentStatus: (tournamentId: string, status: TournamentStatus) => Promise<void>;
  updateRoomCredentials: (tournamentId: string, roomId: string, roomPass: string) => Promise<void>;
  updateRosterPlayerScore: (
    tournamentId: string,
    uid: string,
    rank: number,
    kills: number
  ) => Promise<void>;
  settleTournament: (tournamentId: string, tieBreakMode: TieBreakMode) => Promise<void>;

  decideTransaction: (txId: string, decision: 'APPROVE' | 'REJECT') => Promise<void>;

  updatePlayerModeration: (
    uid: string,
    patch: Partial<Pick<PlayerProfile, 'status' | 'vpnWarning' | 'inGameName' | 'freeFireId'>>
  ) => Promise<void>;
  updateTicketStatus: (ticketId: string, status: SupportTicket['status']) => Promise<void>;
  sendSupportMessage: (ticketId: string, text: string) => Promise<void>;
  processDpdpDeletion: (uid: string, status: DpdpDeletionRequest['status']) => Promise<void>;
  markDpdpExportDelivered: (exportId: string) => Promise<void>;
}

const VelorixContext = createContext<VelorixContextValue | null>(null);

export const VelorixProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [mode, setMode] = useState<'GATE' | 'LIVE_FIREBASE'>('GATE');

  const [feedback, setFeedback] = useState<ActionFeedback | null>(null);
  const [globalState, setGlobalState] = useState<GlobalAppState>(EMPTY_GLOBAL_STATE);
  const [systemConfig, setSystemConfig] = useState<SystemConfig>(EMPTY_SYSTEM_CONFIG);
  const [admins, setAdmins] = useState<AdminMember[]>([]);
  const [banners, setBanners] = useState<AnnouncementBanner[]>([]);
  const [notifications, setNotifications] = useState<BroadcastNotification[]>([]);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [rosters, setRosters] = useState<Record<string, RosterPlayer[]>>({});
  const [history, setHistory] = useState<TournamentHistory[]>([]);
  const [players, setPlayers] = useState<PlayerProfile[]>([]);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [chatMessages, setChatMessages] = useState<Record<string, ChatMessage[]>>({});
  const [deletionRequests, setDeletionRequests] = useState<DpdpDeletionRequest[]>([]);
  const [exportLogs, setExportLogs] = useState<DpdpExportLog[]>([]);

  const [activeRosterTournamentId, setActiveRosterTournamentId] = useState<string>('');
  const [activeSupportTicketId, setActiveSupportTicketId] = useState<string>('');
  const [adminPhotoOverride, setAdminPhotoOverride] = useState<string>('');

  const [deviceFingerprint, setDeviceFingerprint] = useState<DeviceFingerprintSnapshot>({
    status: 'LOADING',
    visitorId: '',
    confidenceScore: 0,
    version: '5.3.0',
    deviceLabel: '',
  });
  const [ownAdminRecord, setOwnAdminRecord] = useState<AdminMember | null>(null);
  const [ownDevices, setOwnDevices] = useState<AdminDevice[]>([]);
  const [ownDevicesLoaded, setOwnDevicesLoaded] = useState(false);
  const [allAdminDevices, setAllAdminDevices] = useState<AdminDevice[]>([]);
  const lastSeenSyncedDeviceRef = useRef<string>('');

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
  }, []);

  const clearFeedback = useCallback(() => setFeedback(null), []);

  const refreshFingerprint = useCallback(async () => {
    setDeviceFingerprint((prev) => ({
      ...prev,
      status: 'LOADING',
      error: undefined,
    }));
    const snap = await collectDeviceFingerprint();
    setDeviceFingerprint(snap);
  }, []);

  useEffect(() => {
    refreshFingerprint().catch(() => {});
  }, [refreshFingerprint]);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setAuthReady(true);
      return;
    }
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user && user.emailVerified) {
        testConnection().catch(() => {});
        setMode('LIVE_FIREBASE');
      } else {
        setMode('GATE');
        setOwnAdminRecord(null);
        setOwnDevices([]);
        setOwnDevicesLoaded(false);
        setAllAdminDevices([]);
        lastSeenSyncedDeviceRef.current = '';
      }
    });
    return unsub;
  }, []);

  const isBootstrappedUser = useMemo(() => {
    return Boolean(
      firebaseUser?.emailVerified &&
        firebaseUser.email &&
        BOOTSTRAP_ADMIN_EMAILS.includes(firebaseUser.email)
    );
  }, [firebaseUser]);

  const isAuthorizedAdmin = useMemo(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) return false;
    if (isBootstrappedUser) return true;
    return (
      systemConfig.allowedAdminUids.includes(firebaseUser.uid) ||
      ownAdminRecord?.uid === firebaseUser.uid ||
      admins.some((a) => a.uid === firebaseUser.uid)
    );
  }, [firebaseUser, isBootstrappedUser, systemConfig.allowedAdminUids, ownAdminRecord, admins]);

  const deviceVerification = useMemo(() => {
    return evaluateAdminDeviceVerification(
      deviceFingerprint.visitorId,
      firebaseUser?.uid ?? '',
      ownDevices,
      ownDevicesLoaded,
      deviceFingerprint.error
    );
  }, [
    deviceFingerprint.visitorId,
    deviceFingerprint.error,
    firebaseUser?.uid,
    ownDevices,
    ownDevicesLoaded,
  ]);

  const isDeviceTrusted = deviceVerification.state === 'TRUSTED';

  const currentAdmin: AdminMember = useMemo(() => {
    if (firebaseUser) {
      const matched =
        admins.find((a) => a.uid === firebaseUser.uid || a.email === firebaseUser.email) ??
        ownAdminRecord ??
        undefined;
      return {
        uid: firebaseUser.uid,
        email: firebaseUser.email ?? '',
        role: matched?.role ?? (isBootstrappedUser ? 'SUPER_ADMIN' : 'TOURNAMENT_ADMIN'),
        displayName: firebaseUser.displayName ?? matched?.displayName ?? firebaseUser.email ?? 'Admin',
        photoUrl: adminPhotoOverride || firebaseUser.photoURL || matched?.photoUrl || '',
        createdAt: matched?.createdAt ?? 0,
      };
    }
    return {
      uid: '',
      email: '',
      role: 'TOURNAMENT_ADMIN',
      displayName: '',
      photoUrl: '',
      createdAt: 0,
    };
  }, [firebaseUser, admins, ownAdminRecord, isBootstrappedUser, adminPhotoOverride]);

  const reportSnapshotError = useCallback(
    (err: unknown, op: OperationType, path: string) => {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`Firestore ${op} error at ${path}:`, msg);
      notify('error', `Firestore sync failed (${path}): ${msg}`);
    },
    [notify]
  );

  // Pre-gate identity & device fingerprint verification listeners
  useEffect(() => {
    if (
      !authReady ||
      mode !== 'LIVE_FIREBASE' ||
      !firebaseUser ||
      !firebaseUser.emailVerified ||
      !isFirebaseConfigured ||
      !db
    ) {
      return;
    }

    const firestore = db;
    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        doc(firestore, 'system_config', 'global'),
        (snap) => {
          setSystemConfig(snap.exists() ? (snap.data() as SystemConfig) : EMPTY_SYSTEM_CONFIG);
        },
        (err) => reportSnapshotError(err, OperationType.GET, 'system_config/global')
      )
    );

    unsubs.push(
      onSnapshot(
        doc(firestore, 'admins', firebaseUser.uid),
        (snap) => {
          setOwnAdminRecord(snap.exists() ? (snap.data() as AdminMember) : null);
        },
        (err) => reportSnapshotError(err, OperationType.GET, `admins/${firebaseUser.uid}`)
      )
    );

    unsubs.push(
      onSnapshot(
        query(
          collection(firestore, 'admin_devices'),
          where('uid', '==', firebaseUser.uid),
          limit(25)
        ),
        (snap) => {
          setOwnDevices(snap.docs.map((d) => d.data() as AdminDevice));
          setOwnDevicesLoaded(true);
        },
        (err) => reportSnapshotError(err, OperationType.LIST, 'admin_devices')
      )
    );

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, mode, firebaseUser, reportSnapshotError]);

  // Live Firestore operational subscriptions only after both RBAC AND FingerprintJS trust pass
  useEffect(() => {
    if (
      !authReady ||
      mode !== 'LIVE_FIREBASE' ||
      !firebaseUser ||
      !isAuthorizedAdmin ||
      !isDeviceTrusted ||
      !isFirebaseConfigured ||
      !db
    ) {
      return;
    }

    const firestore = db;
    const unsubs: Array<() => void> = [];

    unsubs.push(
      onSnapshot(
        doc(firestore, 'global_app_state', 'latest'),
        (snap) => {
          setGlobalState(snap.exists() ? (snap.data() as GlobalAppState) : EMPTY_GLOBAL_STATE);
        },
        (err) => reportSnapshotError(err, OperationType.GET, 'global_app_state/latest')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(firestore, 'admins'), limit(50)),
        (snap) => {
          setAdmins(snap.docs.map((d) => d.data() as AdminMember));
        },
        (err) => reportSnapshotError(err, OperationType.LIST, 'admins')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(firestore, 'admin_devices'), orderBy('lastSeenAt', 'desc'), limit(100)),
        (snap) => {
          setAllAdminDevices(snap.docs.map((d) => d.data() as AdminDevice));
        },
        (err) => reportSnapshotError(err, OperationType.LIST, 'admin_devices')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(firestore, 'banners'), orderBy('order', 'asc'), limit(25)),
        (snap) => {
          setBanners(snap.docs.map((d) => d.data() as AnnouncementBanner));
        },
        (err) => reportSnapshotError(err, OperationType.LIST, 'banners')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(firestore, 'notifications'), orderBy('timestamp', 'desc'), limit(50)),
        (snap) => {
          setNotifications(snap.docs.map((d) => d.data() as BroadcastNotification));
        },
        (err) => reportSnapshotError(err, OperationType.LIST, 'notifications')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(firestore, 'tournaments'), orderBy('scheduledAt', 'desc'), limit(50)),
        (snap) => {
          setTournaments(snap.docs.map((d) => d.data() as Tournament));
        },
        (err) => reportSnapshotError(err, OperationType.LIST, 'tournaments')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(firestore, 'tournament_history'), orderBy('settledAt', 'desc'), limit(50)),
        (snap) => {
          setHistory(snap.docs.map((d) => d.data() as TournamentHistory));
        },
        (err) => reportSnapshotError(err, OperationType.LIST, 'tournament_history')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(firestore, 'transactions'), orderBy('timestamp', 'desc'), limit(100)),
        (snap) => {
          setTransactions(snap.docs.map((d) => d.data() as WalletTransaction));
        },
        (err) => reportSnapshotError(err, OperationType.LIST, 'transactions')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(firestore, 'users'), limit(100)),
        (snap) => {
          setPlayers(snap.docs.map((d) => d.data() as PlayerProfile));
        },
        (err) => reportSnapshotError(err, OperationType.LIST, 'users')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(firestore, 'support_tickets'), orderBy('updatedAt', 'desc'), limit(50)),
        (snap) => {
          setTickets(snap.docs.map((d) => d.data() as SupportTicket));
        },
        (err) => reportSnapshotError(err, OperationType.LIST, 'support_tickets')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(firestore, 'account_deletion_requests'), limit(50)),
        (snap) => {
          setDeletionRequests(snap.docs.map((d) => d.data() as DpdpDeletionRequest));
        },
        (err) => reportSnapshotError(err, OperationType.LIST, 'account_deletion_requests')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(firestore, 'data_export_logs'), limit(50)),
        (snap) => {
          setExportLogs(snap.docs.map((d) => d.data() as DpdpExportLog));
        },
        (err) => reportSnapshotError(err, OperationType.LIST, 'data_export_logs')
      )
    );

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, mode, firebaseUser, isAuthorizedAdmin, isDeviceTrusted, reportSnapshotError]);

  // Refresh lastSeenAt once per session when a trusted browser unlocks the admin workspace
  useEffect(() => {
    const matched = deviceVerification.matchedDevice;
    if (
      !isAuthorizedAdmin ||
      !isDeviceTrusted ||
      !matched ||
      !db ||
      lastSeenSyncedDeviceRef.current === matched.id
    ) {
      return;
    }
    lastSeenSyncedDeviceRef.current = matched.id;
    const updated: AdminDevice = {
      ...matched,
      confidenceScore: deviceFingerprint.confidenceScore,
      deviceLabel: deviceFingerprint.deviceLabel || matched.deviceLabel,
      lastSeenAt: Date.now(),
    };
    setDoc(doc(db, 'admin_devices', matched.id), updated).catch(() => {});
  }, [
    isAuthorizedAdmin,
    isDeviceTrusted,
    deviceVerification.matchedDevice,
    deviceFingerprint.confidenceScore,
    deviceFingerprint.deviceLabel,
  ]);

  // Live roster subcollection listener for currently selected tournament
  useEffect(() => {
    if (
      !activeRosterTournamentId ||
      mode !== 'LIVE_FIREBASE' ||
      !isAuthorizedAdmin ||
      !isDeviceTrusted ||
      !db
    ) {
      return;
    }
    const q = query(
      collection(db, 'admin_match_rosters', activeRosterTournamentId, 'players'),
      orderBy('slotNumber', 'asc'),
      limit(100)
    );
    return onSnapshot(
      q,
      (snap) => {
        setRosters((prev) => ({
          ...prev,
          [activeRosterTournamentId]: snap.docs.map((d) => d.data() as RosterPlayer),
        }));
      },
      (err) =>
        reportSnapshotError(
          err,
          OperationType.LIST,
          `admin_match_rosters/${activeRosterTournamentId}/players`
        )
    );
  }, [activeRosterTournamentId, mode, isAuthorizedAdmin, isDeviceTrusted, reportSnapshotError]);

  // Live support ticket messages listener
  useEffect(() => {
    if (
      !activeSupportTicketId ||
      mode !== 'LIVE_FIREBASE' ||
      !isAuthorizedAdmin ||
      !isDeviceTrusted ||
      !db
    ) {
      return;
    }
    const q = query(
      collection(db, 'support_tickets', activeSupportTicketId, 'messages'),
      orderBy('timestamp', 'asc'),
      limit(100)
    );
    return onSnapshot(
      q,
      (snap) => {
        setChatMessages((prev) => ({
          ...prev,
          [activeSupportTicketId]: snap.docs.map((d) => d.data() as ChatMessage),
        }));
      },
      (err) =>
        reportSnapshotError(
          err,
          OperationType.LIST,
          `support_tickets/${activeSupportTicketId}/messages`
        )
    );
  }, [activeSupportTicketId, mode, isAuthorizedAdmin, isDeviceTrusted, reportSnapshotError]);

  const signInWithGoogle = useCallback(async () => {
    if (!isFirebaseConfigured || !auth) {
      notify('error', 'VITE_FIREBASE_API_KEY is not configured in the environment.');
      return;
    }
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
      setMode('LIVE_FIREBASE');
      notify('success', 'Signed in to Velorix Admin.');
    } catch (error) {
      notify('error', error instanceof Error ? error.message : 'Google Sign-In failed.');
    }
  }, [notify]);

  const logout = useCallback(async () => {
    if (firebaseUser && auth) {
      await signOut(auth);
    }
    setMode('GATE');
    setOwnAdminRecord(null);
    setOwnDevices([]);
    setOwnDevicesLoaded(false);
    setAllAdminDevices([]);
    lastSeenSyncedDeviceRef.current = '';
    setGlobalState(EMPTY_GLOBAL_STATE);
    setSystemConfig(EMPTY_SYSTEM_CONFIG);
    setAdmins([]);
    setBanners([]);
    setNotifications([]);
    setTournaments([]);
    setRosters({});
    setHistory([]);
    setPlayers([]);
    setTransactions([]);
    setTickets([]);
    setChatMessages({});
    setDeletionRequests([]);
    setExportLogs([]);
  }, [firebaseUser]);

  const enrollCurrentDevice = useCallback(async () => {
    if (!firebaseUser || !isAuthorizedAdmin || !db || !deviceFingerprint.visitorId) {
      notify('error', 'Wait for browser fingerprint calculation before enrolling this device.');
      return;
    }
    const deviceId = buildAdminDeviceId(firebaseUser.uid, deviceFingerprint.visitorId);
    const nowMs = Date.now();
    const record: AdminDevice = {
      id: deviceId,
      uid: firebaseUser.uid,
      email: (firebaseUser.email ?? '').slice(0, 256),
      visitorId: deviceFingerprint.visitorId,
      confidenceScore: deviceFingerprint.confidenceScore,
      deviceLabel: deviceFingerprint.deviceLabel || 'Browser',
      status: isBootstrappedUser ? 'TRUSTED' : 'PENDING',
      createdAt: deviceVerification.matchedDevice?.createdAt ?? nowMs,
      lastSeenAt: nowMs,
    };
    try {
      await setDoc(doc(db, 'admin_devices', deviceId), record);
      notify(
        'success',
        record.status === 'TRUSTED'
          ? 'Browser fingerprint verified and registered as trusted.'
          : 'Device fingerprint submitted. A Super Admin must approve this browser.'
      );
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Device enrollment failed.');
    }
  }, [
    firebaseUser,
    isAuthorizedAdmin,
    deviceFingerprint,
    isBootstrappedUser,
    deviceVerification.matchedDevice,
    notify,
  ]);

  const requestDeviceApproval = useCallback(async () => {
    if (!firebaseUser || !isAuthorizedAdmin || !db || !deviceFingerprint.visitorId) {
      notify('error', 'Browser fingerprint is unavailable.');
      return;
    }
    const deviceId = buildAdminDeviceId(firebaseUser.uid, deviceFingerprint.visitorId);
    const nowMs = Date.now();
    const record: AdminDevice = {
      id: deviceId,
      uid: firebaseUser.uid,
      email: (firebaseUser.email ?? '').slice(0, 256),
      visitorId: deviceFingerprint.visitorId,
      confidenceScore: deviceFingerprint.confidenceScore,
      deviceLabel: deviceFingerprint.deviceLabel || 'Browser',
      status: 'PENDING',
      createdAt: deviceVerification.matchedDevice?.createdAt ?? nowMs,
      lastSeenAt: nowMs,
    };
    try {
      await setDoc(doc(db, 'admin_devices', deviceId), record);
      notify(
        'success',
        `Verification request logged (${deviceFingerprint.visitorId.slice(0, 8)}). Approve from a trusted admin browser.`
      );
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to request device approval.');
    }
  }, [firebaseUser, isAuthorizedAdmin, deviceFingerprint, deviceVerification.matchedDevice, notify]);

  const commitLiveState = useCallback(
    async (
      eventType: string,
      opts: { tournamentId?: string; affectedUserId?: string } | undefined,
      mutateBatch: (batch: WriteBatch, firestore: Firestore, nextGlobal: GlobalAppState) => void
    ): Promise<boolean> => {
      if (
        mode !== 'LIVE_FIREBASE' ||
        !firebaseUser ||
        !isAuthorizedAdmin ||
        !isDeviceTrusted ||
        !isFirebaseConfigured ||
        !db
      ) {
        notify('error', 'Verified admin device and live Firebase session required.');
        return false;
      }
      const nextGlobal = buildGlobalAppStatePayload(eventType, globalState.version, opts);
      const firestore = db;
      try {
        const batch = writeBatch(firestore);
        mutateBatch(batch, firestore, nextGlobal);
        batch.set(doc(firestore, 'global_app_state', 'latest'), nextGlobal);
        await batch.commit();
        setGlobalState(nextGlobal);
        if (rtdb) {
          rtdbSet(rtdbRef(rtdb, 'global_app_state/latest'), nextGlobal).catch(() => {});
        }
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        notify('error', `Write failed: ${msg}`);
        return false;
      }
    },
    [globalState.version, mode, firebaseUser, isAuthorizedAdmin, isDeviceTrusted, notify]
  );

  const requireCapability = useCallback(
    (
      cap:
        | 'MANAGE_BANNERS'
        | 'MANAGE_TOURNAMENTS'
        | 'SETTLE_PRIZES'
        | 'APPROVE_ESCROW'
        | 'MANAGE_USERS'
        | 'MANAGE_CONFIG'
        | 'REPLY_SUPPORT'
    ) => {
      if (!canPerformAdminAction(currentAdmin.role, cap)) {
        notify('error', `Role ${currentAdmin.role} does not have permission for this action.`);
        return false;
      }
      return true;
    },
    [currentAdmin.role, notify]
  );

  const publishBanner = useCallback<VelorixContextValue['publishBanner']>(
    async (input) => {
      if (!requireCapability('MANAGE_BANNERS')) return;
      if (!input.title.trim()) {
        notify('error', 'Banner title is required.');
        return;
      }
      const newBanner = buildAnnouncementBannerPayload({
        ...input,
        order: 1,
        active: true,
      });

      const ok = await commitLiveState('BANNER_PUBLISHED', undefined, (batch, firestore) => {
        batch.set(doc(firestore, 'banners', newBanner.id), newBanner);
      });
      if (ok) {
        notify('success', `Published banner (${newBanner.id}).`);
      }
    },
    [requireCapability, notify, commitLiveState]
  );

  const toggleBannerActive = useCallback(
    async (bannerId: string) => {
      if (!requireCapability('MANAGE_BANNERS')) return;
      const target = banners.find((b) => b.id === bannerId);
      if (!target) return;
      const updated = { ...target, active: !target.active, updatedAt: Date.now() };
      const ok = await commitLiveState('BANNER_TOGGLED', undefined, (batch, firestore) => {
        batch.set(doc(firestore, 'banners', bannerId), updated);
      });
      if (ok) {
        notify('success', `Banner ${updated.active ? 'activated' : 'hidden'}.`);
      }
    },
    [requireCapability, banners, commitLiveState, notify]
  );

  const publishBroadcastNotification = useCallback<
    VelorixContextValue['publishBroadcastNotification']
  >(
    async (input) => {
      if (!requireCapability('MANAGE_BANNERS')) return;
      if (!input.title.trim() || !input.message.trim()) {
        notify('error', 'Notification title and message are required.');
        return;
      }
      const notif: BroadcastNotification = {
        id: generateUniqueId('ntf'),
        title: input.title.trim().slice(0, 120),
        message: input.message.trim().slice(0, 500),
        type: input.type,
        ...(input.tournamentId ? { tournamentId: input.tournamentId.trim() } : {}),
        isRead: false,
        timestamp: Date.now(),
      };
      const ok = await commitLiveState(
        'NOTIFICATION_BROADCAST',
        input.tournamentId ? { tournamentId: input.tournamentId } : undefined,
        (batch, firestore) => {
          batch.set(doc(firestore, 'notifications', notif.id), notif);
        }
      );
      if (ok) {
        notify('success', `Broadcast notification ${notif.id} sent.`);
      }
    },
    [requireCapability, notify, commitLiveState]
  );

  const updateSystemConfig = useCallback<VelorixContextValue['updateSystemConfig']>(
    async (patch, eventType) => {
      if (!requireCapability('MANAGE_CONFIG')) return;
      const next: SystemConfig = {
        ...systemConfig,
        ...patch,
        latestVersion: systemConfig.latestVersion || 'V1-0.0-Dev',
        updatedAt: Date.now(),
      };
      const ok = await commitLiveState(eventType, undefined, (batch, firestore) => {
        batch.set(doc(firestore, 'system_config', 'global'), next);
      });
      if (ok) {
        notify('success', 'System configuration updated.');
      }
    },
    [requireCapability, systemConfig, commitLiveState, notify]
  );

  const createTournament = useCallback<VelorixContextValue['createTournament']>(
    async (input) => {
      if (!requireCapability('MANAGE_TOURNAMENTS')) return;
      if (!input.title.trim()) {
        notify('error', 'Tournament title is required.');
        return;
      }
      const nowMs = Date.now();
      const t: Tournament = {
        id: generateUniqueId('trn', nowMs),
        title: input.title.trim().slice(0, 120),
        mode: input.mode,
        map: input.map,
        entryFee: Math.max(0, input.entryFee),
        prizePool: Math.max(0, input.prizePool),
        maxSlots: Math.min(100, Math.max(2, Math.floor(input.maxSlots))),
        filledSlots: 0,
        status: 'UPCOMING',
        scheduledAt: nowMs + Math.max(5, input.minutesFromNow) * 60_000,
        roomId: '',
        roomPass: '',
        tieBreakMode: input.tieBreakMode,
        updatedAt: nowMs,
      };
      const ok = await commitLiveState('TOURNAMENT_CREATED', { tournamentId: t.id }, (batch, firestore) => {
        batch.set(doc(firestore, 'tournaments', t.id), t);
      });
      if (ok) {
        notify('success', `Created tournament ${t.title}.`);
      }
    },
    [requireCapability, notify, commitLiveState]
  );

  const updateTournamentStatus = useCallback(
    async (tournamentId: string, status: TournamentStatus) => {
      if (!requireCapability('MANAGE_TOURNAMENTS')) return;
      const target = tournaments.find((t) => t.id === tournamentId);
      if (!target) return;
      const updated = { ...target, status, updatedAt: Date.now() };
      const ok = await commitLiveState('TOURNAMENT_STATUS_UPDATED', { tournamentId }, (batch, firestore) => {
        batch.set(doc(firestore, 'tournaments', tournamentId), updated);
      });
      if (ok) {
        notify('success', `${target.title} moved to ${status}.`);
      }
    },
    [requireCapability, tournaments, commitLiveState, notify]
  );

  const updateRoomCredentials = useCallback(
    async (tournamentId: string, roomId: string, roomPass: string) => {
      if (!requireCapability('MANAGE_TOURNAMENTS')) return;
      const target = tournaments.find((t) => t.id === tournamentId);
      if (!target) return;
      const updated = {
        ...target,
        roomId: roomId.trim().slice(0, 64),
        roomPass: roomPass.trim().slice(0, 64),
        updatedAt: Date.now(),
      };
      const ok = await commitLiveState('ROOM_CREDENTIALS_UPDATED', { tournamentId }, (batch, firestore) => {
        batch.set(doc(firestore, 'tournaments', tournamentId), updated);
      });
      if (ok) {
        notify('success', `Updated room credentials for ${target.title}.`);
      }
    },
    [requireCapability, tournaments, commitLiveState, notify]
  );

  const updateRosterPlayerScore = useCallback(
    async (tournamentId: string, uid: string, rank: number, kills: number) => {
      if (!requireCapability('MANAGE_TOURNAMENTS')) return;
      const current = rosters[tournamentId] ?? [];
      const targetPlayer = current.find((p) => p.uid === uid);
      if (!targetPlayer) return;
      const updatedPlayer: RosterPlayer = {
        ...targetPlayer,
        rank: Math.max(1, Math.floor(rank)),
        kills: Math.max(0, Math.floor(kills)),
      };
      await commitLiveState(
        'ROSTER_SCORE_UPDATED',
        { tournamentId, affectedUserId: uid },
        (batch, firestore) => {
          batch.set(
            doc(firestore, 'admin_match_rosters', tournamentId, 'players', uid),
            updatedPlayer
          );
        }
      );
    },
    [requireCapability, rosters, commitLiveState]
  );

  const settleTournament = useCallback(
    async (tournamentId: string, tieBreakMode: TieBreakMode) => {
      if (!requireCapability('SETTLE_PRIZES')) return;
      const target = tournaments.find((t) => t.id === tournamentId);
      if (!target) return;
      if (target.status === 'COMPLETED') {
        notify('error', 'Tournament has already been settled.');
        return;
      }

      const roster = rosters[tournamentId] ?? [];
      if (roster.length === 0) {
        notify('error', 'Cannot settle tournament with an empty roster.');
        return;
      }

      const { standings, totalPayout } = calculateTiedRankPayouts(
        target.prizePool,
        roster,
        tieBreakMode
      );
      const nowMs = Date.now();
      const historyDoc: TournamentHistory = {
        tournamentId: target.id,
        title: target.title,
        tieBreakMode,
        standings,
        totalPayout,
        settledAt: nowMs,
      };

      const updatedTournament: Tournament = {
        ...target,
        status: 'COMPLETED',
        tieBreakMode,
        updatedAt: nowMs,
      };

      const newTransactions: WalletTransaction[] = standings
        .filter((s) => s.prizeWon > 0)
        .map((s) => ({
          id: generateUniqueId('tx_prz', nowMs),
          userId: s.uid,
          amount: s.prizeWon,
          type: 'PRIZE',
          status: 'COMPLETED',
          detail: `Rank #${s.rank} Prize · ${target.title}`,
          timestamp: nowMs,
        }));

      const ok = await commitLiveState('TOURNAMENT_SETTLED', { tournamentId }, (batch, firestore) => {
        batch.set(doc(firestore, 'tournaments', tournamentId), updatedTournament);
        batch.set(doc(firestore, 'tournament_history', tournamentId), historyDoc);
        for (const tx of newTransactions) {
          batch.set(doc(firestore, 'transactions', tx.id), tx);
        }
      });

      if (ok) {
        notify('success', `Settled ${target.title} (${tieBreakMode}) · ₹${totalPayout} distributed.`);
      }
    },
    [requireCapability, tournaments, rosters, commitLiveState, notify]
  );

  const decideTransaction = useCallback(
    async (txId: string, decision: 'APPROVE' | 'REJECT') => {
      if (!requireCapability('APPROVE_ESCROW')) return;
      const tx = transactions.find((t) => t.id === txId);
      if (!tx) return;
      const player = players.find((p) => p.uid === tx.userId);
      if (!player) {
        notify('error', `Player ${tx.userId} not found.`);
        return;
      }

      const evaluation = evaluateEscrowDecision(tx, player, decision, transactions);
      if (!evaluation.ok || !evaluation.updatedStatus || evaluation.updatedBalance === undefined) {
        notify('error', evaluation.error ?? 'Escrow validation failed.');
        return;
      }

      const nowMs = Date.now();
      const updatedTx: WalletTransaction = {
        ...tx,
        status: evaluation.updatedStatus,
        timestamp: nowMs,
      };
      const updatedPlayer: PlayerProfile = {
        ...player,
        walletBalance: evaluation.updatedBalance,
        updatedAt: nowMs,
      };

      const ok = await commitLiveState(
        `ESCROW_${decision}`,
        { affectedUserId: player.uid },
        (batch, firestore) => {
          batch.set(doc(firestore, 'transactions', txId), updatedTx);
          batch.set(doc(firestore, 'users', player.uid), updatedPlayer);
        }
      );

      if (ok) {
        notify(
          'success',
          `${decision === 'APPROVE' ? 'Approved' : 'Rejected'} ${tx.type} (${tx.id}) for ${player.inGameName}.`
        );
      }
    },
    [requireCapability, transactions, players, commitLiveState, notify]
  );

  const updatePlayerModeration = useCallback(
    async (
      uid: string,
      patch: Partial<Pick<PlayerProfile, 'status' | 'vpnWarning' | 'inGameName' | 'freeFireId'>>
    ) => {
      if (!requireCapability('MANAGE_USERS')) return;
      const target = players.find((p) => p.uid === uid);
      if (!target) return;
      const updated: PlayerProfile = {
        ...target,
        ...patch,
        updatedAt: Date.now(),
      };
      const ok = await commitLiveState('PLAYER_MODERATED', { affectedUserId: uid }, (batch, firestore) => {
        batch.set(doc(firestore, 'users', uid), updated);
      });
      if (ok) {
        notify('success', `Updated profile for ${updated.inGameName}.`);
      }
    },
    [requireCapability, players, commitLiveState, notify]
  );

  const updateTicketStatus = useCallback(
    async (ticketId: string, status: SupportTicket['status']) => {
      if (!requireCapability('REPLY_SUPPORT')) return;
      const target = tickets.find((t) => t.id === ticketId);
      if (!target) return;
      const updated = { ...target, status, updatedAt: Date.now() };
      const ok = await commitLiveState(
        'TICKET_UPDATED',
        { affectedUserId: target.userId },
        (batch, firestore) => {
          batch.set(doc(firestore, 'support_tickets', ticketId), updated);
        }
      );
      if (ok) {
        notify('success', `Ticket ${target.ticketCode} marked ${status}.`);
      }
    },
    [requireCapability, tickets, commitLiveState, notify]
  );

  const sendSupportMessage = useCallback(
    async (ticketId: string, text: string) => {
      if (!requireCapability('REPLY_SUPPORT')) return;
      const clean = text.trim();
      if (!clean) return;
      const ticket = tickets.find((t) => t.id === ticketId);
      if (!ticket) return;
      const nowMs = Date.now();
      const msg: ChatMessage = {
        id: generateUniqueId('msg', nowMs),
        senderId: currentAdmin.uid,
        senderName: currentAdmin.displayName,
        senderRole: 'ADMIN',
        text: clean.slice(0, 1000),
        timestamp: nowMs,
      };
      const updatedTicket: SupportTicket = {
        ...ticket,
        status: ticket.status === 'OPEN' ? 'IN REVIEW' : ticket.status,
        updatedAt: nowMs,
      };

      await commitLiveState(
        'SUPPORT_REPLY',
        { affectedUserId: ticket.userId },
        (batch, firestore) => {
          batch.set(doc(firestore, 'support_tickets', ticketId, 'messages', msg.id), msg);
          batch.set(doc(firestore, 'support_tickets', ticketId), updatedTicket);
        }
      );
    },
    [requireCapability, tickets, currentAdmin, commitLiveState]
  );

  const processDpdpDeletion = useCallback(
    async (uid: string, status: DpdpDeletionRequest['status']) => {
      if (!requireCapability('MANAGE_USERS')) return;
      const target = deletionRequests.find((d) => d.uid === uid);
      if (!target) return;
      const updated = { ...target, status };
      const ok = await commitLiveState('DPDP_DELETION_UPDATED', { affectedUserId: uid }, (batch, firestore) => {
        batch.set(doc(firestore, 'account_deletion_requests', uid), updated);
      });
      if (ok) {
        notify('success', `DPDP deletion request for ${target.username} set to ${status}.`);
      }
    },
    [requireCapability, deletionRequests, commitLiveState, notify]
  );

  const markDpdpExportDelivered = useCallback(
    async (exportId: string) => {
      if (!requireCapability('MANAGE_USERS')) return;
      const target = exportLogs.find((e) => e.id === exportId);
      if (!target) return;
      const updated: DpdpExportLog = { ...target, status: 'DELIVERED' };
      const ok = await commitLiveState(
        'DPDP_EXPORT_DELIVERED',
        { affectedUserId: target.uid },
        (batch, firestore) => {
          batch.set(doc(firestore, 'data_export_logs', exportId), updated);
        }
      );
      if (ok) {
        notify('success', `Data export ${exportId} marked DELIVERED.`);
      }
    },
    [requireCapability, exportLogs, commitLiveState, notify]
  );

  const approveAdminDevice = useCallback(
    async (deviceId: string) => {
      if (!isBootstrappedUser) {
        notify('error', 'Only bootstrapped Super Admins can approve admin devices.');
        return;
      }
      const target = allAdminDevices.find((d) => d.id === deviceId);
      if (!target) return;
      const updated: AdminDevice = {
        ...target,
        status: 'TRUSTED',
        lastSeenAt: Date.now(),
      };
      const ok = await commitLiveState(
        'ADMIN_DEVICE_APPROVED',
        { affectedUserId: target.uid },
        (batch, firestore) => {
          batch.set(doc(firestore, 'admin_devices', deviceId), updated);
        }
      );
      if (ok) {
        notify('success', `Approved device ${target.visitorId.slice(0, 8)} (${target.email}).`);
      }
    },
    [isBootstrappedUser, allAdminDevices, commitLiveState, notify]
  );

  const revokeAdminDevice = useCallback(
    async (deviceId: string) => {
      const target = allAdminDevices.find((d) => d.id === deviceId);
      if (!target) return;
      if (!isBootstrappedUser && target.uid !== firebaseUser?.uid) {
        notify('error', 'Only Super Admins can revoke another admin device.');
        return;
      }
      const updated: AdminDevice = {
        ...target,
        status: 'REVOKED',
        lastSeenAt: Date.now(),
      };
      const ok = await commitLiveState(
        'ADMIN_DEVICE_REVOKED',
        { affectedUserId: target.uid },
        (batch, firestore) => {
          batch.set(doc(firestore, 'admin_devices', deviceId), updated);
        }
      );
      if (ok) {
        notify('success', `Revoked device ${target.visitorId.slice(0, 8)} (${target.email}).`);
      }
    },
    [allAdminDevices, isBootstrappedUser, firebaseUser?.uid, commitLiveState, notify]
  );

  const value: VelorixContextValue = {
    authReady,
    firebaseUser,
    mode,
    isAuthorizedAdmin,
    currentAdmin,
    deviceFingerprint,
    deviceVerification,
    adminDevices: allAdminDevices,
    refreshFingerprint,
    enrollCurrentDevice,
    requestDeviceApproval,
    approveAdminDevice,
    revokeAdminDevice,
    updateAdminPhotoUrl: setAdminPhotoOverride,
    signInWithGoogle,
    logout,
    feedback,
    clearFeedback,

    globalState,
    systemConfig,
    admins,
    banners,
    notifications,
    tournaments,
    rosters,
    history,
    players,
    transactions,
    tickets,
    chatMessages,
    deletionRequests,
    exportLogs,

    setActiveRosterTournamentId,
    setActiveSupportTicketId,

    publishBanner,
    toggleBannerActive,
    publishBroadcastNotification,
    updateSystemConfig,
    createTournament,
    updateTournamentStatus,
    updateRoomCredentials,
    updateRosterPlayerScore,
    settleTournament,
    decideTransaction,
    updatePlayerModeration,
    updateTicketStatus,
    sendSupportMessage,
    processDpdpDeletion,
    markDpdpExportDelivered,
  };

  return <VelorixContext.Provider value={value}>{children}</VelorixContext.Provider>;
};

export function useVelorixStore(): VelorixContextValue {
  const ctx = useContext(VelorixContext);
  if (!ctx) throw new Error('useVelorixStore must be used inside VelorixProvider');
  return ctx;
}
