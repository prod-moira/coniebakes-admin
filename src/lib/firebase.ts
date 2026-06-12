import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getAuth } from 'firebase/auth';

import type { FirebaseApp } from 'firebase/app';
import type { Firestore } from 'firebase/firestore';
import type { FirebaseStorage } from 'firebase/storage';
import type { Auth } from 'firebase/auth';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const isMockFirebase =
  !process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
  process.env.NEXT_PUBLIC_FIREBASE_API_KEY.trim() === '';

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;
let auth: Auth | null = null;

console.log('Firebase Debug:', {
  isMockFirebase,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  apiKeyExists: !!process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
});

if (!isMockFirebase) {
  try {
    app = getApps().length
      ? getApp()
      : initializeApp(firebaseConfig);

    db = getFirestore(app);
    storage = getStorage(app);
    auth = getAuth(app);

    console.log('✅ Firebase initialized');
  } catch (error) {
    console.error(error);
  }
}

export { db, storage, auth };