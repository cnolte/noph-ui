// Morphs a component from one layout to another. CSS cannot animate a change of grid or flex
// layout, so the parts are measured before and after the switch and animated from the old boxes to
// the new ones (FLIP).
//
// A component marks its parts in the markup. `data-np-morph="move"` moves a part from where it
// was, `data-np-morph="box"` also animates its width and height. A part's offset counts from the
// nearest marked part around it, or from the root, so a part that moves carries the parts inside
// it. Offsets count from the inline start edge, the right edge in a right to left layout. A part
// that changes size has to be anchored to that edge, and so do the parts inside a root that
// animates its own size, or they would drift while the size animates.
import { flushSync } from 'svelte'

/** Cancels what runs on the elements. Collected first, so styles are flushed only once. */
export const cancel = (elements: (Element | null | undefined)[]) => {
	elements.flatMap((element) => element?.getAnimations() ?? []).forEach((a) => a.cancel())
}

type Part = { element: HTMLElement; parent: HTMLElement; box: boolean }

const partsOf = (root: HTMLElement): Part[] =>
	[...root.querySelectorAll<HTMLElement>('[data-np-morph]')].map((element) => {
		const parent = element.parentElement?.closest<HTMLElement>('[data-np-morph]')
		return {
			element,
			parent: parent && root.contains(parent) ? parent : root,
			box: element.dataset.npMorph === 'box',
		}
	})

const measure = (root: HTMLElement, parts: Part[]) =>
	new Map<Element, DOMRect>([
		[root, root.getBoundingClientRect()],
		...parts.map(({ element }): [Element, DOMRect] => [element, element.getBoundingClientRect()]),
	])

/** Animates a part back from where it sat inside its parent before. */
const flip = (
	{ element, parent, box }: Part,
	first: Map<Element, DOMRect>,
	last: Map<Element, DOMRect>,
	timing: KeyframeAnimationOptions,
	edge: 'left' | 'right',
) => {
	const before = first.get(element)!
	const after = last.get(element)!
	const x = before[edge] - first.get(parent)![edge] - (after[edge] - last.get(parent)![edge])
	const y = before.top - first.get(parent)!.top - (after.top - last.get(parent)!.top)
	const size = (rect: DOMRect) =>
		box ? { width: `${rect.width}px`, height: `${rect.height}px` } : {}
	return element.animate(
		[
			{ transform: `translate(${x}px, ${y}px)`, ...size(before) },
			{ transform: 'none', ...size(after) },
		],
		timing,
	)
}

/**
 * Switches the layout through `apply` and animates the marked parts from where they were.
 * Svelte updates from `apply` are flushed right away. `animateRoot` animates the root itself, from its
 * old box to its new one. Resolves when everything has finished moving.
 */
export const morph = async (
	root: HTMLElement,
	apply: () => void,
	timing: KeyframeAnimationOptions,
	animateRoot?: (first: DOMRect, last: DOMRect) => Animation,
) => {
	const parts = partsOf(root)
	// Measured before the running animations are cancelled, so an interrupted morph starts from
	// where the parts are on screen.
	const first = measure(root, parts)
	cancel([root, ...parts.map(({ element }) => element)])

	apply()
	flushSync()

	// Measure everything before anything moves: the root's own animation can shift its container.
	const last = measure(root, parts)

	const edge = getComputedStyle(root).direction === 'rtl' ? 'right' : 'left'
	const animations: Animation[] = []
	if (animateRoot) animations.push(animateRoot(first.get(root)!, last.get(root)!))
	// A root that does not animate itself takes its new box at once, so its parts start from where
	// they were on screen, not from where they were inside it.
	else last.set(root, first.get(root)!)
	for (const part of parts) {
		// A part that appears or goes with the switch fades instead, and so do the parts inside it.
		const sized = [part.element, part.parent].every(
			(element) => first.get(element)!.width && last.get(element)!.width,
		)
		if (sized) animations.push(flip(part, first, last, timing, edge))
	}
	await Promise.allSettled(animations.map(({ finished }) => finished))
}
