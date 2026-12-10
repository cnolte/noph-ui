import type { Issue } from '#lib/shared/types.js'
import type { ISOTime } from '#lib/date-picker/timeUtils.js'
import type { DockedFieldProps } from '#lib/internal/fieldTypes.js'
import type { TextFieldElement } from '#lib/text-field/types.js'
import type { TimePickerLabelProps, TimePickerValueProps } from './internalTypes.ts'
import type { HTMLAttributes, HTMLDialogAttributes } from 'svelte/elements'

export type { ISOTime }

/** Which of the two fields the dial is currently editing. */
export type TimeSelection = 'hour' | 'minute'

/**
 * `auto` follows the window: horizontal when it is wide or too short for the vertical dial, vertical
 * otherwise, and the scroll fields in place of the dial when neither fits.
 */
export type TimePickerLayout = 'vertical' | 'horizontal' | 'auto'

/** `scroll` turns two scroll fields, `input` types into two fields, `dial` drags around a clock. */
export type TimePickerMode = 'scroll' | 'input' | 'dial'

/** The modes a picker can show inline. The dial needs the room of a modal, as the spec asks. */
export type InlineTimePickerMode = Exclude<TimePickerMode, 'dial'>

export interface ClockDialProps
	extends
		Omit<HTMLAttributes<HTMLDivElement>, 'onselect' | 'onchange'>,
		Pick<TimePickerValueProps, 'hour12' | 'locale' | 'minuteStep' | 'isTimeEnabled'>,
		Pick<
			TimePickerLabelProps,
			'selectHourLabel' | 'selectMinuteLabel' | 'hourOptionLabel' | 'minuteOptionLabel'
		> {
	/** Minutes since midnight. */
	value: number
	selection?: TimeSelection
	/** Minutes since midnight, unlike the pickers which take an `ISOTime`. */
	min?: number
	max?: number
	disabled?: boolean | null
	element?: HTMLDivElement
	onselect?: (minutes: number) => void
	/** The pointer was lifted or a number was clicked, so the caller may advance hour to minute. */
	onselectionend?: (source: 'pointer' | 'keyboard') => void
}

export interface TimePickerDialogProps
	extends
		Omit<HTMLDialogAttributes, 'open' | 'onchange'>,
		TimePickerValueProps,
		TimePickerLabelProps {
	value?: ISOTime | number | null
	open?: boolean
	element?: HTMLDialogElement
	layout?: TimePickerLayout
	mode?: TimePickerMode
	modeToggle?: boolean
	name?: string
	form?: string
	issues?: Issue[]
	cancelLabel?: string
	confirmLabel?: string
	dialModeLabel?: string
	scrollModeLabel?: string
	inputModeLabel?: string
	invalidTimeMessage?: string
	onchange?: (value: ISOTime | undefined) => void
	onconfirm?: (value: ISOTime | undefined) => void
	oncancel?: () => void
}

export interface TimePickerProps
	extends
		Omit<HTMLAttributes<HTMLDivElement>, 'onchange'>,
		TimePickerValueProps,
		TimePickerLabelProps {
	value?: ISOTime | number | null
	mode?: InlineTimePickerMode
	modeToggle?: boolean
	disabled?: boolean
	name?: string
	form?: string
	issues?: Issue[]
	scrollModeLabel?: string
	inputModeLabel?: string
	invalidTimeMessage?: string
	element?: HTMLDivElement
	onchange?: (value: ISOTime | undefined) => void
}

export interface DockedTimePickerProps
	extends
		Omit<HTMLAttributes<TextFieldElement>, 'onchange'>,
		TimePickerValueProps,
		DockedFieldProps,
		TimePickerLabelProps {
	value?: ISOTime | number | null
	defaultValue?: ISOTime | number | null
	mode?: TimePickerMode
	modeToggle?: boolean
	type?: 'time'
	cancelLabel?: string
	confirmLabel?: string
	openPickerLabel?: string
	dialModeLabel?: string
	scrollModeLabel?: string
	inputModeLabel?: string
	invalidTimeMessage?: string
	onchange?: (value: ISOTime | undefined) => void
}
