<script lang="ts">
	import '#lib/internal/focus-ring.css'
	import { afterTwoFrames, morphSize } from '#lib/animation.js'
	import Button from '#lib/button/Button.svelte'
	import IconButton from '#lib/button/IconButton.svelte'
	import Dialog from '#lib/dialog/Dialog.svelte'
	import Divider from '#lib/divider/Divider.svelte'
	import { ExitVisibility } from './exitVisibility.svelte.js'
	import ArrowDropDownIcon from '#lib/icons/ArrowDropDownIcon.svelte'
	import CalendarToday from '#lib/icons/CalendarToday.svelte'
	import ChevronLeftIcon from '#lib/icons/ChevronLeftIcon.svelte'
	import ChevronRightIcon from '#lib/icons/ChevronRightIcon.svelte'
	import EditCalendarIcon from '#lib/icons/EditCalendarIcon.svelte'
	import Ripple from '#lib/ripple/Ripple.svelte'
	import TextField from '#lib/text-field/TextField.svelte'
	import Tooltip from '#lib/tooltip/Tooltip.svelte'
	import { flushSync, tick } from 'svelte'
	import Calendar from './Calendar.svelte'
	import YearGrid from './YearGrid.svelte'
	import { DEFAULT_SHORTCUT_LABELS, pickerShortcut, withShortcut } from './shortcuts.js'
	import {
		addMonths,
		clampMonthInYear,
		isMonthWithin,
		DEFAULT_YEAR_RANGE,
		formatDate,
		formatDateHeadline,
		formatMonthYear,
		getDatePattern,
		getFirstDayOfWeek,
		isWithin,
		parseDateInput,
		parseISODate,
		startOfMonth,
		toISODate,
		today as getToday,
	} from './dateUtils.js'
	import type { DatePickerDialogProps, DatePickerMode, ISODate } from './types.js'

	let {
		value = $bindable(),
		displayMonth = $bindable(),
		open = $bindable(false),
		element = $bindable(),
		locale,
		firstDayOfWeek,
		min,
		max,
		yearRange = DEFAULT_YEAR_RANGE,
		isDateEnabled,
		adjacentMonthDays = false,
		title = 'Select date',
		headline,
		label = 'Date',
		supportingText,
		issues,
		name,
		form,
		mode = $bindable<DatePickerMode>('calendar'),
		modeToggle = true,
		cancelLabel = 'Cancel',
		confirmLabel = 'OK',
		nextMonthLabel = 'Next month',
		previousMonthLabel = 'Previous month',
		selectYearLabel = 'Select year',
		shortcutLabels,
		calendarModeLabel = 'Switch to calendar mode',
		inputModeLabel = 'Switch to text input mode',
		selectedDateLabel = 'selected',
		onchange,
		onconfirm,
		oncancel,
		...attributes
	}: DatePickerDialogProps = $props()

	const uid = $props.id()

	let yearPickerVisible = $state(false)
	let pending = $state<ISODate | undefined>(undefined)
	let focusedDay = $state<Date | undefined>(undefined)
	let text = $state('')
	let inputInvalid = $state(false)

	let confirming = false
	let monthBeforeOpen: ISODate | undefined

	const exit = new ExitVisibility()

	let todayValue = $derived(getToday())
	let week = $derived(firstDayOfWeek ?? getFirstDayOfWeek(locale))
	let minDate = $derived(parseISODate(min))
	let maxDate = $derived(parseISODate(max))
	let pendingDate = $derived(parseISODate(pending))
	let pattern = $derived(getDatePattern(locale))
	let monthDate = $derived(
		parseISODate(displayMonth) ?? startOfMonth(pendingDate ?? parseISODate(value) ?? todayValue),
	)
	let headlineText = $derived(
		headline ?? (pendingDate ? formatDateHeadline(pendingDate, locale) : title),
	)

	let steps = $derived.by(() => {
		const year = monthDate.getFullYear()
		const month = monthDate.getMonth()
		return {
			previousMonth: isMonthWithin(year, month - 1, minDate, maxDate) ? -1 : 0,
			nextMonth: isMonthWithin(year, month + 1, minDate, maxDate) ? 1 : 0,
			previousYear:
				year > yearRange[0] && isMonthWithin(year - 1, month, minDate, maxDate) ? -12 : 0,
			nextYear: year < yearRange[1] && isMonthWithin(year + 1, month, minDate, maxDate) ? 12 : 0,
		}
	})
	let canPreviousMonth = $derived(steps.previousMonth !== 0)
	let canNextMonth = $derived(steps.nextMonth !== 0)

	let keys = $derived({ ...DEFAULT_SHORTCUT_LABELS, ...shortcutLabels })

	let canConfirm = $derived(
		!pendingDate ||
			(isWithin(pendingDate, minDate, maxDate) && (isDateEnabled?.(pendingDate) ?? true)),
	)

	// The view switched to slides in. Only a switch does, so opening in input mode stays still.
	let modeEnter = $state<DatePickerMode>()
	let cancelModeEnter: (() => void) | undefined

	let content = $state<HTMLElement>()

	const setMode = (next: DatePickerMode) => {
		if (mode === next) return
		cancelModeEnter?.()
		morphSize(
			content,
			() =>
				flushSync(() => {
					mode = next
					modeEnter = next
					yearPickerVisible = false
				}),
			'--np-motion-expressive-default-spatial',
		)
		cancelModeEnter = afterTwoFrames(() => (modeEnter = undefined))
	}

	let dialog = $state<Dialog>()

	export const show = () => dialog?.show()
	export const close = () => dialog?.close()

	const setMonth = (date: Date) => {
		displayMonth = toISODate(startOfMonth(date))
	}

	const confirm = () => {
		confirming = true
		value = pending
		onchange?.(pending)
		onconfirm?.(pending)
		open = false
	}

	const focusWhenReady = async () => {
		await tick()
		element
			?.querySelector<HTMLElement>(
				mode === 'input' ? '.np-date-picker-dialog-input input' : '.np-calendar-day[tabindex="0"]',
			)
			?.focus()
	}

	const syncText = () => {
		text = pendingDate ? formatDate(pendingDate, locale) : ''
		inputInvalid = false
	}

	const usableDate = (typed: string) => {
		const parsed = parseDateInput(typed, locale)
		if (!parsed || !isWithin(parsed, minDate, maxDate)) return undefined
		return (isDateEnabled?.(parsed) ?? true) ? parsed : undefined
	}

	const handleInput = (event: Event) => {
		text = (event.currentTarget as HTMLInputElement).value
		inputInvalid = false
		const parsed = usableDate(text)
		pending = parsed ? toISODate(parsed) : undefined
		if (parsed) setMonth(parsed)
	}

	const handleBlur = () => {
		if (!text.trim()) {
			inputInvalid = false
			return
		}
		const parsed = usableDate(text)
		inputInvalid = !parsed
		if (parsed) text = formatDate(parsed, locale)
	}

	let navigation = $state<HTMLElement>()

	const showYears = (visible: boolean) => {
		flushSync(() => (yearPickerVisible = visible))
		element
			?.querySelector<HTMLElement>(
				yearPickerVisible ? '.np-date-picker-year[tabindex="0"]' : '.np-calendar-day[tabindex="0"]',
			)
			?.focus()
	}

	const handleKeydown = (event: KeyboardEvent) => {
		if (event.key === 'Escape' && yearPickerVisible && !event.defaultPrevented) {
			event.preventDefault()
			showYears(false)
			return
		}
		const target = event.target as Node
		const onHeader = target === event.currentTarget || !!navigation?.contains(target)
		const shortcut = mode === 'calendar' ? pickerShortcut(event) : undefined
		if (shortcut === 'yearList') {
			event.preventDefault()
			showYears(!yearPickerVisible)
		} else if (shortcut && shortcut !== 'monthList' && !yearPickerVisible && onHeader) {
			event.preventDefault()
			if (steps[shortcut]) setMonth(addMonths(monthDate, steps[shortcut]))
		}
	}
