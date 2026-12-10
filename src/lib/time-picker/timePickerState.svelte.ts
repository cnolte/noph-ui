import {
	clampMinutes,
	isHourReachable,
	isMinuteWithin,
	MINUTES_IN_HOUR,
	snapToStep,
	stepOf,
} from '#lib/date-picker/timeUtils.js'
import type { TimePickerMode, TimeSelection } from './types.ts'

export interface TimePickerStateOptions {
	minuteStep: () => number
	min: () => number | undefined
	max: () => number | undefined
	isTimeEnabled: () => ((minutes: number) => boolean) | undefined
}

/**
 * The hour, minute and day period of a picker, with the step and the bounds applied on every write.
 * Every time picker uses it, so the rules live in one place.
 */
export class TimePickerState {
	// Only the methods below write it, so the step and the bounds always apply.
	#minutes = $state(0)
	/** The field the dial edits. */
	selection = $state<TimeSelection>('hour')
	// Derived, so reading the hour or the day period does not depend on every minute.
	readonly hour = $derived(Math.floor(this.#minutes / MINUTES_IN_HOUR))
	readonly minute = $derived(this.#minutes % MINUTES_IN_HOUR)
	readonly isPm = $derived(this.#minutes >= 12 * MINUTES_IN_HOUR)
	/** Whether the current time may be confirmed. */
	readonly usable = $derived(this.reachable(this.#minutes))

	#options: TimePickerStateOptions

	constructor(options: TimePickerStateOptions) {
		this.#options = options
	}

	/** Minutes since midnight. */
	get minutes() {
		return this.#minutes
	}

	/** Whether a time, as minutes since midnight, is inside the bounds and not taken out. */
	reachable(next: number) {
		const { min, max, isTimeEnabled } = this.#options
		return isMinuteWithin(next, min(), max()) && (isTimeEnabled()?.(next) ?? true)
	}

	/** Whether any step-aligned minute of an hour can be reached, so the dial can grey it out. */
	hourReachable(hour: number) {
		return isHourReachable(hour, this.#step(), (next) => this.reachable(next))
	}

	/** Puts a value in without snapping it, so an exact incoming value survives a round trip. */
	reset(next: number) {
		this.#minutes = clampMinutes(next, this.#options.min(), this.#options.max())
		this.selection = 'hour'
	}

	set(next: number) {
		this.#minutes = this.#settle(next)
	}

	setHour(hour: number) {
		this.set(hour * MINUTES_IN_HOUR + this.minute)
	}

	setMinute(minute: number) {
		this.set(this.hour * MINUTES_IN_HOUR + minute)
	}

	setPm(isPm: boolean) {
		this.setHour((this.hour % 12) + (isPm ? 12 : 0))
	}

	#step() {
		return stepOf(this.#options.minuteStep())
	}

	#settle(next: number) {
		return clampMinutes(snapToStep(next, this.#step()), this.#options.min(), this.#options.max())
	}
}

/**
 * The mode the input toggles back to: the one the picker was last on. `mode` is bindable, so a
 * change from outside counts too, which is why this follows it rather than the toggle.
 */
export class ReturnMode {
	current = $state<Exclude<TimePickerMode, 'input'>>('dial')

	constructor(mode: () => TimePickerMode, initial: Exclude<TimePickerMode, 'input'>) {
		this.current = initial
		$effect.pre(() => {
			const next = mode()
			if (next !== 'input') this.current = next
		})
	}
}
