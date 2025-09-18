<!-- src/App.svelte -->
<script>
    import './styles/global.css';
    import './styles/themes.css';

    import TodoList from './components/TodoList.svelte';
    import Header from './components/Header.svelte';
    import NewTaskModal from './components/NewTaskModal.svelte';
    import { onMount } from 'svelte';
    import { currentUser, loading, signInWithGoogle } from '$lib/auth.js'; // FIXED: Add signInWithGoogle import and use $lib
    import { initDailyBonusListeners, calculateAndApplyBonus } from '$lib/dailyBonus.js'; // FIXED: $lib

    let activeThemeId = 'gondola';
    let showModal = false;
    let error = '';

    $: if (typeof document !== 'undefined') {
        document.body.className = `theme-${activeThemeId}`;
    }
    
    async function handleSignIn() {
      console.log('🖱️ Button clicked');
      const result = await signInWithGoogle(); // Now defined
      console.log('📤 signInWithGoogle returned:', result);
      
      if (result.error) {
        error = result.error;
        console.error('UI Error set:', error);
      } else {
        console.log('🎉 Signed in as:', result.user?.email);
      }
    }

    onMount(async () => {
      initDailyBonusListeners();
      if ($currentUser) {
        await calculateAndApplyBonus($currentUser, 'app-mount');
      }
    });
</script>


<svelte:head>
    <title>To-Do List</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@900&family=Poppins:wght@400;700&family=Roboto+Mono:wght@400;700&display=swap" rel="stylesheet">
</svelte:head>

<Header bind:activeThemeId={activeThemeId} />
<main class="main-layout">
  {#if $loading}
    <div class="loading">Loading...</div>
  {:else if !$currentUser}
    <div class="auth-screen">
      <h2>Get Started</h2>
      <p>Sign in with your Google account to access your tasks and points.</p>
      <button on:click={handleSignIn}>Sign in with Google</button>
      {#if error}<p class="error">{error}</p>{/if}
    </div>
  {:else}
    <div class="content-wrapper">
      <div class="list-container">
        <h1>Ordine del Giorno</h1>
        <div class="content">
          <TodoList />
        </div>
        <footer class="paper-footer">
          <button class="new-task-button" on:click={() => (showModal = true)}>New Task</button>
        </footer>
      </div>
    </div>
  {/if}
</main>

{#if showModal}
    <NewTaskModal bind:showModal />
{/if}

<style>
    /* These styles are truly constant and define the outermost shell. */
    .main-layout {
        display: flex;
        justify-content: center;
        align-items: flex-start;
        min-height: 100vh;
        padding: 3rem;
        padding-top: calc(40px + 3rem); /* Account for fixed header height */
        width: 100%;
        box-sizing: border-box;
    }

    .content-wrapper {
        display: flex;
        justify-content: center;
        align-items: flex-start;
        width: 100%;
        max-width: 1200px;
    }

    .list-container {
        display: flex;
        flex-direction: column;
        width: 650px; /* Set a fixed width for stability on wide screens */
        max-width: 100%; /* Ensure responsiveness on screens narrower than 650px */
        min-height: calc(100vh - 40px - 6rem); /* Account for header height and padding */
        max-height: calc(100vh - 40px - 6rem);
        padding: 0;
        overflow: hidden;
        box-sizing: border-box; /* Include any padding/borders in width */
        transition: box-shadow 0.3s ease, border-color 0.3s ease;
    }

    .content {
        flex: 1 1 auto;   /* Take all remaining space between header and footer */
        min-height: 0;    /* Critical: allow overflow region to shrink in flex layout */
        overflow: auto;   /* Task list scrolls independently */
        width: 100%; /* Explicitly fill container */
        box-sizing: border-box;
    }

    .paper-footer {
        display: flex;
        justify-content: center;
        align-items: center;
        padding: 0.9rem 3rem; /* Adjusted footer height */
        /* background-color: rgba(var(--paper-color-rgb), 0.1); Removed as it's now theme-specific */
    }
    
    h1 {
        font-size: 2.2rem;
        text-align: center;
        margin: 0;
        padding: 1.5rem 2rem;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        transition: background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease;
    }

    .new-task-button {
        width: 100%;
        max-width: 200px; /* Prevents it from stretching too wide */
    }
    
    .auth-screen {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-height: 100vh;
        padding: 2rem;
        text-align: center;
    }
    
    .auth-screen button {
        background: #4285f4; /* Google blue */
        color: white;
        border: none;
        padding: 0.75rem 1.5rem;
        border-radius: 4px;
        cursor: pointer;
        font-size: 1rem;
    }
    
    .auth-screen button:hover {
        background: #3367d6;
    }
    
    .error { 
        color: red; 
        margin-top: 1rem; 
    }
    
    .loading { 
        display: flex;
        justify-content: center;
        align-items: center;
        min-height: 100vh;
        font-size: 1.2rem;
    }
</style>