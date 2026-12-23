<script lang="ts">
	import Divider from '#lib/divider/Divider.svelte'
	import Menu from './Menu.svelte'
	import MenuGroup from './MenuGroup.svelte'
	import MenuItem from './MenuItem.svelte'
	import type { MenuProps } from './types.js'

	let {
		variant,
		loose = false,
		style,
	}: { variant?: MenuProps['variant']; loose?: boolean; style?: string } = $props()
</script>

<Menu popover="manual" {variant} {style}>
	<MenuGroup label="Sort by">
		<MenuItem>Name</MenuItem>
	</MenuGroup>
	<!-- A custom property on a component puts a wrapper element around it. -->
	<MenuGroup label="More" --np-menu-group-label-color="red">
		<MenuItem>Date</MenuItem>
	</MenuGroup>
	{#if loose}
		<Divider />
		<MenuItem>Settings</MenuItem>
	{/if}
</Menu>
