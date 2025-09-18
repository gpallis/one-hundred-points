// src/stores/todoStore.js
import { writable, derived, get } from 'svelte/store';
import { collection, onSnapshot, doc, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '$lib/firebase.js';  // FIXED: $lib
import { currentUser } from '$lib/auth.js';  // FIXED: $lib
import { dailyBonus, DEV_MODE } from '$lib/dailyBonus.js';  // FIXED: $lib

export const todos = writable([]);

// User score listener (dailyEarned resets, totalScore cumulative)
export const userScores = writable({ dailyEarned: 0, totalScore: 0, lastProcessedDate: null });

export const dailyScore = derived(userScores, ($scores) => $scores.dailyEarned); // Resets to 0 daily
export const totalScore = derived(userScores, ($scores) => $scores.totalScore); // Cumulative
export const potentialCarryover = derived(dailyBonus, ($dailyBonus) => $dailyBonus); // Motivation: " +10 potential"

let unsubscribeUser = null;
currentUser.subscribe(($user) => {
  if (unsubscribeUser) unsubscribeUser();
  if (!$user) {
    userScores.set({ dailyEarned: 0, totalScore: 0, lastProcessedDate: null });
    return;
  }

  const userRef = doc(db, 'users', $user.uid);
  unsubscribeUser = onSnapshot(userRef, (snap) => {
    if (snap.exists()) {
      const data = snap.data();
      const newLastProcessed = data.lastProcessedDate;
      userScores.set({
        dailyEarned: parseInt(data.dailyEarned || '0', 10),
        totalScore: parseInt(data.totalScore || '0', 10),
        lastProcessedDate: newLastProcessed
      });

      // Detect reset (lastProcessed changed) → Reload todos for archive/boost reflection
      if (DEV_MODE && newLastProcessed && get(userScores).lastProcessedDate !== newLastProcessed) {
        console.log('🔄 [todoStore] Reset detected—reloading todos');
        loadTodos($user.uid);
      }
    } else {
      userScores.set({ dailyEarned: 0, totalScore: 0, lastProcessedDate: null });
    }
  });
});

// Todos listener
let unsubscribeTodos = null;
function loadTodos(uid) {
  if (unsubscribeTodos) unsubscribeTodos();
  if (!uid) {
    todos.set([]);
    return;
  }

  const todosRef = collection(db, `users/${uid}/todos`);
  unsubscribeTodos = onSnapshot(todosRef, (snap) => {
    const todoList = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    todos.set(todoList);
    if (DEV_MODE) console.log('📋 Todos updated:', todoList.length);
  }, (error) => {
    console.error('❌ Todo listener error:', error);
  });
}

currentUser.subscribe(($user) => loadTodos($user?.uid));

// Export for dailyBonus if needed (but we query directly now)
export { get as getTodos }; // Optional

export async function addTodo(text, pointValue) {
  const user = get(currentUser);
  if (!user) {
    console.warn('Add todo: No user signed in');
    return;
  }
  const todosRef = collection(db, `users/${user.uid}/todos`);
  await addDoc(todosRef, {
    text,
    point_value: pointValue,
    completed: false,
    createdAt: serverTimestamp()
  });
  console.log(`➕ Added task "${text}" (${pointValue}pts)`);
}