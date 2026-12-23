<script lang="ts">
	import List from './List.svelte'
	import ListItem from './ListItem.svelte'

	let {
		selection = 'single',
		chosen = ['Work'],
		variant,
		segmented = false,
	}: {
		selection?: 'single' | 'multiple'
		chosen?: string[]
		variant?: 'baseline' | 'expressive'
		segmented?: boolean
	} = $props()
</script>

<List {selection} {variant} {segmented} aria-label="Places">
	{#each ['Home', 'Work', 'Gym'] as place (place)}
		<!-- A click handler makes the item a button, so it can take the tab stop. -->
		<ListItem selected={chosen.includes(place)} onclick={() => {}}>{place}</ListItem>
	{/each}
</List>
