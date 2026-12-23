import { getContext, setContext } from 'svelte'

/** Tells the items of a `List` to be options of a listbox, and which style they take. */
export interface ListContext {
	readonly selection: 'single' | 'multiple' | undefined
	readonly variant: 'baseline' | 'expressive'
}

const key = Symbol('np-list')

export const setListContext = (context: ListContext) => setContext(key, context)
export const getListContext = () => getContext<ListContext | undefined>(key)
