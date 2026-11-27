import { initializeApp } from 'firebase/app';
import { getFirestore, doc, onSnapshot, setDoc, getDoc, getDocFromServer } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import firebaseConfig from '../firebase-applet-config.json';

// Initialize Firebase
const app = initializeApp(firebaseConfig);
// CRITICAL: We must specify the firestoreDatabaseId when calling getFirestore
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

// Error Handling for Firebase Operations
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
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
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  // Do not throw here to prevent crashing the React rendering cycle of the applet.
}

// Validate Connection to Firestore on startup
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration. Client is offline.");
    }
  }
}
testConnection();

// Export helper to listen to the live queue
export function subscribeToQueue(callback: (data: { patients: any[], activePatientHN?: string, activeClinicId?: string, exists: boolean }) => void) {
  const path = "queues/hospital_queue";
  const docRef = doc(db, "queues", "hospital_queue");
  return onSnapshot(docRef, (docSnap) => {
    if (docSnap.exists()) {
      const data = docSnap.data();
      if (data && Array.isArray(data.patients)) {
        callback({
          patients: data.patients,
          activePatientHN: data.activePatientHN,
          activeClinicId: data.activeClinicId,
          exists: true
        });
        return;
      }
    }
    // If not exists or invalid, callback with empty and exists = false
    callback({
      patients: [],
      exists: false
    });
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, path);
  });
}

// Export helper to update the live queue
export async function updateQueue(patients: any[], activePatientHN?: string, activeClinicId?: string) {
  const path = "queues/hospital_queue";
  const docRef = doc(db, "queues", "hospital_queue");
  try {
    await setDoc(docRef, { 
      patients, 
      activePatientHN: activePatientHN || '51019319',
      activeClinicId: activeClinicId || 'eye',
      updatedAt: new Date().toISOString() 
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// Export helper to get initial queue state on load
export async function getQueueOnce(): Promise<any[] | null> {
  const path = "queues/hospital_queue";
  const docRef = doc(db, "queues", "hospital_queue");
  try {
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      if (data && Array.isArray(data.patients)) {
        return data.patients;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
  return null;
}

