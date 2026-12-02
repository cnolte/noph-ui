import { getContext, setContext } from 'svelte'
import type { NavigationBarProps } from './types.js'

export interface NavigationBarContext {
	readonly orientation: NavigationBarProps['orientation']
	/**
	 * Runs `apply`, which switches an item's layout, and animates every item of the bar from where
	 * it was. Switches asked for together run in one morph.
	 */
	morph(apply: () => void): void
}

const KEY = Symbol('np-navigation-bar')

export const setNavigationBarContext = (context: NavigationBarContext) => setContext(KEY, context)

/** The surrounding bar, or undefined for an item rendered on its own. */
export const getNavigationBarContext = () => getContext<NavigationBarContext | undefined>(KEY)
