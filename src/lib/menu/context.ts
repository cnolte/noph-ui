import { getContext, setContext } from 'svelte'
import type { MenuProps } from './types.js'

/** Tells items which menu they belong to, as a menu can sit inside another one. */
export interface MenuContext {
	readonly variant: MenuProps['variant']
	readonly color: MenuProps['color']
}

const key = Symbol('np-menu')

export const setMenuContext = (context: MenuContext) => setContext(key, context)
export const getMenuContext = () => getContext<MenuContext | undefined>(key)
