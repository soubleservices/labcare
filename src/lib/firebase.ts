import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyAE-o5dYL8WKDDB30aEvh5sX1ocJoWrpkU',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'lab-care-souel.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'lab-care-souel',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'lab-care-souel.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '685511594560',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:685511594560:web:4f2ca6115dec98318545a5',
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export default app;
