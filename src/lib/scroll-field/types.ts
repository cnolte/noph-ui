import type { HTMLAttributes } from 'svelte/elements'

/** Minimum widths from the spec: small for 1 to 2 digits, medium for 3, large for 4. */
export type ScrollFieldSize = 's' | 'm' | 'l'

export interface ScrollFieldProps extends Omit<
	HTMLAttributes<HTMLDivElement>,
	'onchange' | 'children' | 'role'
> {
	/** The value in the centre of the field. */
	value?: number
	/** The first value of the list. */
	min?: number
	/** The last value of the list. */
	max: number
	/** The distance between two neighbouring values. */
	step?: number
	/** Runs on from the last value back to the first, and the other way round. */
	loop?: boolean
	/** Without a size the field picks one from the number of characters of its longest value. */
	size?: ScrollFieldSize
	/** The text shown for a value, such as `'07'` for 7 or `'Mar'` for 3. */
	format?: (value: number) => string
	/** Return `false` to take a value out of reach. The field skips it and never rests on it. */
	isValueEnabled?: (value: number) => boolean
	disabled?: boolean
	/** Submits the value with a form under this name. */
	name?: string
	form?: string
	element?: HTMLDivElement
	onchange?: (value: number) => void
}
