<script lang="ts">
	import MenuItem from '#lib/menu/MenuItem.svelte'
	import SplitButton from './SplitButton.svelte'
	import type { SplitButtonProps } from './types.js'

	let {
		variant = 'filled',
		size,
		disabled = false,
		menuVariant,
		open = $bindable(false),
		clicks = $bindable(0),
	}: {
		variant?: SplitButtonProps['variant']
		size?: SplitButtonProps['size']
		disabled?: boolean
		menuVariant?: SplitButtonProps['menuVariant']
		open?: boolean
		clicks?: number
	} = $props()
</script>

<SplitButton
	{variant}
	{size}
	{disabled}
	{menuVariant}
	bind:open
	label="Save"
	onclick={() => (clicks += 1)}
>
	{#snippet menu()}
		<MenuItem>Save as draft</MenuItem>
		<MenuItem>Save a copy</MenuItem>
	{/snippet}
</SplitButton>

<span data-testid="clicks">{clicks}</span>
