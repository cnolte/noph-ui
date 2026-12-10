<script lang="ts">
	import '#lib/internal/focus-ring.css'
	import Ripple from '#lib/ripple/Ripple.svelte'
	import type { PeriodSelectorProps } from './internalTypes.js'

	let {
		isPm,
		orientation = 'vertical',
		compact = false,
		disabled = false,
		amDisabled = false,
		pmDisabled = false,
		label,
		amLabel,
		pmLabel,
		onselect,
		...attributes
	}: PeriodSelectorProps = $props()

	let periods = $derived([
		{ pm: false, text: amLabel, unreachable: amDisabled },
		{ pm: true, text: pmLabel, unreachable: pmDisabled },
	])
	let tabStop = $derived((isPm ? pmDisabled : amDisabled) ? !isPm : isPm)

	const handleKeydown = (event: KeyboardEvent & { currentTarget: HTMLDivElement }) => {
		if (disabled) return
		const { key } = event
		let pm: boolean
		if (key === 'ArrowUp' || key === 'ArrowDown') {
			pm = key === 'ArrowDown'
		} else if (key === 'ArrowLeft' || key === 'ArrowRight') {
			const rtl = getComputedStyle(event.currentTarget).direction === 'rtl'
			pm = (key === 'ArrowRight') !== rtl
		} else {
			return
		}
		event.preventDefault()
		if ((pm ? pmDisabled : amDisabled) || pm === isPm) return
		onselect?.(pm)
		event.currentTarget.querySelector<HTMLElement>(`[data-pm="${pm}"]`)?.focus()
	}
</script>

<div
	{...attributes}
	role="radiogroup"
	aria-label={label}
	aria-disabled={disabled || undefined}
	class={['np-period-selector', orientation, compact && 'compact', attributes.class]}
	onkeydown={handleKeydown}
>
	{#each periods as period (period.pm)}
		<button
			type="button"
			role="radio"
			data-pm={period.pm}
			tabindex={tabStop === period.pm ? 0 : -1}
			disabled={disabled || period.unreachable}
			aria-checked={isPm === period.pm}
			class={['np-period-option', 'np-focus-ring', isPm === period.pm && 'selected']}
			onclick={() => onselect?.(period.pm)}
		>
			{period.text}
			{#if !disabled && !period.unreachable}
				<Ripple />
			{/if}
		</button>
	{/each}
</div>

<style>
	/* 56dp buttons in a modal, from the measurement images. */
	.np-period-selector {
		--_size: 3.5rem;
		--_selected-shape: var(--np-shape-corner-large);
		--_pressed-shape: var(--np-shape-corner-medium);
		display: flex;
		flex: none;
		gap: var(--np-time-picker-period-selector-gap, 0.5rem);
	}

	/* 40dp buttons inline and in the wide dial layout, shaped like a small button. */
	.np-period-selector.compact {
		--_size: 2.5rem;
		--_selected-shape: var(--np-shape-corner-medium);
		--_pressed-shape: var(--np-shape-corner-small);
	}

	.np-period-selector.vertical {
		flex-direction: column;
	}

	.np-period-selector.horizontal {
		flex-direction: row;
		gap: var(--np-time-picker-period-selector-gap, 1rem);
	}

	/*
	 * Round is half the height, as in Button and IconButton, not the 9999px of corner full. A transition
	 * from 9999px stays round until its very end and then snaps, and an easing that overshoots carries
	 * it below zero, which shows as a square corner for a moment.
	 */
	.np-period-option {
		--_height: var(--np-time-picker-period-selector-height, var(--_size));
		font: inherit;
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: var(--np-time-picker-period-selector-width, var(--_size));
		height: var(--_height);
		margin: 0;
		padding: 0;
		border: 0;
		min-width: 0;
		overflow: hidden;
		cursor: pointer;
		-webkit-tap-highlight-color: transparent;
		border-radius: var(
			--np-time-picker-period-selector-unselected-container-shape,
			calc(var(--_height) / 2)
		);
		background-color: var(
			--np-time-picker-period-selector-unselected-container-color,
			var(--np-color-surface-container-lowest)
		);
		/* Title medium, emphasized once selected. */
		font-size: 1rem;
		line-height: 1.5rem;
		letter-spacing: 0.009375rem;
		font-weight: 500;
		color: var(
			--np-time-picker-period-selector-unselected-label-color,
			var(--np-color-on-surface-variant)
		);
	}

	.np-period-option.selected {
		font-weight: 600;
		border-radius: var(
			--np-time-picker-period-selector-selected-container-shape,
			var(--_selected-shape)
		);
		background-color: var(
			--np-time-picker-period-selector-selected-container-color,
			var(--np-color-primary-container)
		);
		color: var(
			--np-time-picker-period-selector-selected-label-color,
			var(--np-color-on-primary-container)
		);
		--np-ripple-hover-color: var(
			--np-time-picker-period-selector-selected-label-color,
			var(--np-color-on-primary-container)
		);
		--np-ripple-pressed-color: var(
			--np-time-picker-period-selector-selected-label-color,
			var(--np-color-on-primary-container)
		);
	}

	/* Side by side the buttons share the width of the column. */
	.np-period-selector.horizontal .np-period-option {
		flex: 1;
	}

	.np-period-option:disabled {
		cursor: default;
		color: color-mix(in srgb, var(--np-color-on-surface) 38%, transparent);
	}

	/* The same shape morph as Button and IconButton: on press, and only with motion. */
	@media (prefers-reduced-motion: no-preference) {
		.np-period-option {
			transition:
				border-radius var(--np-motion-expressive-default-effects),
				background-color var(--np-motion-expressive-default-effects),
				color var(--np-motion-expressive-default-effects);
		}

		.np-period-option:active:not(:disabled) {
			border-radius: var(
				--np-time-picker-period-selector-pressed-container-shape,
				var(--_pressed-shape)
			);
		}
	}

	@media (forced-colors: active) {
		.np-period-option {
			border: 1px solid CanvasText;
		}

		.np-period-option.selected {
			background-color: Highlight;
			color: HighlightText;
		}

		.np-period-option:disabled {
			color: GrayText;
		}
	}
</style>
