<script lang="ts">
	import { Button, Divider, Menu, MenuItem } from '#lib/index.js'
	import { Icon } from '#lib/icons/index.js'

	let anchor: HTMLElement | undefined = $state()
</script>

<Button
	variant="outlined"
	style="anchor-name:--baseline-menu"
	command="toggle-popover"
	commandfor="baseline-menu"
	bind:element={anchor}
>
	Baseline menu
</Button>
<Menu {anchor} id="baseline-menu" variant="baseline" style="position-anchor:--baseline-menu">
	<MenuItem>
		Copy
		{#snippet start()}<Icon>content_copy</Icon>{/snippet}
	</MenuItem>
	<MenuItem>
		Download
		{#snippet start()}<Icon>download</Icon>{/snippet}
	</MenuItem>
	<Divider />
	<MenuItem>
		Delete
		{#snippet start()}<Icon>delete</Icon>{/snippet}
	</MenuItem>
</Menu>
