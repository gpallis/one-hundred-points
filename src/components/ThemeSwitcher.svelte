<!-- src/components/ThemeSwitcher.svelte -->
<script>
    export let themes;
    export let activeThemeId;
</script>

<div class="theme-switcher-container">
    <label for="theme-select">Theme:</label>
    <select id="theme-select" bind:value={activeThemeId}>
        {#each themes as theme}
            <option value={theme.id}>{theme.name}</option>
        {/each}
    </select>
</div>

<style>
    .theme-switcher-container {
      padding: 3px 0 0 0;
    }
    .theme-switcher-container label {
        margin-right: 1rem;
        font-size: 0.9rem;
        color: #888;
    }
    .theme-switcher-container select {
        padding: 0.25rem 0.5rem;
        border-radius: 4px;
        font-size: 0.9rem;
    }
</style>