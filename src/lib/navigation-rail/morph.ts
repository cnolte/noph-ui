// Morphs the rail between its collapsed and expanded layouts. The items move with the shared
// morph, the rail's own width moves here.
import { cancel, morph as morphParts } from '#lib/internal/morph.js'

// The expanded rail's min-width would snap it open at once, so it is lifted while the width moves.
const animateWidth = (
	rail: HTMLElement,
	from: number,
	to: number,
	timing: KeyframeAnimationOptions,
) =>
	rail.animate(
		[
			{ width: `${from}px`, minWidth: '0px' },
			{ width: `${to}px`, minWidth: '0px' },
		],
		timing,
	)

/**
 * Switches the layout through `apply` and animates the rail and its items from where they were.
 * Resolves when the rail and its items have finished moving.
 */
export const morph = (
	rail: HTMLElement,
	apply: () => void,
	timing: KeyframeAnimationOptions,
	/** Timing for the rail's own width, when it moves differently from its items. */
	railTiming: KeyframeAnimationOptions = timing,
) =>
	morphParts(rail, apply, timing, (first, last) =>
		animateWidth(rail, first.width, last.width, railTiming),
	)

/**
 * Grows the rail out of nothing or shrinks it away, for a rail that is hidden when collapsed.
 * Shrinking holds the end, so the rail stays gone until it is hidden.
 */
export const resize = (rail: HTMLElement, grow: boolean, timing: KeyframeAnimationOptions) => {
	cancel([rail])
	const width = rail.getBoundingClientRect().width
	return animateWidth(rail, grow ? 0 : width, grow ? width : 0, {
		...timing,
		fill: grow ? 'none' : 'forwards',
	}).finished.catch(() => {})
}
