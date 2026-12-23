import type { MenuProps } from '#lib/menu/types.js'
import type { BaseOption, Issue } from '#lib/shared/types.js'
import type { Snippet } from 'svelte'
import type { HTMLOptionAttributes, HTMLSelectAttributes } from 'svelte/elements'

export interface SelectOption extends BaseOption {
	value: string | number
	disabled?: boolean
	selected?: boolean | undefined | null
}

export interface SelectProps extends Omit<HTMLSelectAttributes, 'size' | 'autocomplete'> {
	label?: string
	supportingText?: string
	issues?: Issue[]
	variant?: 'outlined' | 'filled'
	start?: Snippet
	end?: Snippet
	noAsterisk?: boolean
	element?: HTMLSpanElement
	options: SelectOption[]
	/** The style of the menu, like `variant` on `Menu`. */
	menuVariant?: MenuProps['variant']
	clampMenuWidth?: boolean
	virtualThreshold?: number
}

export interface NativeSelectProps extends HTMLSelectAttributes {
	label?: string
	noAsterisk?: boolean
	supportingText?: string
	issues?: Issue[]
	variant?: 'outlined' | 'filled'
	/** The style of the picker, like `variant` on `Menu`. Only where the browser lets it be styled. */
	menuVariant?: MenuProps['variant']
	element?: HTMLDivElement
}

export interface OptionProps extends HTMLOptionAttributes {
	start?: Snippet
	end?: Snippet
}