</script>

<Dialog
	role="dialog"
	{...attributes}
	bind:this={dialog}
	bind:element
	bind:open
	aria-label={title}
	class={['np-date-picker-dialog', attributes.class]}
	--np-dialog-container-width="fit-content"
	--np-dialog-container-min-width="0"
	--np-dialog-padding="0"
	--np-dialog-elevation="none"
	tabindex={-1}
	--np-dialog-container-color="var(--np-date-picker-dialog-container-color, var(--np-color-surface-container-high))"
	--np-dialog-container-shape="var(--np-date-picker-dialog-container-shape, var(--np-shape-corner-extra-large))"
	onkeydown={(event) => {
		attributes.onkeydown?.(event)
		handleKeydown(event)
	}}
	ontoggle={(event) => {
		if (event.newState === 'open') {
			exit.show()
			monthBeforeOpen = displayMonth
			confirming = false
			pending = value ?? undefined
			yearPickerVisible = false
			focusedDay = undefined
			syncText()
			focusWhenReady()
		} else {
			if (!confirming) oncancel?.()
			confirming = false
			exit.scheduleExit(element, () => (displayMonth = monthBeforeOpen))
		}
	}}
>
	<input class="np-date-picker-dialog-value" type="hidden" value={value ?? ''} {name} {form} />
	{#if exit.visible}
		<div class="np-date-picker-dialog-content" bind:this={content}>
			<div class="np-date-picker-dialog-header">
				<div class="np-date-picker-dialog-header-text">
					<span class="np-date-picker-dialog-title">{title}</span>
					<h2 class="np-date-picker-dialog-headline">{headlineText}</h2>
				</div>
				{#if modeToggle}
					<IconButton
						type="button"
						aria-label={mode === 'calendar' ? inputModeLabel : calendarModeLabel}
						onclick={() => {
							if (mode === 'calendar') syncText()
							setMode(mode === 'calendar' ? 'input' : 'calendar')
						}}
					>
						{#if mode === 'calendar'}
							<EditCalendarIcon />
						{:else}
							<CalendarToday />
						{/if}
					</IconButton>
				{/if}
			</div>
			<Divider />

			{#if mode === 'input'}
				<div class={['np-date-picker-dialog-input', modeEnter === 'input' && 'to-input']}>
					<TextField
						{label}
						{issues}
						supportingText={supportingText ?? pattern}
						value={text}
						aria-invalid={inputInvalid ? 'true' : undefined}
						oninput={handleInput}
						onblur={handleBlur}
						onkeydown={(event) => {
							if (event.key === 'Enter') handleBlur()
						}}
					/>
				</div>
			{:else}
				<div class="np-date-picker-dialog-navigation" bind:this={navigation}>
					<button
						type="button"
						class="np-date-picker-dialog-year-button np-focus-ring"
						aria-label="{selectYearLabel}, {formatMonthYear(monthDate, locale)}"
						aria-describedby="{uid}-year-tip"
						aria-expanded={yearPickerVisible}
						aria-controls={yearPickerVisible ? `${uid}-years` : undefined}
						onclick={() => (yearPickerVisible = !yearPickerVisible)}
					>
						<span aria-live="polite">{formatMonthYear(monthDate, locale)}</span>
						<span class={['np-date-picker-dialog-caret', yearPickerVisible && 'expanded']}>
							<ArrowDropDownIcon />
						</span>
						<Ripple />
					</button>
					<Tooltip id="{uid}-year-tip">{withShortcut(selectYearLabel, keys.yearList)}</Tooltip>
					{#if !yearPickerVisible}
						<div class="np-date-picker-dialog-arrows">
							<IconButton
								type="button"
								aria-label={previousMonthLabel}
								title={withShortcut(previousMonthLabel, keys.previousMonth)}
								disabled={!canPreviousMonth}
								onclick={() => setMonth(addMonths(monthDate, -1))}
							>
								<ChevronLeftIcon />
							</IconButton>
							<IconButton
								type="button"
								aria-label={nextMonthLabel}
								title={withShortcut(nextMonthLabel, keys.nextMonth)}
								disabled={!canNextMonth}
								onclick={() => setMonth(addMonths(monthDate, 1))}
							>
								<ChevronRightIcon />
							</IconButton>
						</div>
					{/if}
				</div>

				{#if yearPickerVisible}
					<YearGrid
						id="{uid}-years"
						aria-label={selectYearLabel}
						{yearRange}
						{minDate}
						{maxDate}
						value={monthDate.getFullYear()}
						onselect={(year) => {
							setMonth(
								new Date(year, clampMonthInYear(year, monthDate.getMonth(), minDate, maxDate), 1),
							)
							showYears(false)
						}}
					/>
					<Divider />
				{:else}
					<div
						class={['np-date-picker-dialog-calendar', modeEnter === 'calendar' && 'to-calendar']}
					>
						<Calendar
							month={monthDate}
							selected={pendingDate}
							min={minDate}
							max={maxDate}
							{locale}
							firstDayOfWeek={week}
							{isDateEnabled}
							{adjacentMonthDays}
							todayDate={todayValue}
							focusedDate={focusedDay}
							selectedLabel={selectedDateLabel}
							onmonthstep={(delta) => setMonth(addMonths(monthDate, delta))}
							onselect={(date) => {
								pending = toISODate(date)
								focusedDay = date
							}}
							onconfirm={confirm}
							onfocusday={(date) => {
								focusedDay = date
								if (
									date.getMonth() !== monthDate.getMonth() ||
									date.getFullYear() !== monthDate.getFullYear()
								) {
									setMonth(date)
								}
							}}
						/>
					</div>
				{/if}
			{/if}
		</div>
	{/if}

	{#snippet actions()}
		<Button type="button" variant="text" onclick={close}>{cancelLabel}</Button>
		<Button type="button" variant="text" disabled={!canConfirm} onclick={confirm}>
			{confirmLabel}
		</Button>
	{/snippet}
</Dialog>

<style>
	.np-date-picker-dialog-content {
		width: var(--np-date-picker-dialog-container-width, 22.5rem);
		max-width: 100%;
	}

	:global(.np-date-picker-dialog .np-dialog-actions) {
		margin-top: 0;
		padding: 0.5rem 0.75rem 0.75rem;
	}

	:global(.np-date-picker-dialog:has(.np-date-picker-dialog-calendar) .np-dialog-actions) {
		padding-top: 0.25rem;
	}

	.np-date-picker-dialog-header {
		box-sizing: border-box;
		height: 7.5rem;
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 0.5rem;
		padding: 1rem 0.75rem 0.75rem 1.5rem;
		color: var(--np-color-on-surface-variant);
	}

	.np-date-picker-dialog-header-text {
		display: flex;
		flex-direction: column;
		gap: 2rem;
		min-width: 0;
	}

	.np-date-picker-dialog-title {
		font-size: 0.875rem;
		line-height: 1.25rem;
		font-weight: 500;
	}

	.np-date-picker-dialog-headline {
		margin: 0;
		color: var(--np-color-on-surface);
		font-size: 2rem;
		line-height: 2.5rem;
		font-weight: 400;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.np-date-picker-dialog-navigation {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 3.5rem;
		padding-inline: 0.75rem;
		color: var(--np-color-on-surface-variant);
	}

	.np-date-picker-dialog-arrows {
		display: flex;
	}

	.np-date-picker-dialog-year-button {
		font: inherit;
		-webkit-tap-highlight-color: transparent;
		background: none;
		border: 0;
		color: inherit;
		cursor: pointer;
		position: relative;
		display: flex;
		align-items: center;
		gap: 0.25rem;
		height: 2.25rem;
		padding-inline: 0.75rem;
		border-radius: var(--np-shape-corner-full);
		font-size: 0.875rem;
		line-height: 1.25rem;
	}

	.np-date-picker-dialog-year-button::before {
		content: '';
		position: absolute;
		inset-block: -0.375rem;
		inset-inline: 0;
	}

	.np-date-picker-dialog-caret {
		display: flex;
		transition: rotate var(--np-motion-standard-fast-effects);
	}

	.np-date-picker-dialog-caret.expanded {
		rotate: 180deg;
	}

	:global(.np-date-picker-dialog-caret svg) {
		width: 1.25rem;
		height: 1.25rem;
		fill: currentColor;
	}

	.np-date-picker-dialog-calendar {
		padding: 0 0.75rem 0.25rem;
	}

	.np-date-picker-dialog-input {
		padding: 1rem 1.5rem 0;
	}

	.np-date-picker-dialog-content {
		overflow: hidden;
	}

	.np-date-picker-dialog-calendar.to-calendar {
		transform: translateY(-3rem);
		opacity: 0;
		transition: none;
	}

	.np-date-picker-dialog-input.to-input {
		transform: translateY(100%);
		opacity: 0;
		transition: none;
	}

	@media (prefers-reduced-motion: no-preference) {
		.np-date-picker-dialog-input,
		.np-date-picker-dialog-calendar {
			transition:
				transform var(--np-motion-expressive-default-spatial),
				opacity var(--np-motion-expressive-default-effects);
		}

		.np-date-picker-dialog-content :global(.np-date-picker-year-grid) {
			@starting-style {
				height: 0;
				opacity: 0.6;
			}
		}
	}
</style>
