import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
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
  writeBatch,
  type Firestore,
  type WriteBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  isFirebaseConfigured,
  OperationType,
  rtdb,
  testConnection,
} from '../firebase';
import {
  INITIAL_ADMINS,
  INITIAL_BANNERS,
  INITIAL_CHAT_MESSAGES,
  INITIAL_DELETION_REQUESTS,
  INITIAL_EXPORT_LOGS,
  INITIAL_GLOBAL_STATE,
  INITIAL_HISTORY,
  INITIAL_NOTIFICATIONS,
  INITIAL_PLAYERS,
  INITIAL_ROSTERS,
  INITIAL_SYSTEM_CONFIG,
  INITIAL_TICKETS,
  INITIAL_TOURNAMENTS,
  INITIAL_TRANSACTIONS,
} from '../data/seedData';
import type {
  AdminMember,
  AdminRole,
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
  buildAnnouncementBannerPayload,
  buildGlobalAppStatePayload,
  calculateTiedRankPayouts,
  canPerformAdminAction,
  evaluateEscrowDecision,
  generateUniqueId,
} from '../utils/velorixLogic';

interface ActionFeedback {
  type: 'success' | 'error';
  text: string;
}

interface VelorixContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  mode: 'GATE' | 'SANDBOX' | 'LIVE_FIREBASE';
  isAuthorizedAdmin: boolean;
  currentAdmin: AdminMember;
  setActiveAdminRole: (role: AdminRole) => void;
  updateAdminPhotoUrl: (url: string) => void;
  enterSandboxMode: () => void;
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
  const [mode, setMode] = useState<'GATE' | 'SANDBOX' | 'LIVE_FIREBASE'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'SANDBOX';
    }
    return 'GATE';
  });

  const [feedback, setFeedback] = useState<ActionFeedback | null>(null);
  const [globalState, setGlobalState] = useState<GlobalAppState>(INITIAL_GLOBAL_STATE);
  const [systemConfig, setSystemConfig] = useState<SystemConfig>(INITIAL_SYSTEM_CONFIG);
  const [admins, setAdmins] = useState<AdminMember[]>(INITIAL_ADMINS);
  const [banners, setBanners] = useState<AnnouncementBanner[]>(INITIAL_BANNERS);
  const [notifications, setNotifications] = useState<BroadcastNotification[]>(INITIAL_NOTIFICATIONS);
  const [tournaments, setTournaments] = useState<Tournament[]>(INITIAL_TOURNAMENTS);
  const [rosters, setRosters] = useState<Record<string, RosterPlayer[]>>(INITIAL_ROSTERS);
  const [history, setHistory] = useState<TournamentHistory[]>(INITIAL_HISTORY);
  const [players, setPlayers] = useState<PlayerProfile[]>(INITIAL_PLAYERS);
  const [transactions, setTransactions] = useState<WalletTransaction[]>(INITIAL_TRANSACTIONS);
  const [tickets, setTickets] = useState<SupportTicket[]>(INITIAL_TICKETS);
  const [chatMessages, setChatMessages] = useState<Record<string, ChatMessage[]>>(INITIAL_CHAT_MESSAGES);
  const [deletionRequests, setDeletionRequests] = useState<DpdpDeletionRequest[]>(INITIAL_DELETION_REQUESTS);
  const [exportLogs, setExportLogs] = useState<DpdpExportLog[]>(INITIAL_EXPORT_LOGS);

  const [sandboxRole, setSandboxRole] = useState<AdminRole>('SUPER_ADMIN');
  const [adminPhotoOverride, setAdminPhotoOverride] = useState<string>('');

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
  }, []);

  const clearFeedback = useCallback(() => setFeedback(null), []);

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
      }
    });
    return unsub;
  }, []);

  const BOOTSTRAP_ADMIN_EMAILS = ['anantisback47@gmail.com', 'service.veloxyra@gmail.com'];

  const isAuthorizedAdmin = useMemo(() => {
    if (mode === 'SANDBOX') return true;
    if (!firebaseUser || !firebaseUser.emailVerified) return false;
    if (firebaseUser.email && BOOTSTRAP_ADMIN_EMAILS.includes(firebaseUser.email)) return true;
    return (
      systemConfig.allowedAdminUids.includes(firebaseUser.uid) ||
      admins.some((a) => a.uid === firebaseUser.uid)
    );
  }, [mode, firebaseUser, systemConfig.allowedAdminUids, admins]);

  const currentAdmin: AdminMember = useMemo(() => {
    if (mode === 'LIVE_FIREBASE' && firebaseUser) {
      const matched = admins.find((a) => a.uid === firebaseUser.uid || a.email === firebaseUser.email);
      const isBootstrap =
        !!firebaseUser.email && BOOTSTRAP_ADMIN_EMAILS.includes(firebaseUser.email);
      return {
        uid: firebaseUser.uid,
        email: firebaseUser.email ?? 'admin@velorix.gg',
        role: matched?.role ?? (isBootstrap ? 'SUPER_ADMIN' : 'TOURNAMENT_ADMIN'),
        displayName: firebaseUser.displayName ?? matched?.displayName ?? 'VeloRix Admin',
        photoUrl: adminPhotoOverride || firebaseUser.photoURL || matched?.photoUrl || '',
        createdAt: matched?.createdAt ?? Date.now(),
      };
    }
    return {
      ...INITIAL_ADMINS[0],
      role: sandboxRole,
      photoUrl: adminPhotoOverride,
    };
  }, [mode, firebaseUser, admins, sandboxRole, adminPhotoOverride]);

  // Live Firestore subscriptions when signed in with verified Firebase Admin account
  useEffect(() => {
    if (
      !authReady ||
      mode !== 'LIVE_FIREBASE' ||
      !firebaseUser ||
      !isAuthorizedAdmin ||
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
          if (snap.exists()) setGlobalState(snap.data() as GlobalAppState);
        },
        (err) => handleFirestoreError(err, OperationType.GET, 'global_app_state/latest')
      )
    );

    unsubs.push(
      onSnapshot(
        doc(firestore, 'system_config', 'global'),
        (snap) => {
          if (snap.exists()) setSystemConfig(snap.data() as SystemConfig);
        },
        (err) => handleFirestoreError(err, OperationType.GET, 'system_config/global')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(firestore, 'banners'), orderBy('order', 'asc'), limit(25)),
        (snap) => {
          if (!snap.empty) {
            setBanners(snap.docs.map((d) => d.data() as AnnouncementBanner));
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'banners')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(firestore, 'tournaments'), orderBy('scheduledAt', 'desc'), limit(50)),
        (snap) => {
          if (!snap.empty) {
            setTournaments(snap.docs.map((d) => d.data() as Tournament));
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'tournaments')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(firestore, 'transactions'), orderBy('timestamp', 'desc'), limit(100)),
        (snap) => {
          if (!snap.empty) {
            setTransactions(snap.docs.map((d) => d.data() as WalletTransaction));
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'transactions')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(firestore, 'users'), limit(100)),
        (snap) => {
          if (!snap.empty) {
            setPlayers(snap.docs.map((d) => d.data() as PlayerProfile));
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'users')
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(firestore, 'support_tickets'), orderBy('updatedAt', 'desc'), limit(50)),
        (snap) => {
          if (!snap.empty) {
            setTickets(snap.docs.map((d) => d.data() as SupportTicket));
          }
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'support_tickets')
      )
    );

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, mode, firebaseUser, isAuthorizedAdmin]);

  const signInWithGoogle = useCallback(async () => {
    if (!isFirebaseConfigured || !auth) {
      notify(
        'error',
        'Firebase API key env var (VITE_FIREBASE_API_KEY) is not set in this preview; configure it in Secrets or launch Admin Sandbox.'
      );
      return;
    }
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, provider);
      setMode('LIVE_FIREBASE');
      notify('success', 'Signed in with Google for live Firestore sync.');
    } catch (error) {
      notify('error', error instanceof Error ? error.message : 'Google Sign-In failed.');
    }
  }, [notify]);

  const enterSandboxMode = useCallback(() => {
    setMode('SANDBOX');
    notify('success', 'Admin Preview Sandbox active with deterministic VeloRix seed data.');
  }, [notify]);

  const logout = useCallback(async () => {
    if (firebaseUser && auth) {
      await signOut(auth);
    }
    setMode('GATE');
  }, [firebaseUser]);

  const commitLiveState = useCallback(
    async (
      eventType: string,
      opts: { tournamentId?: string; affectedUserId?: string } | undefined,
      mutateBatch: (batch: WriteBatch, firestore: Firestore, nextGlobal: GlobalAppState) => void
    ) => {
      const nextGlobal = buildGlobalAppStatePayload(eventType, globalState.version, opts);
      setGlobalState(nextGlobal);

      if (mode === 'LIVE_FIREBASE' && firebaseUser && isAuthorizedAdmin && isFirebaseConfigured && db) {
        const firestore = db;
        try {
          const batch = writeBatch(firestore);
          mutateBatch(batch, firestore, nextGlobal);
          batch.set(doc(firestore, 'global_app_state', 'latest'), nextGlobal);
          await batch.commit();
          if (rtdb) {
            rtdbSet(rtdbRef(rtdb, 'global_app_state/latest'), nextGlobal).catch(() => {});
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'global_app_state/latest');
        }
      }
    },
    [globalState.version, mode, firebaseUser, isAuthorizedAdmin]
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

      setBanners((prev) => [newBanner, ...prev.map((b, i) => ({ ...b, order: i + 2 }))]);
      await commitLiveState('BANNER_PUBLISHED', undefined, (batch, firestore) => {
        batch.set(doc(firestore, 'banners', newBanner.id), newBanner);
      });
      notify('success', `Published live banner (${newBanner.id}) and synced SSOT.`);
    },
    [requireCapability, notify, commitLiveState]
  );

  const toggleBannerActive = useCallback(
    async (bannerId: string) => {
      if (!requireCapability('MANAGE_BANNERS')) return;
      const target = banners.find((b) => b.id === bannerId);
      if (!target) return;
      const updated = { ...target, active: !target.active, updatedAt: Date.now() };
      setBanners((prev) => prev.map((b) => (b.id === bannerId ? updated : b)));
      await commitLiveState('BANNER_TOGGLED', undefined, (batch, firestore) => {
        batch.set(doc(firestore, 'banners', bannerId), updated);
      });
      notify('success', `Banner ${updated.active ? 'activated' : 'hidden'} across clients.`);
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
      setNotifications((prev) => [notif, ...prev]);
      await commitLiveState(
        'NOTIFICATION_BROADCAST',
        input.tournamentId ? { tournamentId: input.tournamentId } : undefined,
        (batch, firestore) => {
          batch.set(doc(firestore, 'notifications', notif.id), notif);
        }
      );
      notify('success', `Broadcast notification ${notif.id} pushed.`);
    },
    [requireCapability, notify, commitLiveState]
  );

  const updateSystemConfig = useCallback<VelorixContextValue['updateSystemConfig']>(
    async (patch, eventType) => {
      if (!requireCapability('MANAGE_CONFIG')) return;
      const next: SystemConfig = {
        ...systemConfig,
        ...patch,
        updatedAt: Date.now(),
      };
      setSystemConfig(next);
      await commitLiveState(eventType, undefined, (batch, firestore) => {
        batch.set(doc(firestore, 'system_config', 'global'), next);
      });
      notify('success', 'System configuration saved and broadcast via SSOT.');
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
      setTournaments((prev) => [t, ...prev]);
      setRosters((prev) => ({ ...prev, [t.id]: [] }));
      await commitLiveState('TOURNAMENT_CREATED', { tournamentId: t.id }, (batch, firestore) => {
        batch.set(doc(firestore, 'tournaments', t.id), t);
      });
      notify('success', `Created tournament ${t.title}.`);
    },
    [requireCapability, notify, commitLiveState]
  );

  const updateTournamentStatus = useCallback(
    async (tournamentId: string, status: TournamentStatus) => {
      if (!requireCapability('MANAGE_TOURNAMENTS')) return;
      const target = tournaments.find((t) => t.id === tournamentId);
      if (!target) return;
      const updated = { ...target, status, updatedAt: Date.now() };
      setTournaments((prev) => prev.map((t) => (t.id === tournamentId ? updated : t)));
      await commitLiveState('TOURNAMENT_STATUS_UPDATED', { tournamentId }, (batch, firestore) => {
        batch.set(doc(firestore, 'tournaments', tournamentId), updated);
      });
      notify('success', `${target.title} moved to ${status}.`);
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
      setTournaments((prev) => prev.map((t) => (t.id === tournamentId ? updated : t)));
      await commitLiveState('ROOM_CREDENTIALS_UPDATED', { tournamentId }, (batch, firestore) => {
        batch.set(doc(firestore, 'tournaments', tournamentId), updated);
      });
      notify('success', `Updated room credentials for ${target.title}.`);
    },
    [requireCapability, tournaments, commitLiveState, notify]
  );

  const updateRosterPlayerScore = useCallback(
    async (tournamentId: string, uid: string, rank: number, kills: number) => {
      if (!requireCapability('MANAGE_TOURNAMENTS')) return;
      const current = rosters[tournamentId] ?? [];
      const updatedList = current.map((p) =>
        p.uid === uid
          ? {
              ...p,
              rank: Math.max(1, Math.floor(rank)),
              kills: Math.max(0, Math.floor(kills)),
            }
          : p
      );
      setRosters((prev) => ({ ...prev, [tournamentId]: updatedList }));
      const targetPlayer = updatedList.find((p) => p.uid === uid);
      if (targetPlayer) {
        await commitLiveState(
          'ROSTER_SCORE_UPDATED',
          { tournamentId, affectedUserId: uid },
          (batch, firestore) => {
            batch.set(
              doc(firestore, 'admin_match_rosters', tournamentId, 'players', uid),
              targetPlayer
            );
          }
        );
      }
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

      setTournaments((prev) => prev.map((t) => (t.id === tournamentId ? updatedTournament : t)));
      setRosters((prev) => ({
        ...prev,
        [tournamentId]: roster.map((p) => {
          const matched = standings.find((s) => s.uid === p.uid);
          return matched ? { ...p, rank: matched.rank, prizeWon: matched.prizeWon } : p;
        }),
      }));
      setHistory((prev) => [historyDoc, ...prev.filter((h) => h.tournamentId !== tournamentId)]);
      setPlayers((prev) =>
        prev.map((pl) => {
          const won = standings.find((s) => s.uid === pl.uid);
          if (!won) return pl;
          return {
            ...pl,
            walletBalance: Math.round((pl.walletBalance + won.prizeWon) * 100) / 100,
            matchesPlayed: pl.matchesPlayed + 1,
            wins: pl.wins + (won.rank === 1 ? 1 : 0),
            kills: pl.kills + won.kills,
            updatedAt: nowMs,
          };
        })
      );
      setTransactions((prev) => [...newTransactions, ...prev]);

      await commitLiveState('TOURNAMENT_SETTLED', { tournamentId }, (batch, firestore) => {
        batch.set(doc(firestore, 'tournaments', tournamentId), updatedTournament);
        batch.set(doc(firestore, 'tournament_history', tournamentId), historyDoc);
        for (const tx of newTransactions) {
          batch.set(doc(firestore, 'transactions', tx.id), tx);
        }
      });

      notify('success', `Settled ${target.title} (${tieBreakMode}) · ₹${totalPayout} distributed.`);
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

      setTransactions((prev) => prev.map((t) => (t.id === txId ? updatedTx : t)));
      setPlayers((prev) => prev.map((p) => (p.uid === player.uid ? updatedPlayer : p)));

      await commitLiveState(
        `ESCROW_${decision}`,
        { affectedUserId: player.uid },
        (batch, firestore) => {
          batch.set(doc(firestore, 'transactions', txId), updatedTx);
          batch.set(doc(firestore, 'users', player.uid), updatedPlayer);
        }
      );

      notify(
        'success',
        `${decision === 'APPROVE' ? 'Approved' : 'Rejected'} ${tx.type} (${tx.id}) for ${player.inGameName}.`
      );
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
      setPlayers((prev) => prev.map((p) => (p.uid === uid ? updated : p)));
      await commitLiveState('PLAYER_MODERATED', { affectedUserId: uid }, (batch, firestore) => {
        batch.set(doc(firestore, 'users', uid), updated);
      });
      notify('success', `Updated profile for ${updated.inGameName}.`);
    },
    [requireCapability, players, commitLiveState, notify]
  );

  const updateTicketStatus = useCallback(
    async (ticketId: string, status: SupportTicket['status']) => {
      if (!requireCapability('REPLY_SUPPORT')) return;
      const target = tickets.find((t) => t.id === ticketId);
      if (!target) return;
      const updated = { ...target, status, updatedAt: Date.now() };
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? updated : t)));
      await commitLiveState(
        'TICKET_UPDATED',
        { affectedUserId: target.userId },
        (batch, firestore) => {
          batch.set(doc(firestore, 'support_tickets', ticketId), updated);
        }
      );
      notify('success', `Ticket ${target.ticketCode} marked ${status}.`);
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

      setChatMessages((prev) => ({
        ...prev,
        [ticketId]: [...(prev[ticketId] ?? []), msg],
      }));
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? updatedTicket : t)));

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
      setDeletionRequests((prev) => prev.map((d) => (d.uid === uid ? updated : d)));
      if (status === 'COMPLETED') {
        setPlayers((prev) =>
          prev.map((p) => (p.uid === uid ? { ...p, status: 'BANNED' as PlayerStatus } : p))
        );
      }
      await commitLiveState('DPDP_DELETION_UPDATED', { affectedUserId: uid }, (batch, firestore) => {
        batch.set(doc(firestore, 'account_deletion_requests', uid), updated);
      });
      notify('success', `DPDP deletion request for ${target.username} set to ${status}.`);
    },
    [requireCapability, deletionRequests, commitLiveState, notify]
  );

  const markDpdpExportDelivered = useCallback(
    async (exportId: string) => {
      if (!requireCapability('MANAGE_USERS')) return;
      const target = exportLogs.find((e) => e.id === exportId);
      if (!target) return;
      const updated: DpdpExportLog = { ...target, status: 'DELIVERED' };
      setExportLogs((prev) => prev.map((e) => (e.id === exportId ? updated : e)));
      await commitLiveState(
        'DPDP_EXPORT_DELIVERED',
        { affectedUserId: target.uid },
        (batch, firestore) => {
          batch.set(doc(firestore, 'data_export_logs', exportId), updated);
        }
      );
      notify('success', `Data export ${exportId} marked DELIVERED.`);
    },
    [requireCapability, exportLogs, commitLiveState, notify]
  );

  const value: VelorixContextValue = {
    authReady,
    firebaseUser,
    mode,
    isAuthorizedAdmin,
    currentAdmin,
    setActiveAdminRole: setSandboxRole,
    updateAdminPhotoUrl: setAdminPhotoOverride,
    enterSandboxMode,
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
