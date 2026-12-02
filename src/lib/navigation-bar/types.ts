import type { Snippet } from 'svelte'
import type { HTMLAnchorAttributes, HTMLAttributes, HTMLButtonAttributes } from 'svelte/elements'

export interface NavigationBarProps extends HTMLAttributes<HTMLElement> {
	arrangement?: 'equal-weight' | 'centered'
	/** Whether each item's icon sits above its label, or beside it. The items morph when it changes. */
	orientation?: 'vertical' | 'horizontal'
	element?: HTMLElement
}

export type NavigationBarItemElement = HTMLButtonElement | HTMLAnchorElement

export interface NavigationBarItemProps
	extends
		HTMLAttributes<NavigationBarItemElement>,
		Omit<HTMLButtonAttributes, keyof HTMLAttributes<HTMLButtonElement> | 'type'>,
		Omit<HTMLAnchorAttributes, keyof HTMLAttributes<HTMLAnchorElement> | 'type'> {
	icon: Snippet
	label: string
	selected?: boolean
	badge?: boolean
	badgeLabel?: string | number
	badgeAriaLabel?: string
	labelBehavior?: 'always' | 'selected'
	/** @deprecated Set `orientation` on `NavigationBar`. Set here, it wins over the bar's. */
	orientation?: 'vertical' | 'horizontal'
	type?: 'submit' | 'reset' | 'button' | (string & {}) | null
	element?: NavigationBarItemElement
}
