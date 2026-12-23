<script lang="ts">
	import { Button, Menu, MenuGroup, MenuItem } from '#lib/index.js'
	import { Icon } from '#lib/icons/index.js'

	let anchor: HTMLElement | undefined = $state()
	let sort = $state('Name')
	let showHidden = $state(false)
</script>

<Button
	variant="tonal"
	style="anchor-name:--file-menu"
	command="toggle-popover"
	commandfor="file-menu"
	bind:element={anchor}
>
	View options
</Button>
<Menu {anchor} id="file-menu" style="position-anchor:--file-menu">
	<MenuGroup label="Sort by">
		{#each ['Name', 'Modified', 'Size'] as option (option)}
			<MenuItem role="menuitemradio" selected={sort === option} onclick={() => (sort = option)}>
				{option}
			</MenuItem>
		{/each}
	</MenuGroup>
	<MenuGroup>
		<MenuItem
			role="menuitemcheckbox"
			selected={showHidden}
			onclick={() => (showHidden = !showHidden)}
		>
			Show hidden files
			{#snippet start()}<Icon>visibility</Icon>{/snippet}
		</MenuItem>
		<MenuItem end="Ctrl+R">
			Refresh
			{#snippet start()}<Icon>sync</Icon>{/snippet}
		</MenuItem>
	</MenuGroup>
</Menu>
