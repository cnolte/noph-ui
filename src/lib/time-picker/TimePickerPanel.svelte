<script lang="ts">
	import {
		formatTwoDigits,
		getDayPeriodLabels,
		MINUTES_IN_HOUR,
		stepOf,
	} from '#lib/date-picker/timeUtils.js'
	import { afterTwoFrames, morphSize } from '#lib/animation.js'
	import ScrollField from '#lib/scroll-field/ScrollField.svelte'
	import { flushSync, tick } from 'svelte'
	import ClockDial from './ClockDial.svelte'
	import PeriodSelector from './PeriodSelector.svelte'
	import TimeInputs from './TimeInputs.svelte'
	import TimeSelectors from './TimeSelectors.svelte'
	import './timeField.css'
	import type { TimePickerPanelProps } from './internalTypes.js'
	import type { TimePickerMode } from './types.js'

	let {
		state: picker,
		mode,
		horizontal = false,
		inline = false,
		hour12,
		minuteStep = 1,
		min,
		max,
		locale,
		isTimeEnabled,
		disabled = false,
		invalidTimeMessage,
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
		toggle,
		onchange,
		...attributes
	}: TimePickerPanelProps = $props()

	let element = $state<HTMLDivElement>()

	let periods = $derived(getDayPeriodLabels(locale))
	let am = $derived(amLabel ?? periods[0])
	let pm = $derived(pmLabel ?? periods[1])

	let step = $derived(stepOf(minuteStep))
	let lastMinute = $derived(Math.floor((MINUTES_IN_HOUR - 1) / step) * step)

	// Bounds can put a whole half of the day out of reach, and then that half cannot be chosen.
	let amReachable = $derived([...Array(12).keys()].some((hour) => picker.hourReachable(hour)))
	let pmReachable = $derived([...Array(12).keys()].some((hour) => picker.hourReachable(hour + 12)))

	/** The hour of the day for a number on a 12 hour scroll field, in the half of the day shown. */
	const dayHour = (shown: number) => (hour12 ? (shown % 12) + (picker.isPm ? 12 : 0) : shown)

	const select = (minutes: number) => {
		picker.set(minutes)
		onchange?.()
	}

	const focusDial = async () => {
		await tick()
		element?.querySelector<HTMLElement>('.np-clock-dial-option[tabindex="0"]')?.focus()
	}

	// The hour field takes the focus first in every mode.
	const FIRST_FOCUS: Record<TimePickerMode, string> = {
		input: '.np-time-input input',
		scroll: '.np-time-scroll',
		dial: '.np-time-field',
	}

	export const focusFirst = async () => {
		await tick()
		element?.querySelector<HTMLElement>(FIRST_FOCUS[mode])?.focus()
	}

	// The dial comes in on a switch to it, not when the picker opens on it.
	let entering = $state(false)
	let cancelEntering: (() => void) | undefined

	/**
	 * Runs `apply`, which changes `mode`, with the panel morphing to its new size and the dial coming
	 * in, then focuses the hour.
	 */
	export const switchMode = (apply: () => void) => {
		cancelEntering?.()
		morphSize(
			element,
			() =>
				flushSync(() => {
					apply()
					entering = mode === 'dial'
				}),
			'--np-motion-expressive-default-spatial',
		)
		cancelEntering = afterTwoFrames(() => (entering = false))
		return focusFirst()
	}
</script>

<div
	{...attributes}
	bind:this={element}
	class={[
		'np-time-picker',
		horizontal && 'np-horizontal',
		inline && 'np-inline',
		entering && 'np-time-picker-entering',
		attributes.class,
	]}
