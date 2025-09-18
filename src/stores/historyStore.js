// src/stores/historyStore.js
import { writable } from 'svelte/store';
import { db } from '$lib/firebase.js';  // FIXED: $lib
import { currentUser } from '$lib/auth.js';  // FIXED: $lib
import { onSnapshot, doc } from 'firebase/firestore';

export const historyStore = writable({ pointHistory: [], userId: null });

// Listener: Loads pointHistory from user doc on auth change
let unsubscribe;
currentUser.subscribe($user => {
  if (unsubscribe) unsubscribe();
  if (!$user) {
    historyStore.set({ pointHistory: [], userId: null });
    return;
  }
  const userRef = doc(db, 'users', $user.uid);
  unsubscribe = onSnapshot(userRef, snap => {
    if (snap.exists()) {
      historyStore.set({
        pointHistory: snap.data().pointHistory || [],
        userId: $user.uid
      });
    }
  });
});

// Stub streak (Phase 3: Derive from consecutive days in pointHistory)
export const streak = writable(0); // e.g., update: streak.set(calculateStreak(historyStore.pointHistory));