<script lang="ts">
	import {
		minutesOfDay,
		parseISOTime,
		toISOTime,
		uses12HourClock,
	} from '#lib/date-picker/timeUtils.js'
	import { onMount, untrack } from 'svelte'
	import ModeToggle from './ModeToggle.svelte'
	import TimePickerPanel from './TimePickerPanel.svelte'
	import { TimePickerState } from './timePickerState.svelte.js'
	import type { TimePickerProps } from './types.js'

	let {
		value = $bindable(),
		element = $bindable(),
		mode = $bindable('scroll'),
		modeToggle = true,
		min,
		max,
		minuteStep = 1,
		hour12,
		locale,
		isTimeEnabled,
		disabled = false,
		name,
		form,
		issues,
		hourLabel = 'Hour',
		minuteLabel = 'Minute',
		dayPeriodLabel = 'AM or PM',
		amLabel,
		pmLabel,
		selectHourLabel = 'Select hour',
		selectMinuteLabel = 'Select minute',
		hourOptionLabel,
		minuteOptionLabel,
		scrollModeLabel = 'Toggle scroll picker',
		inputModeLabel = 'Toggle input picker',
		invalidTimeMessage = 'Enter a valid time.',
		onchange,
		...attributes
	}: TimePickerProps = $props()

	let mounted = $state(false)

	onMount(() => {
		mounted = true
	})

	let localeKnown = $derived(locale !== undefined || mounted)
	let clock12 = $derived(hour12 ?? (localeKnown ? uses12HourClock(locale) : false))

	let minMinutes = $derived(parseISOTime(min))
	let maxMinutes = $derived(parseISOTime(max))

	const shown = new TimePickerState({
		minuteStep: () => minuteStep,
		min: () => minMinutes,
		max: () => maxMinutes,
		isTimeEnabled: () => isTimeEnabled,
	})

	let committed = $derived(parseISOTime(value))

	// A value set from outside moves the fields. Without one the picker starts on the current time,
	// once it runs in the browser, so the server and the first render agree. The fields themselves are
	// not a trigger: a change there must not snap them back or move the selection to the hour.
	$effect.pre(() => {
		if (committed !== undefined) {
			if (committed !== untrack(() => shown.minutes)) shown.reset(committed)
		} else if (mounted) {
			shown.reset(minutesOfDay(new Date()))
		}
	})

	const commit = () => {
		if (!shown.usable) return
		const next = toISOTime(shown.minutes)
		value = next
		onchange?.(next)
	}

	let panel = $state<TimePickerPanel>()
	let shownIssues = $derived(
		shown.usable || issues?.some((issue) => issue.message === invalidTimeMessage)
			? issues
			: [...(issues ?? []), { message: invalidTimeMessage }],
	)
</script>

<div
	role="group"
	aria-label="Select time"
	{...attributes}
	bind:this={element}
	class={['np-inline-time-picker', attributes.class]}
>
	<TimePickerPanel
		bind:this={panel}
		state={shown}
		{mode}
		inline
		hour12={clock12}
		{minuteStep}
		min={minMinutes}
		max={maxMinutes}
		{locale}
		{isTimeEnabled}
		{disabled}
		issues={shownIssues}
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
		toggle={modeToggle ? toggle : undefined}
		onchange={commit}
	/>
</div>

<!-- Inline the input toggles back to scroll, the dial needs the room of a modal. -->
{#snippet toggle()}
	<ModeToggle
		{mode}
		home="scroll"
		{disabled}
		{inputModeLabel}
		{scrollModeLabel}
		ontoggle={() => panel?.switchMode(() => (mode = mode === 'input' ? 'scroll' : 'input'))}
	/>
{/snippet}

<!-- The time the fields show, which keeps a value outside min and max inside them. -->
<input
	class="np-time-picker-value"
	type="hidden"
	value={committed === undefined ? '' : toISOTime(shown.usable ? shown.minutes : committed)}
	{name}
	{form}
	{disabled}
/>
