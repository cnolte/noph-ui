<script lang="ts">
	import Menu from './Menu.svelte'
	import MenuGroup from './MenuGroup.svelte'
	import MenuItem from './MenuItem.svelte'

	let {
		variant,
		color = 'standard',
	}: { variant?: 'baseline' | 'expressive'; color?: 'standard' | 'vibrant' } = $props()

	let sort = $state('Name')
</script>

<button type="button" popovertarget="group-menu">Open the menu</button>

<Menu id="group-menu" {variant} {color}>
	<MenuGroup label="Sort by">
		{#each ['Name', 'Date'] as option (option)}
			<MenuItem role="menuitemradio" selected={sort === option} onclick={() => (sort = option)}>
				{option}
			</MenuItem>
		{/each}
	</MenuGroup>
	<MenuGroup>
		<MenuItem>Refresh</MenuItem>
		<!-- A custom property on a component puts a wrapper element around it. -->
		<MenuItem --np-item-label-text-color="red">Settings</MenuItem>
	</MenuGroup>
</Menu>
