// src/lib/dailyBonus.js
import { writable, get } from 'svelte/store';
import { doc, getDoc, setDoc, serverTimestamp, collection, addDoc, deleteDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase.js';
import { currentUser } from './auth.js'; // currentUser from auth only
import { getDocs } from 'firebase/firestore'; 
      
      
// DEV MODE: true=logs + menu force; false=prod clean (or import.meta.env.DEV)
export const DEV_MODE = true; // Export for Header import

export const dailyBonus = writable(0); // Carryover potential (5 * uncompleted count, for UI motivation)

// Track last calc time (throttle)
let lastCalcTime = 0;
const CALC_THROTTLE_MS = 60000; // 1 min between checks

// Get local YYYY-MM-DD (handles TZ/DST via browser)
export function getLocalDateString(date = new Date()) {
  return date.toLocaleDateString('en-CA'); // YYYY-MM-DD, local timezone
}

// Calculate and apply daily reset + escalating carryover boost (local dates, one per gap)
export async function calculateAndApplyBonus(user, trigger = 'unknown') {
  const now = Date.now();
  if (now - lastCalcTime < CALC_THROTTLE_MS) {
    if (DEV_MODE) console.log(`⏳ Throttled ${trigger} check (too soon)`);
    return;
  }
  lastCalcTime = now;

  try {
    const userRef = doc(db, 'users', user.uid);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) return;
    const userData = userSnap.data();

    const today = getLocalDateString();
    const lastProcessed = userData.lastProcessedDate || null;

    if (DEV_MODE) {
      console.log(`🗓️ [${trigger}] Local Today="${today}" | Last="${lastProcessed || 'none'}"`);
    }

    if (lastProcessed === null || today !== lastProcessed) {
      if (DEV_MODE) console.log(`🌅 [${trigger}] New day—resetting daily score, archiving completes, boosting carryovers...`);
      
      // Step 1: Get current todos (assume loaded via todoStore listener)
      // Note: We query todos here for archive/boost (sync with store)
      const todosCollection = collection(db, `users/${user.uid}/todos`);
      const todosSnap = await getDocs(todosCollection);
      const currentTodos = todosSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      const completed = currentTodos.filter(todo => todo.completed);
      const uncompleted = currentTodos.filter(todo => !todo.completed);
      const archivedCount = completed.length;
      // REMOVED: No need to sum yesterdayDailyEarned—points already added to total on completion!

      if (DEV_MODE) {
        console.log(`📝 [${trigger}] Completed to archive (${archivedCount}):`, completed.map(t => ({ id: t.id, text: t.text.slice(0, 20) + '...' })));
        console.log(`📝 [${trigger}] Uncompleted carryovers (${uncompleted.length}):`, uncompleted.map(t => ({ id: t.id, text: t.text.slice(0, 20) + '...', currentValue: t.point_value })));
      }

      // Step 2: Archive completed (move to /completed, delete from /todos, sum yesterday's earned)
      const completedCollection = collection(db, `users/${user.uid}/completed`);
      for (const todo of completed) {
        await addDoc(completedCollection, {
          ...todo,
          archivedDate: today,
          earnedPoints: todo.point_value, // What was earned when completed
          timestamp: new Date().toISOString()
        });
        await deleteDoc(doc(db, `users/${user.uid}/todos`, todo.id));
        // REMOVED: No need to sum yesterdayDailyEarned—points already added to total on completion!
      }

      // Step 3: Boost uncompleted (escalate +5 each, compound over days)
      let carryoverBoostTotal = 0;
      for (const todo of uncompleted) {
        const currentValue = parseInt(todo.point_value || '0', 10);
        const newValue = currentValue + 5;
        const boostThisDay = 5;
        await updateDoc(doc(db, `users/${user.uid}/todos`, todo.id), {
          point_value: newValue,
          carryoverBonus: (todo.carryoverBonus || 0) + boostThisDay, // Cumulative boost tracking
          updatedAt: serverTimestamp()
        });
        carryoverBoostTotal += boostThisDay;
        // NEW: Log for visual confirmation (UI will pop via TodoItem animation)
        if (DEV_MODE) console.log(`🎉 [${trigger}] Boosted task "${todo.text.slice(0, 20)}..." from ${currentValue} → ${newValue} (+5 carryover)`);
      }

      // Step 4: Update user doc (NO double-add to total; just reset daily)
      const totalScore = parseInt(userData.totalScore || '0', 10);  // Keep existing total (already includes dailies)
      const newHistoryEntry = {
        date: today,
        archivedCount,
        yesterdayDailyEarned: 0,  // Or compute from history if needed for logging
        carryoverCount: uncompleted.length,
        carryoverBoostThisDay: carryoverBoostTotal,
        totalScore,
        dailyScoreResetTo: 0,
        trigger,
        timestamp: new Date().toISOString()
      };

      await setDoc(userRef, {
        totalScore,
        dailyEarned: 0, // Reset daily to 0
        pointHistory: [...(userData.pointHistory || []), newHistoryEntry],
        lastProcessedDate: today,
        lastSignInTime: serverTimestamp()
      }, { merge: true });

      // Update store for UI (potential boost motivation)
      dailyBonus.set(carryoverBoostTotal); // e.g., 10 for 2 carryovers

      if (DEV_MODE) {
        console.table({
          trigger,
          today,
          lastProcessed,
          archivedCount,
          yesterdayDailyEarned: 0,
          carryoverCount: uncompleted.length,
          carryoverBoostThisDay: carryoverBoostTotal,
          totalScore,
          dailyScoreResetTo: 0
        });
        console.log(`🎁 [${trigger}] Day reset: Archived ${archivedCount} tasks (yesterday earned +0 to total). ${uncompleted.length} carryovers escalated +5 each (total boost ${carryoverBoostTotal}, potential reward ↑). Daily score reset to 0—fresh start! (Watch point values pop in UI)`);
      }

      // Trigger todoStore re-load (todos changed via deletes/updates)
      // Assume todoStore has a refresh function; or window.dispatchEvent(new CustomEvent('todos-changed'))

    } else {
      dailyBonus.set(0); // No boost on same day
      if (DEV_MODE) console.log(`📅 [${trigger}] Same day—no reset/boost.`);
    }
  } catch (error) {
    console.error(`❌ [${trigger}] Daily reset error:`, error);
    dailyBonus.set(0);
  }
}

// Force daily reset/boost (dev/admin: local yesterday + re-calc)
export async function forceDailyBonus() {
  const user = get(currentUser);
  if (!user || user.email !== 'mostlyconnect@gmail.com') {
    console.warn('💥 Force daily only for admin user (mostlyconnect@gmail.com)');
    return;
  }
  console.log('💥 Admin: Forcing new day reset (local sim via menu)...');
  
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = getLocalDateString(yesterday);
  
  const userRef = doc(db, 'users', user.uid);
  await setDoc(userRef, { lastProcessedDate: yesterdayStr }, { merge: true });
  
  // Bypass throttle for dev force
  lastCalcTime = 0;
  await calculateAndApplyBonus(user, 'force-admin-menu');
  
  console.log('💥 Admin: Forced reset—check logs/table for results (score=0, carryovers boosted, completes archived). Point values should pop visually!');
}

// Init listeners (focus for midnight, dev menu ready)
export function initDailyBonusListeners() {
  if (typeof window === 'undefined') return;
  
  window.addEventListener('focus', () => {
    if (get(currentUser)) {
      calculateAndApplyBonus(get(currentUser), 'focus');
    }
  });
  
  if (DEV_MODE) {
    console.log('💥 Dev: Focus checks enabled. Use menu for force daily reset/boost.');
  }
}