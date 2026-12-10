import type { ISOTime } from '#lib/date-picker/timeUtils.js'
import type { Issue } from '#lib/shared/types.js'
import type { Snippet } from 'svelte'
import type { HTMLAttributes } from 'svelte/elements'
import type { TimePickerState } from './timePickerState.svelte.js'
import type { TimePickerMode, TimeSelection } from './types.ts'

export interface TimePickerValueProps {
	/** The earliest selectable time, as `HH:mm`. */
	min?: ISOTime
	/** The latest selectable time, as `HH:mm`. */
	max?: ISOTime
	minuteStep?: number
	hour12?: boolean
	locale?: string
	/** Called with minutes since midnight. Return `false` to take a time out of reach. */
	isTimeEnabled?: (minutes: number) => boolean
}

export interface TimePickerLabelProps {
	hourLabel?: string
	minuteLabel?: string
	dayPeriodLabel?: string
	amLabel?: string
	pmLabel?: string
	selectHourLabel?: string
	selectMinuteLabel?: string
	hourOptionLabel?: (value: string, total: number) => string
	minuteOptionLabel?: (value: string, total: number) => string
}

export interface TimePickerPanelProps
	extends
		Omit<HTMLAttributes<HTMLDivElement>, 'onchange'>,
		Omit<TimePickerValueProps, 'min' | 'max'>,
		TimePickerLabelProps {
	/** The live hour, minute and day period. Each picker hands its own state in. */
	state: TimePickerState
	/** Change it through `switchMode`, so the panel morphs to its new size and the dial comes in. */
	mode: TimePickerMode
	horizontal?: boolean
	hour12: boolean
	/** Minutes since midnight. */
	min?: number
	max?: number
	/** Inline pickers are taller and fill their width, with smaller day period buttons. */
	inline?: boolean
	disabled?: boolean
	invalidTimeMessage: string
	issues?: Issue[]
	/** The mode toggle of an inline picker, drawn under the day period buttons. */
	toggle?: Snippet
	onchange?: () => void
}

export interface TimeSelectorsProps extends Omit<
	HTMLAttributes<HTMLDivElement>,
	'onselect' | 'onchange'
> {
	/** Minutes since midnight. */
	value: number
	selection: TimeSelection
	hour12: boolean
	locale?: string
	disabled?: boolean
	hourLabel: string
	minuteLabel: string
	/** `keyboard` is true for Enter or Space, so the caller can move focus on to the dial. */
	onselect?: (selection: TimeSelection, keyboard: boolean) => void
}

export interface TimeInputsProps extends Omit<
	HTMLAttributes<HTMLDivElement>,
	'onselect' | 'onchange'
> {
	/** Minutes since midnight. */
	value: number
	hour12: boolean
	locale?: string
	disabled?: boolean
	hourLabel: string
	minuteLabel: string
	invalidTimeMessage: string
	onselect?: (minutes: number) => void
}

export interface PeriodSelectorProps extends Omit<
	HTMLAttributes<HTMLDivElement>,
	'onselect' | 'onchange'
> {
	isPm: boolean
	orientation?: 'vertical' | 'horizontal'
	/** 40dp buttons, for inline pickers and the wide dial layout, instead of 56dp ones. */
	compact?: boolean
	disabled?: boolean
	amDisabled?: boolean
	pmDisabled?: boolean
	label: string
	amLabel: string
	pmLabel: string
	onselect?: (isPm: boolean) => void
}
