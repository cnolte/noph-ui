<script lang="ts">
	import Button from '#lib/button/Button.svelte'
	import Icon from '#lib/icons/Icon.svelte'
	import FabMenu from './FabMenu.svelte'

	let { open = false }: { open?: boolean } = $props()
</script>

<div style="display:flex;gap:8rem;justify-content:center;padding-block:12rem">
	<FabMenu label="First" {open}>
		{#snippet icon()}<Icon>add</Icon>{/snippet}
		<Button role="menuitem" variant="tonal">One</Button>
	</FabMenu>
	<FabMenu label="Second" style="--np-tonal-button-container-color: rgb(1, 2, 3)">
		{#snippet icon()}<Icon>add</Icon>{/snippet}
		<Button role="menuitem" variant="tonal">Two</Button>
	</FabMenu>
</div>