>
	<div class="np-time-picker-body">
		<div class="np-time-picker-fields">
			<div class="np-time-picker-time">
				{#if mode === 'input'}
					<TimeInputs
						value={picker.minutes}
						{hour12}
						{locale}
						{disabled}
						{hourLabel}
						{minuteLabel}
						{invalidTimeMessage}
						onselect={select}
					/>
				{:else if mode === 'scroll'}
					<ScrollField
						class="np-time-scroll"
						aria-label={hourLabel}
						value={hour12 ? picker.hour % 12 || 12 : picker.hour}
						min={hour12 ? 1 : 0}
						max={hour12 ? 12 : 23}
						loop
						size="s"
						{disabled}
						format={(shown) => formatTwoDigits(shown, locale)}
						isValueEnabled={(shown) => picker.hourReachable(dayHour(shown))}
						onchange={(shown) => {
							picker.setHour(dayHour(shown))
							onchange?.()
						}}
					/>
					<div class="np-time-separator" aria-hidden="true">:</div>
					<ScrollField
						class="np-time-scroll"
						aria-label={minuteLabel}
						value={picker.minute}
						min={0}
						max={lastMinute}
						{step}
						loop
						size="s"
						{disabled}
						format={(shown) => formatTwoDigits(shown, locale)}
						isValueEnabled={(shown) => picker.reachable(picker.hour * MINUTES_IN_HOUR + shown)}
						onchange={(shown) => {
							picker.setMinute(shown)
							onchange?.()
						}}
					/>
				{:else}
					<TimeSelectors
						value={picker.minutes}
						selection={picker.selection}
						{hour12}
						{locale}
						{disabled}
						{hourLabel}
						{minuteLabel}
						onselect={(next, keyboard) => {
							picker.selection = next
							// Enter or Space on a field hands the keyboard on to the dial, as the spec asks.
							if (keyboard) focusDial()
						}}
					/>
				{/if}
			</div>

			{#if hour12 || toggle}
				<div class="np-time-picker-side">
					{#if hour12}
						<PeriodSelector
							isPm={picker.isPm}
							orientation={horizontal ? 'horizontal' : 'vertical'}
							compact={inline || horizontal}
							{disabled}
							amDisabled={!amReachable}
							pmDisabled={!pmReachable}
							label={dayPeriodLabel}
							amLabel={am}
							pmLabel={pm}
							onselect={(isPm) => {
								picker.setPm(isPm)
								onchange?.()
							}}
						/>
					{/if}
					{@render toggle?.()}
				</div>
			{/if}
		</div>

		{#if mode === 'dial'}
			<ClockDial
				class="np-time-picker-dial"
				value={picker.minutes}
				selection={picker.selection}
				{hour12}
				{minuteStep}
				{min}
				{max}
				{locale}
				{disabled}
				{isTimeEnabled}
				{selectHourLabel}
				{selectMinuteLabel}
				{hourOptionLabel}
				{minuteOptionLabel}
				onselect={select}
				onselectionend={(source) => {
					// Choosing an hour, by pointer or with Enter, moves on to the minute. The arrow keys
					// only move through the hours, so a keyboard user can still look around first.
					if (picker.selection !== 'hour') return
					picker.selection = 'minute'
					if (source === 'keyboard') focusDial()
				}}
			/>
		{/if}
	</div>

	{#if issues?.length}
		<div class="np-time-picker-issues" role="alert">
			{#each issues as issue (issue.message)}
				<p>{issue.message}</p>
			{/each}
		</div>
	{/if}
</div>

<style>
	/*
	 * Sizes from the expressive measurement images: fields 100dp wide with a 16dp separator, the day
	 * period 8dp beside them. In a modal the fields are 120dp tall and the buttons 56dp. Inline the
	 * fields are at least 140dp tall and the buttons 40dp, with the mode toggle under them.
	 */
	.np-time-picker {
		--_time-field-height: 7.5rem;
		--np-scroll-field-container-height: var(--_time-field-height);
		--np-scroll-field-min-height: var(--_time-field-height);
		display: flex;
		flex-direction: column;
		color: var(--np-color-on-surface);
	}

	.np-time-picker.np-inline {
		--_time-field-height: 8.75rem;
		/* md.comp.time-pickers.inline.scroll-field.items.gap */
		--np-scroll-field-items-gap: 1.5rem;
	}

	.np-time-picker-body {
		display: flex;
		flex-direction: column;
		/* 12dp between the fields and the dial. */
		gap: 0.75rem;
	}

	.np-time-picker-fields {
		display: flex;
		align-items: flex-start;
		gap: 0.5rem;
	}

	.np-time-picker-time {
		display: flex;
		flex: 1;
		min-width: 0;
	}

	/* The fields share the room the day period leaves, never narrower than 100dp or a theme's width. */
	.np-time-picker-time :global(:is(.np-time-field, .np-time-scroll)) {
		--_basis: var(--np-time-picker-time-selector-container-width, 6.25rem);
		flex: 1 1 var(--_basis);
		min-width: var(--_basis);
	}

	.np-time-picker-time :global(:is(.np-time-selectors, .np-time-inputs)) {
		flex: 1;
	}

	.np-time-picker-side {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
	}

	/* Inline the mode toggle sits at the bottom of the column, also without the day period. */
	.np-time-picker.np-inline .np-time-picker-side {
		align-self: stretch;
	}

	.np-time-picker.np-inline .np-time-picker-side > :global(.np-time-picker-mode-toggle) {
		margin-top: auto;
	}

	.np-time-picker :global(.np-time-picker-dial) {
		align-self: center;
	}

	.np-time-picker-entering :global(.np-time-picker-dial) {
		transform: scale(0.8);
		opacity: 0;
		transition: none;
	}

	@media (prefers-reduced-motion: no-preference) {
		.np-time-picker :global(.np-time-picker-dial) {
			transition:
				transform var(--np-motion-expressive-default-spatial),
				opacity var(--np-motion-expressive-default-effects);
		}
	}

	.np-time-picker-issues {
		margin-top: 0.75rem;
		font-size: 0.75rem;
		line-height: 1rem;
		color: var(--np-color-error);
	}

	.np-time-picker-issues p {
		margin: 0;
	}

	/*
	 * The wide dial layout: the fields and the day period sit centred beside the dial, as in the
	 * measurement image.
	 */
	.np-time-picker.np-horizontal .np-time-picker-body {
		flex-direction: row;
		align-items: center;
		/* 52dp between the fields and the dial. */
		gap: 3.25rem;
	}

	.np-time-picker.np-horizontal .np-time-picker-fields {
		flex-direction: column;
		align-items: stretch;
		/* 16dp under the time fields. */
		gap: 1rem;
	}

	.np-time-picker.np-horizontal .np-time-picker-side {
		align-items: stretch;
	}
</style>
