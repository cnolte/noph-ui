<script lang="ts">
	import '#lib/internal/focus-ring.css'
	import './timeField.css'
	import { formatTwoDigits, MINUTES_IN_HOUR } from '#lib/date-picker/timeUtils.js'
	import Ripple from '#lib/ripple/Ripple.svelte'
	import type { TimeSelectorsProps } from './internalTypes.js'

	let {
		value,
		selection,
		hour12,
		locale,
		disabled = false,
		hourLabel,
		minuteLabel,
		onselect,
		...attributes
	}: TimeSelectorsProps = $props()

	let hour = $derived(Math.floor(value / MINUTES_IN_HOUR))
	let minute = $derived(value % MINUTES_IN_HOUR)
	let hourText = $derived(formatTwoDigits(hour12 ? hour % 12 || 12 : hour, locale))
	let minuteText = $derived(formatTwoDigits(minute, locale))

	let fields = $derived([
		{ key: 'hour' as const, text: hourText, label: hourLabel },
		{ key: 'minute' as const, text: minuteText, label: minuteLabel },
	])
</script>

<div {...attributes} class={['np-time-selectors', attributes.class]}>
	{#each fields as field, index (field.key)}
		{#if index > 0}
			<div class="np-time-separator" aria-hidden="true">:</div>
		{/if}
		<!-- The spec gives the fields of a dial picker the toggle role: one is on, the dial edits it. -->
		<button
			type="button"
			{disabled}
			aria-pressed={selection === field.key}
			aria-label="{field.label}, {field.text}"
			class={['np-time-field', 'np-focus-ring', selection === field.key && 'selected']}
			onclick={(event) => onselect?.(field.key, event.detail === 0)}
		>
			<span aria-hidden="true">{field.text}</span>
			{#if !disabled}
				<Ripple />
			{/if}
		</button>
	{/each}
</div>

<style>
	.np-time-selectors {
		display: flex;
		align-items: stretch;
	}

	/* Only the family: size, line height and weight come from timeField.css. */
	.np-time-field {
		font-family: inherit;
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		margin: 0;
		padding: 0;
		cursor: pointer;
		overflow: hidden;
		-webkit-tap-highlight-color: transparent;
		font-variant-numeric: tabular-nums;
	}

	.np-time-field:disabled {
		cursor: default;
		color: color-mix(in srgb, var(--np-color-on-surface) 38%, transparent);
	}
</style>
