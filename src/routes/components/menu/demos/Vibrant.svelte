<script lang="ts">
	import { Button, Menu, MenuItem } from '#lib/index.js'
	import { Icon } from '#lib/icons/index.js'

	const alignments = [
		{ name: 'Left', icon: 'format_align_left' },
		{ name: 'Center', icon: 'format_align_center' },
		{ name: 'Right', icon: 'format_align_right' },
	]
	let anchor: HTMLElement | undefined = $state()
	let alignment = $state('Left')
</script>

<Button
	variant="tonal"
	style="anchor-name:--vibrant-menu"
	command="toggle-popover"
	commandfor="vibrant-menu"
	bind:element={anchor}
>
	Vibrant menu
</Button>
<Menu {anchor} id="vibrant-menu" color="vibrant" style="position-anchor:--vibrant-menu">
	{#each alignments as { name, icon } (name)}
		<MenuItem
			role="menuitemradio"
			selected={alignment === name}
			command="hide-popover"
			commandfor="vibrant-menu"
			onclick={() => (alignment = name)}
		>
			{name}
			{#snippet start()}<Icon>{icon}</Icon>{/snippet}
		</MenuItem>
	{/each}
</Menu>
