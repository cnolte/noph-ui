<script lang="ts">
	import { List, ListItem } from '#lib/index.js'
	import { Icon } from '#lib/icons/index.js'

	const tasks = [
		{ name: 'Book the venue', note: 'Saturday, 7 pm', icon: 'calendar_today' },
		{ name: 'Send the invitations', note: '24 guests', icon: 'mail' },
		{ name: 'Order the cake', note: 'Chocolate, no nuts', icon: 'restaurant' },
	]
	let done = $state(['Book the venue'])

	const toggle = (name: string) =>
		(done = done.includes(name) ? done.filter((task) => task !== name) : [...done, name])
</script>

<List segmented selection="multiple" aria-label="Party tasks" style="width:300px;max-width:100%">
	{#each tasks as { name, note, icon } (name)}
		<ListItem selected={done.includes(name)} supportingText={note} onclick={() => toggle(name)}>
			{name}
			{#snippet start()}<Icon>{icon}</Icon>{/snippet}
			{#snippet end()}
				{#if done.includes(name)}<Icon>check</Icon>{/if}
			{/snippet}
		</ListItem>
	{/each}
</List>
