import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { 
  getFirestore, 
  addDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  DocumentReference, 
  CollectionReference, 
  WithFieldValue, 
  UpdateData, 
  DocumentData 
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth();

// --- Firestore Helpers ---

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
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  };
  console.error(`Firestore Error [${operationType}] at ${path}:`, JSON.stringify(errInfo, null, 2));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Recursively removes undefined values from an object or array.
 * This is necessary because Firestore does not support undefined values.
 * It also avoids recursing into Firestore special objects like Timestamp.
 */
export const cleanUndefined = (obj: any): any => {
  if (obj === null || typeof obj !== 'object') return obj;
  
  // Check if it's a plain object or an array
  const isPlainObject = Object.prototype.toString.call(obj) === '[object Object]';
  const isArray = Array.isArray(obj);
  
  if (!isPlainObject && !isArray) return obj;

  if (isArray) return obj.map(cleanUndefined);
  
  const newObj: any = {};
  Object.keys(obj).forEach(key => {
    const value = obj[key];
    if (value !== undefined) {
      newObj[key] = cleanUndefined(value);
    }
  });
  return newObj;
};

export const safeUpdateDoc = async <T extends DocumentData>(
  reference: DocumentReference<T>,
  data: UpdateData<T>
) => {
  try {
    return await updateDoc(reference, cleanUndefined(data));
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, reference.path);
  }
};

export const safeSetDoc = async <T extends DocumentData>(
  reference: DocumentReference<T>,
  data: WithFieldValue<T>
) => {
  try {
    return await setDoc(reference, cleanUndefined(data));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, reference.path);
  }
};

export const safeAddDoc = async <T extends DocumentData>(
  collectionRef: CollectionReference<T>,
  data: WithFieldValue<T>
) => {
  try {
    return await addDoc(collectionRef, cleanUndefined(data));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, collectionRef.path);
  }
};

export const safeDeleteDoc = async (reference: DocumentReference<any>) => {
  try {
    return await deleteDoc(reference);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, reference.path);
  }
};
