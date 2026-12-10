<script lang="ts">
	import '#lib/internal/focus-ring.css'
	import { reducedMotion } from '#lib/media.js'
	import { onDestroy, tick, untrack } from 'svelte'
	import type { ScrollFieldProps } from './types.js'

	let {
		value = $bindable(),
		min = 0,
		max,
		step = 1,
		loop = false,
		size,
		format = (input: number) => `${input}`,
		isValueEnabled,
		disabled = false,
		name,
		form,
		element = $bindable(),
		onchange,
		onkeydown,
		onwheel,
		...attributes
	}: ScrollFieldProps = $props()

	const OVERSCAN = 3
	const LOOP_ROWS = 3000
	const SETTLE_DELAY = 150
	const WHEEL_PAUSE = 100
	const WHEEL_EASE = 0.3

	let positive = $derived(Math.abs(step) || 1)
	let count = $derived(Math.max(1, Math.floor((max - min) / positive) + 1))
	let copies = $derived(loop ? Math.max(3, Math.ceil(LOOP_ROWS / count)) | 1 : 1)
	let rows = $derived(count * copies)
	let middleCopy = $derived(Math.floor(copies / 2))

	const valueAt = (row: number) => min + (((row % count) + count) % count) * positive
	const positionOf = (input: number) =>
		Math.min(count - 1, Math.max(0, Math.round((input - min) / positive)))
	const enabled = (input: number) => isValueEnabled?.(input) ?? true

	let current = $derived(value ?? min)
	let longest = $derived.by(() => {
		let text = ''
		const stride = Math.max(1, Math.floor(count / 200))
		for (let position = 0; position < count; position += stride) {
			const label = format(min + position * positive)
			if (label.length > text.length) text = label
		}
		const last = format(max)
		return last.length > text.length ? last : text
	})
	let resolvedSize = $derived(
		size ?? (longest.length <= 2 ? 's' : longest.length === 3 ? 'm' : 'l'),
	)

	let viewportHeight = $state(0)
	let rowHeight = $state(0)
	let scrollTop = $state(0)
	let dragging = $state(false)
	let target = $state<number>()
	let jumpRow = $state<number>()
	let copyShift = $state(0)

	let pad = $derived(Math.max(0, (viewportHeight - rowHeight) / 2))
	let centreRow = $derived(rowHeight ? Math.round(scrollTop / rowHeight) : 0)
	let firstRow = $derived(
		rowHeight ? Math.max(0, Math.floor((scrollTop - pad) / rowHeight) - OVERSCAN) : 0,
	)
	let lastRow = $derived(
		rowHeight
			? Math.min(rows - 1, Math.ceil((scrollTop + viewportHeight - pad) / rowHeight) + OVERSCAN)
			: Math.min(rows - 1, OVERSCAN),
	)
	let visible = $derived.by(() => {
		const drawn: number[] = []
		for (let row = firstRow; row <= lastRow; row += 1) drawn.push(row)
		if (target !== undefined) {
			for (let row = target - 1; row <= target + 1; row += 1) {
				if (row >= 0 && row < rows && !drawn.includes(row)) drawn.push(row)
			}
		}
		return drawn.sort((a, b) => a - b)
	})

	/** The row of `input` closest to `near`, so a looping field takes the short way round. */
	const rowOf = (input: number, near: number) => {
		const position = positionOf(input)
		if (!loop) return position
		const copy = Math.round((near - position) / count)
		return Math.min(copies - 1, Math.max(0, copy)) * count + position
	}

	let pending = false

	let wheeling = $state(false)
	let wheelGoal: number | undefined
	let wheelFrom = 0
	let wheelDirection = 0
	let wheelLanding = false
	let wheelFrame = 0
	let wheelTimer: ReturnType<typeof setTimeout> | undefined

	const stopWheel = () => {
		cancelAnimationFrame(wheelFrame)
		clearTimeout(wheelTimer)
		wheelFrame = 0
		wheelGoal = undefined
		wheelLanding = false
		wheeling = false
	}

	const scrollToRow = async (row: number, smooth: boolean) => {
		if (!element || !rowHeight) return
		const instant = !smooth || reducedMotion.current
		target = row
		jumpRow = instant ? row : undefined
		pending = true
		await tick()
		if (target !== row) return
		pending = false
		jumpRow = undefined
		if (!element) return
		element.scrollTo({ top: row * rowHeight, behavior: instant ? 'instant' : 'smooth' })
		if (instant) scrollTop = element.scrollTop
	}

	const restingRow = () => (element && rowHeight ? Math.round(element.scrollTop / rowHeight) : 0)

	const recentre = async (row: number) => {
		if (!element) return
		const back = Math.floor(row / count) - middleCopy
		element.style.scrollSnapType = 'none'
		element.scrollTo({ top: (row - back * count) * rowHeight, behavior: 'instant' })
		copyShift += back
		scrollTop = element.scrollTop
		await tick()
		element?.style.removeProperty('scroll-snap-type')
	}

	const commit = (next: number) => {
		if (next === value) return
		value = next
		onchange?.(next)
	}

	const goTo = (row: number) => {
		stopWheel()
		scrollToRow(row, true)
		commit(valueAt(row))
	}

	const nearestEnabled = (row: number) => {
		for (let distance = 0; distance < count; distance += 1) {
			for (const candidate of [row + distance, row - distance]) {
				if (candidate < 0 || candidate >= rows) continue
				if (enabled(valueAt(candidate))) return candidate
			}
		}
		return row
	}

	const stepFrom = (from: number, delta: number) => {
		const direction = Math.sign(delta)
		let row = from
		let remaining = Math.abs(delta)
		for (let tries = 0; remaining > 0 && tries < count; tries += 1) {
			const next = row + direction
			if (next < 0 || next >= rows) break
			row = next
			if (enabled(valueAt(row))) remaining -= 1
		}
		return enabled(valueAt(row)) ? row : from
	}

	let settleTimer: ReturnType<typeof setTimeout> | undefined

	const settle = () => {
		clearTimeout(settleTimer)
		if (!element || !rowHeight || dragging || pending || wheeling) return
		target = undefined
		const row = restingRow()
		const reachable = nearestEnabled(row)
		if (reachable !== row) {
			scrollToRow(reachable, true)
			return
		}
		const settled = current >= min && current <= max && positionOf(current) === row % count
		if (!settled) commit(valueAt(row))
		if (loop && Math.floor(row / count) !== middleCopy) recentre(row)
	}

	const handleScroll = () => {
		if (!element) return
		scrollTop = element.scrollTop
		clearTimeout(settleTimer)
		settleTimer = setTimeout(settle, SETTLE_DELAY)
		if (target !== undefined || !rowHeight) return
		const next = valueAt(centreRow)
		if (next !== value && enabled(next)) commit(next)
	}

	let placed = false

	$effect(() => {
		const wanted = current
		if (!rowHeight || !viewportHeight || !element) return
		const near = restingRow()
		const going = untrack(() => target)
		if (placed) {
			if (valueAt(near) === wanted) return
			if (going !== undefined && valueAt(going) === wanted) return
		}
		const row = rowOf(wanted, placed ? near : middleCopy * count)
		placed = true
		scrollToRow(row, false)
	})

	const move = (delta: number) => {
		const from = target ?? restingRow()
		const row = stepFrom(from, delta)
		if (row !== from) goTo(row)
	}

	const moveTo = (input: number) => goTo(nearestEnabled(rowOf(input, target ?? centreRow)))

	const handleKeydown = (event: KeyboardEvent & { currentTarget: HTMLDivElement }) => {
		onkeydown?.(event)
		if (event.defaultPrevented || disabled) return
		// Up and down go to the value above and below, the way the list reads, as the spec asks.
		const keys: Record<string, () => void> = {
			ArrowUp: () => move(-1),
			ArrowDown: () => move(1),
			PageUp: () => move(-5),
			PageDown: () => move(5),
			Home: () => moveTo(min),
			End: () => moveTo(max),
		}
		const action = keys[event.key]
		if (!action) return
		event.preventDefault()
		action()
	}

	/** Moves the list a frame closer to where the wheel is taking it. */
	const wheelStep = () => {
		wheelFrame = 0
		if (!element || wheelGoal === undefined) return
		const from = element.scrollTop
		const gap = wheelGoal - from
		if (!reducedMotion.current && Math.abs(gap) >= 1) {
			element.scrollTop = from + gap * WHEEL_EASE
			// A browser that keeps whole pixels only may not move for a small part of a gap.
			if (element.scrollTop !== from) {
				wheelFrame = requestAnimationFrame(wheelStep)
				return
			}
		}
		element.scrollTop = wheelGoal
		if (!wheelLanding) return
		stopWheel()
		settle()
	}

	const wheelTo = (top: number) => {
		if (!element) return
		wheelGoal = Math.min(element.scrollHeight - element.clientHeight, Math.max(0, top))
		wheelFrame ||= requestAnimationFrame(wheelStep)
	}

	/** Once the wheel stops, the list rolls to the nearest value. */
	const landWheel = () => {
		if (wheelGoal === undefined) return
		const row = Math.min(rows - 1, Math.max(0, Math.round(wheelGoal / rowHeight)))
		// A slow notch of a mouse wheel scrolls only a few pixels. It still asks for the next value.
		const landing = row === wheelFrom ? stepFrom(wheelFrom, wheelDirection) : nearestEnabled(row)
		wheelFrom = landing
		wheelLanding = true
		wheelTo(landing * rowHeight)
	}

	const handleWheel = (event: WheelEvent & { currentTarget: HTMLDivElement }) => {
		onwheel?.(event)
		if (event.defaultPrevented || disabled || dragging || event.ctrlKey || !rowHeight) return
		if (!element || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return
		event.preventDefault()
		if (wheelGoal === undefined) {
			// Takes over from a scroll the field started itself, from the row that scroll was going to.
			wheelFrom = target ?? restingRow()
			wheelGoal = wheelFrom * rowHeight
			target = undefined
			pending = false
		}
		wheeling = true
		wheelLanding = false
		wheelDirection = Math.sign(event.deltaY)
		// Firefox counts a notch of the wheel as three lines, which comes to about one row.
		const unit = [1, rowHeight / 3, viewportHeight][event.deltaMode] ?? 1
		wheelTo(wheelGoal + event.deltaY * unit)
		clearTimeout(wheelTimer)
		wheelTimer = setTimeout(landWheel, WHEEL_PAUSE)
	}

	// A mouse cannot swipe, so it drags the list instead. Touch and pens scroll on their own.
	// `dragging` turns on once the pointer has moved far enough to count as a drag.
	let drag: { id: number; y: number; top: number } | undefined
	// The click that follows a drag lands on whatever row is under the pointer. It is no choice.
	let justDragged = false

	const handlePointerdown = (event: PointerEvent) => {
		stopWheel()
		if (disabled || event.pointerType !== 'mouse' || event.button !== 0 || !element) return
		drag = { id: event.pointerId, y: event.clientY, top: element.scrollTop }
	}

	const handlePointermove = (event: PointerEvent) => {
		if (!drag || drag.id !== event.pointerId || !element) return
		const distance = event.clientY - drag.y
		if (!dragging) {
			if (Math.abs(distance) < 4) return
			dragging = true
			element.setPointerCapture(event.pointerId)
		}
		element.scrollTop = drag.top - distance
	}

	const endDrag = async (event: PointerEvent) => {
		if (!drag || drag.id !== event.pointerId) return
		drag = undefined
		if (!dragging || !element) return
		if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId)
		justDragged = true
		setTimeout(() => (justDragged = false))
		dragging = false
		await tick()
		scrollToRow(nearestEnabled(restingRow()), true)
	}

	const handleRowClick = (row: number) => {
		if (disabled || dragging || justDragged || !enabled(valueAt(row))) return
		element?.focus({ preventScroll: true })
		goTo(row)
	}

	onDestroy(() => {
		clearTimeout(settleTimer)
		clearTimeout(wheelTimer)
		// Runs on the server too, which has no frames to cancel.
		if (wheelFrame) cancelAnimationFrame(wheelFrame)
	})
