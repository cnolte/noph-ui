<script lang="ts">
	import { Button, Menu, MenuItem } from '#lib/index.js'
	import { Icon } from '#lib/icons/index.js'

	const themes = [
		{ name: 'Light', icon: 'light_mode' },
		{ name: 'Dark', icon: 'dark_mode' },
		{ name: 'System', icon: 'brightness_medium' },
	]
	let anchor: HTMLElement | undefined = $state()
	let theme = $state('Light')
</script>

<Button
	style="anchor-name:--appearance-menu"
	command="toggle-popover"
	commandfor="appearance-menu"
	bind:element={anchor}
>
	Theme: {theme}
</Button>
<Menu {anchor} id="appearance-menu" style="position-anchor:--appearance-menu">
	{#each themes as { name, icon } (name)}
		<MenuItem
			role="menuitemradio"
			selected={theme === name}
			command="hide-popover"
			commandfor="appearance-menu"
			onclick={() => (theme = name)}
		>
			{name}
			{#snippet start()}<Icon>{icon}</Icon>{/snippet}
		</MenuItem>
	{/each}
</Menu>
