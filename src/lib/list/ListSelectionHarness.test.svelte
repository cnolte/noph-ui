<script lang="ts">
	import List from './List.svelte'
	import ListItem from './ListItem.svelte'

	let {
		selection = 'single',
		chosen = ['Work'],
	}: { selection?: 'single' | 'multiple'; chosen?: string[] } = $props()
</script>

<List {selection} aria-label="Places">
	{#each ['Home', 'Work', 'Gym'] as place (place)}
		<!-- A click handler makes the item a button, so it can take the tab stop. -->
		<ListItem selected={chosen.includes(place)} onclick={() => {}}>{place}</ListItem>
	{/each}
</List>
