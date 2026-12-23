import type { ItemProps } from '#lib/list/types.js'
import type { HTMLAttributes } from 'svelte/elements'

export interface MenuProps extends HTMLAttributes<HTMLDivElement> {
	anchor?: HTMLElement | undefined
	element?: HTMLDivElement
	open?: boolean
	coverAnchor?: boolean
	/**
	 * `expressive`, the default, gives the menu round corners, inset items whose shape follows
	 * their state, and separates `MenuGroup`s with a gap. `baseline` is the earlier style with small
	 * corners and dividers between groups.
	 */
	variant?: 'baseline' | 'expressive'
	/**
	 * The colors of an expressive menu: `standard` is surface based, `vibrant` is tertiary based and
	 * stands out more. Has no effect on a baseline menu.
	 */
	color?: 'standard' | 'vibrant'
}

export interface MenuGroupProps extends HTMLAttributes<HTMLDivElement> {
	/** A heading above the items, which also names the group for assistive technology. */
	label?: string
	element?: HTMLDivElement
}

export interface MenuItemProps extends Omit<ItemProps, 'variant' | 'softFocus' | 'role'> {
	/**
	 * `menuitemradio` for one choice out of several, `menuitemcheckbox` for a choice that can be
	 * toggled on its own. Both announce `selected` as checked, and a checkbox keeps the menu open.
	 */
	role?: 'menuitem' | 'menuitemradio' | 'menuitemcheckbox'
}
