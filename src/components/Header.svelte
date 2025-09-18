<!-- src/components/Header.svelte -->
<script>
    import { onMount } from 'svelte';
    import { dailyScore as score } from '../stores/todoStore.js';  // If using dailyScore, swap to: import { dailyScore as score } from '../stores/todoStore.js';
    import { currentUser, signOut as logOut } from '../lib/auth.js';  // FIXED: Alias signOut to logOut (matches your usage, avoids rename in auth.js)
    
    // NEW: Reactive check for admin-only force daily (email-based)
    let canForceDaily = false;
    $: canForceDaily = !!$currentUser?.email && $currentUser.email === 'mostlyconnect@gmail.com';
    
    export let activeThemeId = 'gondola';
    
    let isOptionsOpen = false;
    let userFirstName = 'User'; // Fallback
    let previousScore = 0;
    let isAnimating = false;

    // REACTIVE: Set first name from Firebase user (updates on auth change)
    $: if ($currentUser) {
        const fullName = $currentUser.displayName || $currentUser.email || '';
        // Extract first name: Split displayName or email local part
        userFirstName = fullName.split(' ')[0] || fullName.split('@')[0] || 'User';
    } else {
        userFirstName = 'User';
    }

    // Detect score changes and trigger animation
    $: if ($score !== previousScore) {
        isAnimating = true;
        previousScore = $score;
        setTimeout(() => { isAnimating = false; }, 300);
    }
    
    // Toggle options menu
    function toggleOptions() {
        isOptionsOpen = !isOptionsOpen;
    }
    
    // Close options menu when clicking outside
    function closeOptions() {
        isOptionsOpen = false;
    }
    
    // Handle menu item actions
    async function handleMenuAction(action) {
        closeOptions();
        
        switch(action) {
            case 'info':
                alert('By Greg');
                break;
            // NEW: Admin-only force daily reset
            case 'forceDaily':
                // Dynamically import to avoid cycles
                import('$lib/dailyBonus.js').then(({ forceDailyBonus }) => {
                    forceDailyBonus();
                }).catch(err => console.error('Force daily import error:', err));
                break;
            case 'gondola':
                activeThemeId = 'gondola';
                if (typeof document !== 'undefined') {
                    document.body.className = `theme-${activeThemeId}`;
                }
                break;
            case 'ratfic':
                activeThemeId = 'ratfic';
                if (typeof document !== 'undefined') {
                    document.body.className = `theme-${activeThemeId}`;
                }
                break;
            case 'signOut':
                await logOut(); // Async sign-out (now aliases signOut from auth.js)
                break;
        }
    }
</script>

<svelte:window on:click={closeOptions} />