</script>

<div
	tabindex={disabled ? -1 : 0}
	{...attributes}
	bind:this={element}
	bind:clientHeight={viewportHeight}
	role="spinbutton"
	aria-valuenow={current}
	aria-valuemin={min}
	aria-valuemax={max}
	aria-valuetext={format(current)}
	aria-disabled={disabled || undefined}
	class={[
		'np-scroll-field',
		`np-scroll-field-${resolvedSize}`,
		'np-focus-ring',
		dragging && 'np-dragging',
		wheeling && 'np-wheeling',
		disabled && 'np-disabled',
		attributes.class,
	]}
	onscroll={handleScroll}
	onscrollend={settle}
	onkeydown={handleKeydown}
	onwheel={handleWheel}
	onpointerdown={handlePointerdown}
	onpointermove={handlePointermove}
	onpointerup={endDrag}
	onpointercancel={endDrag}
>
	<div class="np-scroll-field-probe" aria-hidden="true" bind:clientHeight={rowHeight}></div>
	<div class="np-scroll-field-sizer" aria-hidden="true">{longest}</div>
	<div
		class="np-scroll-field-track"
		aria-hidden="true"
		style:height="{rows * rowHeight + pad * 2}px"
	>
		{#each visible as row (row + copyShift * count)}
			{let rowValue = $derived(valueAt(row))}
			<!-- Its own derived, so moving the centre does not ask `isValueEnabled` again for every row. -->
			{let unreachable = $derived(!enabled(rowValue))}
			<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
			<div
				class={[
					'np-scroll-field-value',
					row === (jumpRow ?? centreRow) && 'np-active',
					unreachable && 'np-unreachable',
				]}
				style:translate="0 {pad + row * rowHeight}px"
				onclick={() => handleRowClick(row)}
			>
				{format(rowValue)}
			</div>
		{/each}
	</div>
</div>

{#if name}
	<input type="hidden" {name} {form} {disabled} value={current} />
{/if}

<style>
	/*
	 * Values from the scroll field tokens. The gap between items lies between the digits, as the spec
	 * images measure it: half the cap height of display large (about 20dp), the gap, and half the cap
	 * height of display medium (about 16dp). That is 52dp from centre to centre with the 16dp gap.
	 */
	.np-scroll-field {
		--_row: var(
			--np-scroll-field-row-height,
			calc(2.266rem + var(--np-scroll-field-items-gap, 1rem))
		);
		--_padding: 1rem;
		position: relative;
		box-sizing: border-box;
		display: inline-block;
		vertical-align: top;
		height: var(--np-scroll-field-container-height, 12.5rem);
		min-height: var(--np-scroll-field-min-height, 7.5rem);
		overflow-x: hidden;
		overflow-y: auto;
		overscroll-behavior: contain;
		scroll-snap-type: y mandatory;
		scrollbar-width: none;
		touch-action: pan-y;
		-webkit-tap-highlight-color: transparent;
		border-radius: var(--np-scroll-field-container-shape, var(--np-shape-corner-large));
		background-color: var(
			--np-scroll-field-container-color,
			var(--np-color-surface-container-lowest)
		);
		color: var(--np-scroll-field-selected-label-color, var(--np-color-on-surface));
		font-variant-numeric: tabular-nums;
		cursor: grab;
	}

	.np-scroll-field::-webkit-scrollbar {
		display: none;
	}

	.np-scroll-field-s {
		min-width: 6.25rem;
	}

	.np-scroll-field-m {
		min-width: 7.5rem;
	}

	.np-scroll-field-l {
		--_padding: 1.5rem;
		min-width: 11.625rem;
	}

	.np-scroll-field:is(:hover, :focus-visible):not(.np-disabled) {
		background-image: linear-gradient(var(--_state), var(--_state));
		background-attachment: local;
	}

	.np-scroll-field:hover:not(.np-disabled) {
		--_state: color-mix(in srgb, var(--np-color-on-surface) 8%, transparent);
	}

	.np-scroll-field:focus-visible:not(.np-disabled) {
		--_state: color-mix(in srgb, var(--np-color-on-surface) 10%, transparent);
	}

	.np-scroll-field:is(.np-dragging, .np-wheeling) {
		scroll-snap-type: none;
	}

	.np-scroll-field.np-dragging {
		cursor: grabbing;
	}

	.np-scroll-field.np-disabled {
		cursor: default;
		overflow-y: hidden;
		background-color: color-mix(
			in srgb,
			var(--np-scroll-field-container-color, var(--np-color-surface-container-lowest)) 38%,
			transparent
		);
		color: color-mix(in srgb, var(--np-color-on-surface) 38%, transparent);
	}

	.np-scroll-field-probe {
		position: absolute;
		visibility: hidden;
		height: var(--_row);
	}

	/* Gives the field the width of its longest value in the active size, like a field hugging its text. */
	.np-scroll-field-sizer {
		height: 0;
		overflow: hidden;
		padding-inline: var(--_padding);
		visibility: hidden;
		white-space: nowrap;
		font-size: var(--np-scroll-field-selected-label-size, 3.5625rem);
		font-weight: 500;
		letter-spacing: -0.015625rem;
		line-height: 0;
	}

	.np-scroll-field-track {
		position: relative;
	}

	.np-scroll-field-value {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		height: var(--_row);
		white-space: nowrap;
		scroll-snap-align: center;
		cursor: pointer;
		user-select: none;
		/* Emphasized display large, and a neighbour scaled down to display medium (45 of 57). */
		font-size: var(--np-scroll-field-selected-label-size, 3.5625rem);
		line-height: var(--np-scroll-field-selected-label-line-height, 4rem);
		letter-spacing: -0.015625rem;
		font-weight: 400;
		color: var(--np-scroll-field-unselected-label-color, var(--np-color-outline));
		scale: var(--np-scroll-field-unselected-label-scale, 0.79);
	}

	.np-scroll-field-value.np-active {
		color: inherit;
		font-weight: 500;
		scale: 1;
	}

	.np-scroll-field-value.np-unreachable {
		cursor: default;
		color: color-mix(in srgb, var(--np-color-on-surface) 38%, transparent);
	}

	.np-scroll-field.np-disabled .np-scroll-field-value {
		cursor: default;
		color: inherit;
	}

	/*
	 * Safari draws a value on a layer of its own while its scale changes and drops the layer once the
	 * transition ends. The number is then drawn again in the field, a fraction of a pixel off, and
	 * jumps sideways. Keeping the layer for good draws it the same way before, during and after.
	 * https://bugs.webkit.org/show_bug.cgi?id=244406
	 */
	@media (prefers-reduced-motion: no-preference) {
		.np-scroll-field-value {
			will-change: scale;
			transition:
				scale var(--np-motion-expressive-fast-spatial),
				color var(--np-motion-expressive-fast-effects);
		}
	}

	@media (forced-colors: active) {
		.np-scroll-field {
			border: 1px solid CanvasText;
		}

		.np-scroll-field-value.np-unreachable,
		.np-scroll-field.np-disabled {
			color: GrayText;
		}
	}
</style>
