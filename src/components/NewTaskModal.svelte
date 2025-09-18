<script>
    import { addTodo } from '../stores/todoStore.js';
    import { tick } from 'svelte';

    export let showModal = false;

    let taskText = '';
    let pointValue = 25;
    let textInput;

    function close() {
        showModal = false;
        taskText = '';
        pointValue = 25;
    }

    async function submit() {
        if (taskText.trim()) {
            const numericPointValue = parseInt(pointValue, 10) || 0;
            addTodo(taskText.trim(), numericPointValue);
            await tick();
            close();
        }
    }

    $: if (showModal && textInput) {
        textInput.focus();
    }
</script>

<svelte:window on:keydown={(e) => { if (showModal && e.key === 'Escape') close(); }} />

{#if showModal}
    <div class="modal-overlay" on:click={close}>
        <div class="modal" on:click|stopPropagation>
            <h2>New Task</h2>
            <form on:submit|preventDefault={submit}>
                <div class="form-row">
                    <div class="field-group">
                        <label for="task-text">Task:</label>
                        <input id="task-text" type="text" bind:value={taskText} bind:this={textInput} required>
                    </div>
                    <div class="field-group">
                        <label for="point-value">Value:</label>
                        <select id="point-value" bind:value={pointValue}>
                            <option value="10">10</option>
                            <option value="15">15</option>
                            <option value="20">20</option>
                            <option value="25" selected>25</option>
                            <option value="30">30</option>
                            <option value="40">40</option>
                            <option value="50">50</option>
                            <option value="60">60</option>
                            <option value="70">70</option>
                            <option value="80">80</option>
                            <option value="90">90</option>
                            <option value="100">100</option>
                            <option value="150">150</option>
                            <option value="200">200</option>
                        </select>
                    </div>
                </div>
                <p class="advice">
                    Set the value according to how satisfied you'd feel about your day if you completed it, with 100 being the score at which you considered the day to have been satisfactory if you completed that task and nothing else. Thus, 50 would indicate that two such tasks would be needed for a satisfactory day.
                </p>
                <div class="modal-buttons">
                    <button type="button" class="cancel-button" on:click={close}>Cancel</button>
                    <button type="submit" class="submit-button">Add Task</button>
                </div>
            </form>
        </div>
    </div>
{/if}

<style>
    .modal-overlay {
        position: fixed;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 2000;
    }

    .modal {
        padding: 2rem;
        max-width: 500px;
        width: 90%;
        max-height: 90vh;
        overflow-y: auto;
    }

    .modal h2 {
        margin-top: 0;
        text-align: center;
    }

    .form-row {
        display: flex;
        gap: 1rem;
        margin-bottom: 1rem;
    }

    .field-group {
        flex: 1;
    }

    .field-group:last-child {
        flex: none;
        width: 80px; /* Shrunk to ~40% of previous 150px width (practical minimum for usability) */
        margin-right: 10px; /* Insets right edge ~10px left of advice text's rightmost extent */
    }

    .field-group label {
        font-weight: 500;
        margin-bottom: 0.25rem;
        display: block;
    }

    .field-group input,
    .field-group select {
        box-sizing: border-box;
        width: 100%;
        padding: 0.5rem;
        border-radius: 4px;
        font-size: 1rem;
    }

    .advice {
        font-size: 0.875rem;
        line-height: 1.4;
        margin: 0.5rem 0 1.5rem 0;
    }

    .modal-buttons {
        display: flex;
        gap: 1rem;
        justify-content: flex-end;
        margin-top: 1rem;
    }

    button {
        padding: 0.5rem 1rem;
        border-radius: 4px;
        cursor: pointer;
        border: none;
        font-family: inherit;
        font-size: 0.95rem;
        transition: background-color 0.2s ease;
    }
</style>