<header class="header">
    <div class="header-content">
        <!-- User First Name (left side) -->
        <div class="user-name">{userFirstName}</div>
        
        <!-- Score Display (center) -->
        <div class="score-display" class:animating={isAnimating}>{$score}</div>
        
        <!-- Options Menu (right side) -->
        <div class="options-container">
            <button 
                class="options-button" 
                class:open={isOptionsOpen}
                on:click|stopPropagation={toggleOptions}
                aria-expanded={isOptionsOpen}
                aria-haspopup="menu"
                aria-label="Options menu"
            >
                <!-- Hamburger via CSS (no text/arrow) -->
            </button>
            
            {#if isOptionsOpen}
                <div class="options-menu" role="menu" tabindex="-1" on:click|stopPropagation on:keydown={(e) => e.key === 'Escape' && closeOptions()}>
                    <!-- Info Section -->
                    <button class="menu-item" role="menuitem" on:click={() => handleMenuAction('info')} on:keydown={(e) => e.key === 'Enter' && handleMenuAction('info')}>Info</button>
                    
                    <!-- Themes Section Header -->
                    <div class="menu-header">---Themes---</div>
                    
                    <!-- Theme Options -->
                    <button class="menu-item" role="menuitem" on:click={() => handleMenuAction('gondola')} on:keydown={(e) => e.key === 'Enter' && handleMenuAction('gondola')}>Doge of Wall Street</button>
                    <button class="menu-item" role="menuitem" on:click={() => handleMenuAction('ratfic')} on:keydown={(e) => e.key === 'Enter' && handleMenuAction('ratfic')}>Ratfic</button>

                    <!-- NEW: Account Section Header -->
                    <div class="menu-header">---Account---</div>
                    
                    <!-- NEW: Sign Out Option -->
                    <button class="menu-item" role="menuitem" on:click={() => handleMenuAction('signOut')} on:keydown={(e) => e.key === 'Enter' && handleMenuAction('signOut')}>Sign Out</button>
                    
                    <!-- NEW: Admin-only Force Daily Reset (email conditional) -->
                    {#if canForceDaily}
                        <button class="menu-item" role="menuitem" on:click={() => handleMenuAction('forceDaily')} on:keydown={(e) => e.key === 'Enter' && handleMenuAction('forceDaily')}>💥 Force Daily Reset</button>
                    {/if}
                </div>
            {/if}
        </div>
    </div>
</header>

<style>
    .header {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        width: 100vw;
        height: 40px;
        border-bottom: 1px solid var(--muted-color);
        background-color: var(--paper-color);
        transition: background-color 0.3s ease, border-color 0.3s ease;
        box-sizing: border-box;
        z-index: 1000;
    }
    
    .header-content {
        display: flex;
        justify-content: space-between;
        align-items: center;
        width: 100%;
        height: 100%;
        max-width: 1200px;
        margin: 0 auto;
        padding: 0 0.5rem 0 0.5rem; /* Left padding only, right side handled by options-container */
        box-sizing: border-box;
    }
    
    .user-name {
        font-weight: 700;
        font-size: 0.9rem;
    }
    
    .score-display {
        font-weight: 700;
        font-size: 1.2rem;
        font-family: 'Roboto Mono', monospace;
        transition: transform 0.3s ease;
    }

    .score-display.animating {
        animation: scorePop 0.3s ease;
    }

    @keyframes scorePop {
        0% {
            transform: scale(1);
        }
        50% {
            transform: scale(1.2);
        }
        100% {
            transform: scale(1);
        }
    }
    
    .options-container {
        position: relative;
        margin-right: 2px; /* 2px padding from right edge */
    }
    
    .options-button {
        position: relative;
        width: 24px; /* Fixed width for icon */
        height: 24px; /* Fixed height for icon */
        background-color: transparent;
        border: none;
        cursor: pointer;
        font-family: inherit;
        transition: transform 0.2s ease; /* For subtle hover only */
        display: flex;
        align-items: center;
        justify-content: center;
    }

    /* CHANGED: Vertical centering - base line positioned for top of group, shadows spaced evenly */
    .options-button::before {
        content: '';
        position: absolute;
        top: calc(50% - 6px); /* Positions base (top) line's center at ~25% of button (6px from top) */
        left: 50%;
        transform: translateX(-50%); /* Horizontal center only (no Y offset needed now) */
        width: 20px;
        height: 2px;
        background-color: currentColor; /* Inherits theme color (overridden below for Gondola) */
        border-radius: 1px;
        box-shadow: 
            0 4px 0 currentColor,  /* Middle line: 4px down (center at 12px / 50%) */
            0 8px 0 currentColor;  /* Bottom line: 8px down (center at 18px / 75%) */
    }

    .options-button:hover {
        transform: scale(1.1); /* Subtle hover feedback (no rotation) */
    }

    /* REMOVED: .options-button.open rotation entirely */
    
    /* REMOVED: .dropdown-arrow styles (no longer needed) */
    
    .options-menu {
        position: absolute;
        top: 100%;
        right: 0;
        margin-top: 0.5rem;
        background-color: var(--paper-color);
        border: 1px solid var(--muted-color);
        border-radius: 6px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        min-width: 200px;
        z-index: 1000;
        display: flex;
        flex-direction: column;
        align-items: center;
    }
    
    .menu-header {
        padding: 0.5rem 1rem;
        font-size: 0.8rem;
        color: var(--muted-color);
        font-weight: 400;
        text-align: center;
        cursor: default;
        user-select: none;
        background-color: var(--paper-color);
    }
    
    .menu-item {
        width: 100%;
        padding: 0.75rem 1rem;
        cursor: pointer;
        transition: background-color 0.2s ease;
        border-bottom: 1px solid transparent;
        text-align: center;
        background-color: transparent;
        border: none;
        font-family: inherit;
        font-size: 0.9rem;
        outline: none; /* Removes the default rounded blue focus outline */
    }
    
    .menu-item:last-child {
        border-bottom: none;
    }
    
    .menu-item:hover {
        background-color: rgba(var(--ink-blue), 0.1);
    }
    
    .menu-item:first-child {
        border-radius: 6px 6px 0 0;
    }
    
    .menu-item:last-child {
        border-radius: 0 0 6px 6px;
    }
</style>