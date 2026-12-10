<script lang="ts">
	import Button from '#lib/button/Button.svelte'
	import { ExitVisibility } from '#lib/date-picker/exitVisibility.svelte.js'
	import {
		minutesOfDay,
		parseISOTime,
		toISOTime,
		uses12HourClock,
	} from '#lib/date-picker/timeUtils.js'
	import Dialog from '#lib/dialog/Dialog.svelte'
	import { onMount, tick } from 'svelte'
	import { MediaQuery } from 'svelte/reactivity'
	import ModeToggle from './ModeToggle.svelte'
	import TimePickerPanel from './TimePickerPanel.svelte'
	import { ReturnMode, TimePickerState } from './timePickerState.svelte.js'
	import type { ISOTime, TimePickerDialogProps, TimePickerMode } from './types.js'

	let {
		value = $bindable(),
		open = $bindable(false),
		element = $bindable(),
		mode = $bindable('dial'),
		layout = 'auto',
		modeToggle = true,
		min,
		max,
		minuteStep = 1,
		hour12,
		locale,
		isTimeEnabled,
		name,
		form,
		issues,
		cancelLabel = 'Cancel',
		confirmLabel = 'OK',
		hourLabel = 'Hour',
		minuteLabel = 'Minute',
		dayPeriodLabel = 'AM or PM',
		amLabel,
		pmLabel,
		selectHourLabel = 'Select hour',
		selectMinuteLabel = 'Select minute',
		hourOptionLabel,
		minuteOptionLabel,
		dialModeLabel = 'Toggle dial picker',
		scrollModeLabel = 'Toggle scroll picker',
		inputModeLabel = 'Toggle input picker',
		invalidTimeMessage = 'Enter a valid time.',
		onchange,
		onconfirm,
		oncancel,
		ontoggle,
		...attributes
	}: TimePickerDialogProps = $props()

	let mounted = $state(false)

	onMount(() => {
		mounted = true
	})

	const exit = new ExitVisibility()

	// Room for each dial layout, with the inset the dialog keeps from the window edges (2rem above and
	// below, 1rem at the sides). The vertical dial is 472 by 304dp, the horizontal one 376 by 572dp.
	const verticalFits = new MediaQuery('(min-height: 33.5rem)', true)
	const horizontalFits = new MediaQuery('(min-width: 37.75rem) and (min-height: 27.5rem)', false)
	// The M3 expanded window size, from which the spec swaps the vertical dial for the horizontal one.
	const expanded = new MediaQuery('(min-width: 52.5rem)', false)

	let localeKnown = $derived(locale !== undefined || mounted)
	let clock12 = $derived(hour12 ?? (localeKnown ? uses12HourClock(locale) : false))

	/**
	 * What `auto` picks, from the spec's adaptive design: the horizontal dial in a wide window, the
	 * vertical one where it fits, the horizontal one when the window is too short for it, and no dial
	 * at all when neither fits.
	 */
	let autoLayout = $derived.by(() => {
		if (expanded.current && horizontalFits.current) return 'horizontal'
		if (verticalFits.current) return 'vertical'
		if (horizontalFits.current) return 'horizontal'
		return undefined
	})
	let horizontal = $derived((layout === 'auto' ? autoLayout : layout) === 'horizontal')
	// Without room for a dial the scroll fields stand in for it. `mode` stays as it is, so the dial
	// comes back once the window has room again.
	let dialFits = $derived(layout !== 'auto' || autoLayout !== undefined)
	const shownAs = (next: TimePickerMode) => (next === 'dial' && !dialFits ? 'scroll' : next)

	let minMinutes = $derived(parseISOTime(min))
	let maxMinutes = $derived(parseISOTime(max))

	const pending = new TimePickerState({
		minuteStep: () => minuteStep,
		min: () => minMinutes,
		max: () => maxMinutes,
		isTimeEnabled: () => isTimeEnabled,
	})

	let committed = $derived(parseISOTime(value))

	// The dial at first.
	const home = new ReturnMode(() => mode, 'dial')
	let shown = $derived(shownAs(mode))
	let shownHome = $derived(shownAs(home.current) as Exclude<TimePickerMode, 'input'>)
	let wide = $derived(horizontal && shown === 'dial')
	// From the measurement images: 8dp between the fields and the action row for scroll and input,
	// 12dp under the vertical dial and 24dp in the wide dial layout.
	let actionsGap = $derived(wide ? '1.5rem' : shown === 'dial' ? '0.75rem' : '0.5rem')
	// 280dp inside the padding with the day period or the vertical dial. A 24 hour scroll or input
	// picker has neither, so it keeps its 100dp fields and the modal gets narrower.
	let panelWidth = $derived(!wide && (clock12 || shown === 'dial') ? '17.5rem' : 'auto')

	let dialog = $state<Dialog>()
	let panel = $state<TimePickerPanel>()
	// Any way of closing other than the confirm action cancels.
	let confirming = false

	export const show = () => dialog?.show()
	export const close = () => dialog?.close()

	// The panel may only mount in this update, after the dialog opened.
	const focusFirst = async () => {
		await tick()
		await panel?.focusFirst()
	}

	const confirm = () => {
		const next: ISOTime = toISOTime(pending.minutes)
		confirming = true
		value = next
		onconfirm?.(next)
		close()
	}
