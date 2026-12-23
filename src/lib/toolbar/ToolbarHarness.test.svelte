<script lang="ts">
	import Button from '#lib/button/Button.svelte'
	import IconButton from '#lib/button/IconButton.svelte'
	import Icon from '#lib/icons/Icon.svelte'
	import Toolbar from './Toolbar.svelte'
	import type { ToolbarProps } from './types.js'

	let {
		variant = 'docked',
		orientation = 'horizontal',
		placement = 'bottom',
		color = 'standard',
		width,
		label,
	}: {
		variant?: ToolbarProps['variant']
		orientation?: ToolbarProps['orientation']
		placement?: ToolbarProps['placement']
		color?: ToolbarProps['color']
		width?: string
		label?: string
	} = $props()
</script>

<div style:width>
	<Toolbar {variant} {orientation} {placement} {color} aria-label="Actions">
		<IconButton title="Bold" variant="tonal" toggle><Icon>format_bold</Icon></IconButton>
		<IconButton title="Favorite"><Icon>favorite</Icon></IconButton>
		<IconButton title="Search"><Icon>search</Icon></IconButton>
		<IconButton title="Delete"><Icon>delete</Icon></IconButton>
		{#if label}<Button variant="text">{label}</Button>{/if}
	</Toolbar>
</div>
