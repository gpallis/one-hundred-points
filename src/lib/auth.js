// src/lib/auth.js
import { auth, googleProvider } from './firebase.js';
import { 
  signInWithPopup, 
  signOut as signOutFirebase,  // FIXED: Rename imported Firebase signOut to avoid conflict
  onAuthStateChanged 
} from 'firebase/auth';
import { writable } from 'svelte/store';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from './firebase.js';
import { calculateAndApplyBonus, getLocalDateString } from './dailyBonus.js';

// Reactive stores
export const currentUser = writable(null);
export const loading = writable(true);

onAuthStateChanged(auth, async (user) => {
  console.log('Auth state changed:', user ? `${user.displayName} (${user.email})` : 'No user');
  currentUser.set(user);
  loading.set(false);

  if (user) {
    await calculateAndApplyBonus(user, 'auth-change');
  }
});

// signInWithGoogle (init with local date)
export const signInWithGoogle = async () => {
  console.log('🔑 signInWithGoogle called');

  try {
    const result = await signInWithPopup(auth, googleProvider);
    console.log('✅ signInWithPopup succeeded', result.user?.email);

    if (result.user) {
      const userRef = doc(db, 'users', result.user.uid);
      const existing = await getDoc(userRef);
      await setDoc(userRef, {
        displayName: result.user.displayName,
        email: result.user.email,
        themeId: 'gondola',
        pointHistory: existing.data()?.pointHistory || [],
        lastProcessedDate: getLocalDateString(), // Local today
        totalScore: 0,
        creationTime: result.user.metadata.creationTime,
        lastSignInTime: result.user.metadata.lastSignInTime
      }, { merge: true });
    }
    
    return { user: result.user, error: null };
  } catch (error) {
    console.error('❌ signInWithPopup failed:', error.code, error.message);
    return { user: null, error: error.message };
  }
};

// FIXED: Export wrapper (calls renamed import—no conflict)
export const signOut = async () => {
  try {
    await signOutFirebase(auth);  // FIXED: Use renamed import
    console.log('👋 Signed out');
  } catch (error) {
    console.error('Sign out error:', error);
  }
};