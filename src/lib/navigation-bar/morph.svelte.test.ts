import { describe, expect, test, vi } from 'vitest'

// Motion on, so the bar morphs its items instead of switching them at once.
vi.mock('#lib/media.js', () => ({
	reducedMotion: { current: false },
	forcedColors: { current: false },
	coarsePointer: { current: false },
	compactWindow: { current: false },
}))

const { render } = await import('vitest-browser-svelte')
const Harness = (await import('./NavigationBarHarness.test.svelte')).default

const bar = () => document.querySelector<HTMLElement>('nav')!
const items = () => [...bar().querySelectorAll<HTMLElement>('.np-navigation-bar-item')]
const parts = () => [...bar().querySelectorAll<HTMLElement>('[data-np-morph]')]
const animations = () => bar().getAnimations({ subtree: true })
const isHorizontal = () => items()[0].classList.contains('np-navigation-bar-item-horizontal')

/**
 * Where each part is on screen: its inline start edge (the right edge in a right to left bar) and
 * its top. A part whose size animates also counts with its size. A part that only moves takes its
 * new size at once, so only its start edge lines up.
 */
const boxes = () =>
	parts().map((part) => {
		const { left, right, top, width, height } = part.getBoundingClientRect()
		const start = getComputedStyle(bar()).direction === 'rtl' ? right : left
		return part.dataset.npMorph === 'box' ? { start, top, width, height } : { start, top }
	})

/** Holds every running animation at a share of its duration, so the parts can be measured there. */
const holdAt = (share: number) =>
	animations().forEach((animation) => {
		animation.pause()
		animation.currentTime = share * Number(animation.effect!.getComputedTiming().duration)
	})

/** Every part moves, and at the start of the morph each sits where it was. */
const expectMorphFrom = (before: ReturnType<typeof boxes>) => {
	expect(parts().every((part) => part.getAnimations().length === 1)).toBe(true)
	holdAt(0)
	const start = boxes()
	expect(start).toHaveLength(before.length)
	start.forEach((box, i) =>
		Object.entries(before[i]).forEach(([key, value]) =>
			expect(box[key as keyof typeof box], `part ${i}, ${key}`).toBeCloseTo(value, 0),
		),
	)
	animations().forEach((animation) => animation.cancel())
}

describe('NavigationBar morph', async () => {
	for (const [from, to] of [
		['vertical', 'horizontal'],
		['horizontal', 'vertical'],
	] as const) {
		for (const dir of ['ltr', 'rtl'] as const) {
			test(`every part starts where it was, ${from} to ${to} (${dir})`, async () => {
				const { rerender } = await render(Harness, {
					barOrientation: from,
					dir,
					selected: 'search',
				})
				const before = boxes()

				await rerender({ barOrientation: to })
				await expect.poll(isHorizontal).toBe(to === 'horizontal')

				expectMorphFrom(before)
			})
		}
	}

	test('the deprecated orientation on each item morphs as well, in one go', async () => {
		const { rerender } = await render(Harness, { orientation: 'vertical' })
		const before = boxes()

		await rerender({ orientation: 'horizontal' })
		await expect.poll(isHorizontal).toBe(true)

		expectMorphFrom(before)
	})

	test('a bar that changes its width and place starts every part where it was', async () => {
		// Centred and as wide as its items, so the bar itself moves when the items switch.
		const { container, rerender } = await render(Harness)
		container.style.cssText = 'width: fit-content; margin-inline: auto'
		const before = boxes()
		const barBefore = bar().getBoundingClientRect()

		await rerender({ barOrientation: 'horizontal' })
		await expect.poll(isHorizontal).toBe(true)

		expect(bar().getBoundingClientRect().left).not.toBeCloseTo(barBefore.left, 0)
		expectMorphFrom(before)
	})

	test('a switch back halfway starts from where the parts are on screen', async () => {
		const { rerender } = await render(Harness)

		await rerender({ barOrientation: 'horizontal' })
		await expect.poll(isHorizontal).toBe(true)
		holdAt(0.5)
		const halfway = boxes()

		await rerender({ barOrientation: 'vertical' })
		await expect.poll(isHorizontal).toBe(false)

		expectMorphFrom(halfway)
	})

	test('ends in the new layout', async () => {
		const { rerender } = await render(Harness)

		await rerender({ barOrientation: 'horizontal' })
		await expect.poll(isHorizontal).toBe(true)
		animations().forEach((animation) => animation.finish())

		expect(animations()).toHaveLength(0)
		expect(items()[0].getBoundingClientRect().height).toBe(40)
	})
})
