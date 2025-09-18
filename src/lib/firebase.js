// src/lib/firebase.js

import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCb5wdmeRDjzd6KKGIiuf448mCE9l-kBqs",
  authDomain: "points-7dfc0.firebaseapp.com",
  projectId: "points-7dfc0",
  storageBucket: "points-7dfc0.firebasestorage.app",
  messagingSenderId: "538243858181",
  appId: "1:538243858181:web:a012ed66111337eb50016c",
  measurementId: "G-KVTLM15RQ1"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

// Google provider instance
export const googleProvider = new GoogleAuthProvider();

// Optional: Request specific scopes if needed (default is fine)
googleProvider.addScope('email');
googleProvider.addScope('profile');
