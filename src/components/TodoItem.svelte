<script>
    import { doc, updateDoc, deleteDoc } from 'firebase/firestore';
    import { serverTimestamp } from 'firebase/firestore';
    import { db } from '$lib/firebase.js';  // FIXED: $lib alias (resolves src/lib/firebase.js)
    import { currentUser } from '$lib/auth.js';  // FIXED: $lib
    import { getLocalDateString } from '$lib/dailyBonus.js';  // FIXED: $lib
    import { userScores, todos } from '../stores/todoStore.js';  // Unchanged (stores/ is sibling)
    import { get } from 'svelte/store';

    // Fallback warn if db missing (rare now)
    if (typeof db === 'undefined') {
        console.warn('❌ TodoItem: db not loaded—check src/lib/firebase.js');
    }

    export let todo;

    // NEW: Track previous point value for animation detection
    let previousPointValue = todo.point_value;
    let isBoosting = false;

    // NEW: Reactive to detect point_value increases (e.g., daily bonus) and trigger pop
    $: if (todo.point_value !== previousPointValue) {
        if (todo.point_value > previousPointValue) {
            isBoosting = true;
            setTimeout(() => { isBoosting = false; }, 300);
        }
        previousPointValue = todo.point_value;
    }

    async function toggleTodo() {
        const user = get(currentUser);
        if (!user || !db) {
            console.warn('Toggle: No user or db');
            return;
        }

        const todoRef = doc(db, `users/${user.uid}/todos`, todo.id);
        const isNowCompleted = !todo.completed;
        try {
            await updateDoc(todoRef, {
                completed: isNowCompleted,
                completedDate: isNowCompleted ? getLocalDateString() : null,
                updatedAt: serverTimestamp()
            });

            if (isNowCompleted) {
                const currentScores = get(userScores);
                const pointValue = parseInt(todo.point_value || '0', 10);
                await updateDoc(doc(db, 'users', user.uid), {
                    dailyEarned: (currentScores.dailyEarned || 0) + pointValue,
                    totalScore: (currentScores.totalScore || 0) + pointValue
                });
                console.log(`✅ Completed "${todo.text}" (+${pointValue} to daily/total)`);
            } else {
                // NEW: Subtract on uncompletion (was complete → incomplete)
                const currentScores = get(userScores);
                const pointValue = parseInt(todo.point_value || '0', 10);
                const newDaily = Math.max(0, (currentScores.dailyEarned || 0) - pointValue);  // No negatives
                const newTotal = Math.max(0, (currentScores.totalScore || 0) - pointValue);
                await updateDoc(doc(db, 'users', user.uid), {
                    dailyEarned: newDaily,
                    totalScore: newTotal
                });
                console.log(`🔄 Uncompleted "${todo.text}" (-${pointValue} from daily/total)`);
            }
        } catch (err) {
            console.error('❌ Toggle error:', err);
        }
    }

    async function deleteTodo(id) {
        const user = get(currentUser);
        if (!user || !db) {
            console.warn('Delete: No user or db');
            return;
        }
        try {
            await deleteDoc(doc(db, `users/${user.uid}/todos`, id));
            todos.update(t => t.filter(task => task.id !== id));
            console.log(`🗑️ Deleted task ${id}`);
        } catch (err) {
            console.error('❌ Delete error:', err);
        }
    }
</script>

<div class="todo-item" on:click={toggleTodo}>
    <!-- UPDATED: Add boosting class for animation -->
    <span class="point-value" class:boosting={isBoosting}>
        {todo.point_value}
        <!-- REMOVED: Carryover text display -->
    </span>
    <input type="checkbox" id="todo-{todo.id}" checked={todo.completed}>
    <!-- FIX: Add on:click|preventDefault to stop the label from firing a second event -->
    <label for="todo-{todo.id}" class:completed={todo.completed} on:click|preventDefault>
        {todo.text}
    </label>
    <button class="delete-button" on:click|stopPropagation={() => deleteTodo(todo.id)} title="Delete task">×</button>
</div>

<!-- Your existing styles (unchanged) + NEW animation styles -->
<style>
    .todo-item {
        display: flex;
        position: relative;
        align-items: center;
        padding: 0.85rem 2rem 0.85rem 0.25rem;
        cursor: pointer;
        width: 100%;
        box-sizing: border-box;
    }
    .todo-item:last-child { 
        border-bottom: none; 
    }

    .point-value {
        font-size: 0.8em;
        font-weight: bold;
        min-width: 2rem;
        text-align: right;
        margin-right: 0.5rem;
        user-select: none;
        flex-shrink: 0;
        transition: transform 0.3s ease, color 0.3s ease; /* Smooth base transition */
    }
    .point-value small {
        font-size: 0.7em;
        opacity: 0.7;
    }

    /* NEW: Boosting animation (pops on +5 daily bonus) */
    .point-value.boosting {
        animation: pointPop 0.3s ease;
    }

    @keyframes pointPop {
        0% {
            transform: scale(1);
            color: inherit; /* Starts with normal theme color */
        }
        50% {
            transform: scale(1.3);
            /* Use theme accent for flash (injected via global CSS below) */
            color: var(--accent-pop-color, gold); /* Fallback to gold if no var */
        }
        100% {
            transform: scale(1);
            color: inherit;
        }
    }
    
    input[type="checkbox"] {
        appearance: none;
        -webkit-appearance: none;
        height: 18px;
        width: 18px;
        min-width: 18px;
        background-color: transparent;
        border-radius: 2px;
        margin-right: 1.25rem;
        cursor: pointer;
        position: relative;
        transition: all 0.2s ease;
        flex-shrink: 0;
    }
    input[type="checkbox"]:checked::after {
        content: '';
        position: absolute;
        top: 2px;
        left: 6px;
        width: 4px;
        height: 9px;
        border-width: 0 2px 2px 0;
        transform: rotate(45deg);
    }
    
    label {
        flex: 1;
        min-width: 0;
        font-size: 1.1rem;
        line-height: 1.5;
        transition: all 0.3s ease;
        user-select: none;
        overflow-wrap: break-word;
        word-break: break-word;
        max-width: 100%;
    }
    label.completed {
        text-decoration: line-through;
    }

    .delete-button {
        position: absolute;
        right: 0.5rem;
        top: 50%;
        transform: translateY(-50%);
        background: none;
        border: none;
        color: var(--muted-color, #666);
        font-size: 1.2em;
        cursor: pointer;
        padding: 0;
        opacity: 0.5;
        transition: opacity 0.2s ease;
        line-height: 1;
        display: none;
        flex-shrink: 0;
    }

    .todo-item:hover .delete-button {
        display: block;
    }

    .delete-button:hover {
        opacity: 1;
    }
</style>