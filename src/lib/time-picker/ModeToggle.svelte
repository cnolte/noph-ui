<script lang="ts">
	import IconButton from '#lib/button/IconButton.svelte'
	import KeyboardIcon from '#lib/icons/KeyboardIcon.svelte'
	import ScheduleIcon from '#lib/icons/ScheduleIcon.svelte'
	import SwipeVerticalIcon from '#lib/icons/SwipeVerticalIcon.svelte'
	import type { TimePickerMode } from './types.js'

	/** Draws the icon and label for the switch; the caller decides where it goes. */
	interface ModeToggleProps {
		mode: TimePickerMode
		/** The mode the input switches back to. */
		home: Exclude<TimePickerMode, 'input'>
		disabled?: boolean
		inputModeLabel: string
		dialModeLabel?: string
		scrollModeLabel: string
		ontoggle: () => void
	}

	let {
		mode,
		home,
		disabled = false,
		inputModeLabel,
		dialModeLabel = '',
		scrollModeLabel,
		ontoggle,
	}: ModeToggleProps = $props()

	let toInput = $derived(mode !== 'input')
	let label = $derived(toInput ? inputModeLabel : home === 'dial' ? dialModeLabel : scrollModeLabel)
</script>

<!-- The keyboard goes to the input, and the clock or the swipe icon goes back, as in the spec. -->
<IconButton
	type="button"
	class="np-time-picker-mode-toggle"
	{disabled}
	aria-label={label}
	onclick={ontoggle}
>
	{#if toInput}
		<KeyboardIcon />
	{:else if home === 'dial'}
		<ScheduleIcon />
	{:else}
		<SwipeVerticalIcon />
	{/if}
</IconButton>
