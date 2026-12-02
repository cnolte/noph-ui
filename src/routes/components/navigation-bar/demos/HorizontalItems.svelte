<script lang="ts">
	import { NavigationBar, NavigationBarItem, Switch } from '#lib/index.js'
	import { Icon } from '#lib/icons/index.js'

	const destinations = [
		{ value: 'home', label: 'Home', icon: 'home' },
		{ value: 'search', label: 'Search', icon: 'search' },
		{ value: 'mail', label: 'Mail', icon: 'mail' },
		{ value: 'settings', label: 'Settings', icon: 'settings' },
	]

	let horizontal = $state(true)
	let selected = $state('home')
</script>

<div style="display:flex;flex-direction:column;gap:1rem;width:36rem;max-width:100%">
	<label style="display:inline-flex;align-items:center;gap:0.5rem">
		<Switch bind:selected={horizontal} />
		Horizontal items
	</label>
	<NavigationBar
		orientation={horizontal ? 'horizontal' : 'vertical'}
		aria-label="Main, horizontal items"
	>
		{#each destinations as destination (destination.value)}
			<NavigationBarItem
				label={destination.label}
				selected={selected === destination.value}
				onclick={() => (selected = destination.value)}
			>
				{#snippet icon()}<Icon>{destination.icon}</Icon>{/snippet}
			</NavigationBarItem>
		{/each}
	</NavigationBar>
</div>
