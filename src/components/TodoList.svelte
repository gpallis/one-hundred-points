<!-- src/components/TodoList.svelte -->
<script>
    import { todos } from '../stores/todoStore.js';
    import TodoItem from './TodoItem.svelte';

    // The '$' prefix automatically subscribes this component to the store.
    // When the store updates, this component will re-render.
</script>

<div class="items-container">
    {#each $todos as todo (todo.id)}
        <TodoItem {todo} />
    {/each}
</div>

<style>
    /* Ensure the list container respects parent width */
    .items-container {
        width: 100%;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
    }
</style>