</script>

<Dialog
	role="dialog"
	{...attributes}
	bind:this={dialog}
	bind:element
	bind:open
	aria-label={attributes['aria-label'] ?? 'Select time'}
	class={['np-time-picker-dialog', attributes.class]}
	--np-dialog-container-width="fit-content"
	--np-dialog-container-min-width="0"
	--np-dialog-elevation="none"
	--np-dialog-container-color="var(--np-time-picker-container-color, var(--np-color-surface-container))"
	--np-dialog-padding={wide ? '1.5rem' : '0.75rem'}
	--_actions-gap={actionsGap}
	--_panel-width={panelWidth}
	ontoggle={(event) => {
		if (event.newState === 'open') {
			confirming = false
			exit.show()
			pending.reset(committed ?? minutesOfDay(new Date()))
			focusFirst()
		} else {
			if (!confirming) oncancel?.()
			exit.scheduleExit(element)
		}
		ontoggle?.(event)
	}}
>
	{#if open || exit.visible}
		<TimePickerPanel
			bind:this={panel}
			state={pending}
			mode={shown}
			horizontal={wide}
			hour12={clock12}
			{minuteStep}
			min={minMinutes}
			max={maxMinutes}
			{locale}
			{isTimeEnabled}
			{issues}
			{invalidTimeMessage}
			{hourLabel}
			{minuteLabel}
			{dayPeriodLabel}
			{amLabel}
			{pmLabel}
			{selectHourLabel}
			{selectMinuteLabel}
			{hourOptionLabel}
			{minuteOptionLabel}
			onchange={() => onchange?.(toISOTime(pending.minutes))}
		/>
	{/if}

	{#snippet actions()}
		{#if modeToggle}
			<ModeToggle
				mode={shown}
				home={shownHome}
				{inputModeLabel}
				{dialModeLabel}
				{scrollModeLabel}
				ontoggle={() => panel?.switchMode(() => (mode = mode === 'input' ? home.current : 'input'))}
			/>
		{:else}
			<span></span>
		{/if}
		<div class="np-time-picker-confirm">
			<Button type="button" variant="text" onclick={close}>{cancelLabel}</Button>
			<Button type="button" variant="text" disabled={!pending.usable} onclick={confirm}>
				{confirmLabel}
			</Button>
		</div>
	{/snippet}
</Dialog>

<input
	class="np-time-picker-value"
	type="hidden"
	value={committed === undefined ? '' : toISOTime(committed)}
	{name}
	{form}
/>

<style>
	/* The 48dp action row, as far under the fields or the dial as the layout asks. */
	:global(dialog.np-time-picker-dialog .np-dialog-actions) {
		justify-content: space-between;
		align-items: center;
		min-height: 3rem;
		margin-top: var(--_actions-gap);
	}

	/*
	 * The fields reach the edge of the scrolling area, which would cut off their focus ring (3dp, 2dp
	 * out, growing to 6dp as it comes in). Room for it inside, taken back from the padding outside.
	 */
	:global(.np-time-picker-dialog .np-dialog-scroller) {
		margin: -0.5rem;
		padding: 0.5rem;
	}

	:global(.np-time-picker-dialog .np-time-picker) {
		width: var(--_panel-width);
	}

	.np-time-picker-confirm {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
</style>
