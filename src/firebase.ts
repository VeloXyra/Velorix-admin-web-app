import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAnalytics, isSupported as isAnalyticsSupported, type Analytics } from 'firebase/analytics';
import { getAuth, type Auth } from 'firebase/auth';
import { getDatabase, type Database } from 'firebase/database';
import { doc, getDocFromServer, getFirestore, type Firestore } from 'firebase/firestore';

const resolvedApiKey = (
  import.meta.env?.VITE_FIREBASE_API_KEY ||
  (typeof __FIREBASE_WEB_API_KEY__ !== 'undefined' ? __FIREBASE_WEB_API_KEY__ : '')
).trim();

const firebaseConfig = {
  apiKey: resolvedApiKey,
  authDomain: 'velorix-tournaments.firebaseapp.com',
  databaseURL: 'https://velorix-tournaments-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'velorix-tournaments',
  storageBucket: 'velorix-tournaments.firebasestorage.app',
  messagingSenderId: '27931798964',
  appId: '1:27931798964:web:67cc721411d1dc3abe56e1',
  measurementId: 'G-6HQWX098VG',
};

export const FIREBASE_PROJECT_ID = firebaseConfig.projectId;
export const isFirebaseConfigured = Boolean(resolvedApiKey);

export const app: FirebaseApp | null = isFirebaseConfigured
  ? getApps().length > 0
    ? getApp()
    : initializeApp(firebaseConfig)
  : null;

export const db: Firestore | null = app ? getFirestore(app) : null;
export const auth: Auth | null = app ? getAuth(app) : null;
export const rtdb: Database | null = app ? getDatabase(app) : null;

export let analytics: Analytics | null = null;
if (app && typeof window !== 'undefined') {
  isAnalyticsSupported()
    .then((supported) => {
      if (supported && app) {
        analytics = getAnalytics(app);
      }
    })
    .catch(() => {
      // Analytics is optional in restricted or headless browser contexts
    });
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const user = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user?.uid,
      email: user?.email,
      emailVerified: user?.emailVerified,
      isAnonymous: user?.isAnonymous,
      tenantId: user?.tenantId,
      providerInfo:
        user?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  if (!db) return false;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    return true;
  }
}
