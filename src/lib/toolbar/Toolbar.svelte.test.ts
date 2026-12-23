import { describe, expect, onTestFinished, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import Harness from './ToolbarHarness.test.svelte'

const toolbar = () => document.querySelector<HTMLElement>('.np-toolbar')!
const items = () => [...toolbar().querySelectorAll<HTMLElement>('button')]

const tooltipOf = (item: HTMLElement) => document.getElementById(item.getAttribute('interestfor')!)!

const covers = (a: DOMRect, b: DOMRect) =>
	b.left < a.right && b.right > a.left && b.top < a.bottom && b.bottom > a.top

const settled = (el: HTMLElement) => Promise.all(el.getAnimations().map((a) => a.finished))

const openTooltipOfSecondAction = async () => {
	const item = items()[1]
	const tooltip = tooltipOf(item)
	await page.elementLocator(item).hover()
	await expect.poll(() => tooltip.matches(':popover-open'), { timeout: 400 }).toBe(true)
	await settled(tooltip)
	return { item, tooltip }
}

describe('Toolbar', async () => {
	test('exposes itself as a toolbar with an orientation', async () => {
		await render(Harness)

		expect(toolbar().getAttribute('role')).toBe('toolbar')
		expect(toolbar().getAttribute('aria-orientation')).toBe('horizontal')
	})

	test.each([
		{ orientation: 'horizontal', key: '{ArrowRight}' },
		{ orientation: 'vertical', key: '{ArrowDown}' },
	] as const)(
		'is one tab stop, $key moves to the next action when $orientation',
		async ({ orientation, key }) => {
			await render(Harness, { variant: 'floating', orientation })
			expect(items().filter((i) => i.tabIndex === 0)).toHaveLength(1)
			items()[0].focus()

			await userEvent.keyboard(key)

			expect(document.activeElement).toBe(items()[1])
			expect(items().filter((i) => i.tabIndex === 0)).toEqual([items()[1]])
		},
	)

	test('docked spans the full width of its container', async () => {
		await render(Harness, { variant: 'docked' })

		const width = toolbar().getBoundingClientRect().width
		const parent = toolbar().parentElement!.getBoundingClientRect().width
		expect(Math.round(width)).toBe(Math.round(parent))
		expect(Number.parseFloat(getComputedStyle(toolbar()).borderTopLeftRadius)).toBe(0)
	})

	test('floating is an island: narrower than its container, rounded and raised', async () => {
		await render(Harness, { variant: 'floating' })

		const style = getComputedStyle(toolbar())
		expect(toolbar().getBoundingClientRect().width).toBeLessThan(
			toolbar().parentElement!.getBoundingClientRect().width,
		)
		expect(Number.parseFloat(style.borderTopLeftRadius)).toBeGreaterThan(0)
		expect(style.boxShadow).not.toBe('none')
		expect(style.position).toBe('sticky')
	})

	test('vertical stacks the actions and says so', async () => {
		await render(Harness, { variant: 'floating', orientation: 'vertical' })

		expect(toolbar().getAttribute('aria-orientation')).toBe('vertical')
		expect(getComputedStyle(toolbar()).flexDirection).toBe('column')
		const [first, second] = items().map((i) => i.getBoundingClientRect())
		expect(second.top).toBeGreaterThanOrEqual(first.bottom - 1)
	})

	test('vertical puts a tooltip beside its action, clear of the whole stack', async () => {
		await render(Harness, { variant: 'floating', orientation: 'vertical' })

		const { item, tooltip } = await openTooltipOfSecondAction()

		const box = tooltip.getBoundingClientRect()
		for (const other of items()) expect(covers(other.getBoundingClientRect(), box)).toBe(false)

		const anchor = item.getBoundingClientRect()
		expect(box.left).toBeGreaterThanOrEqual(anchor.right)
		expect(Math.abs((box.top + box.bottom) / 2 - (anchor.top + anchor.bottom) / 2)).toBeLessThan(2)
	})

	test('vertical against the end edge flips the tooltip back on screen', async () => {
		await render(Harness, { variant: 'floating', orientation: 'vertical', placement: 'end' })

		const { item, tooltip } = await openTooltipOfSecondAction()

		const box = tooltip.getBoundingClientRect()
		for (const other of items()) expect(covers(other.getBoundingClientRect(), box)).toBe(false)
		expect(box.left).toBeGreaterThanOrEqual(0)
		expect(box.right).toBeLessThanOrEqual(window.innerWidth)
		expect(box.right <= item.getBoundingClientRect().left).toBe(true)
	})

	test('docked is never vertical', async () => {
		await render(Harness, { variant: 'docked', orientation: 'vertical' })

		expect(toolbar().getAttribute('aria-orientation')).toBe('horizontal')
		expect(getComputedStyle(toolbar()).flexDirection).toBe('row')
	})

	test('docked keeps 16px at the edges and 32px between items', async () => {
		await render(Harness, { variant: 'docked' })

		const style = getComputedStyle(toolbar())
		expect(style.paddingInlineStart).toBe('16px')
		expect(style.columnGap).toBe('32px')
	})

	test('floating keeps 8px inside and 4px between items, and 16px from the edges', async () => {
		await render(Harness, { variant: 'floating' })

		const style = getComputedStyle(toolbar())
		expect(style.paddingInlineStart).toBe('8px')
		expect(style.columnGap).toBe('4px')
		expect(style.maxWidth).toBe('calc(100% - 32px)')
	})

	test.each(['docked', 'floating'] as const)(
		'gives each icon button of a %s toolbar a 48px cell',
		async (variant) => {
			await render(Harness, { variant })

			const gap = Number.parseFloat(getComputedStyle(toolbar()).columnGap)
			const [first, second] = items().map((i) => i.getBoundingClientRect())
			expect(first.width).toBe(40)
			expect(Math.round(second.left - first.left)).toBe(48 + gap)
			expect(toolbar().getBoundingClientRect().height).toBe(64)
		},
	)

	test('in a compact window docked items move together before they shrink', async () => {
		const { innerWidth, innerHeight } = window
		onTestFinished(() => page.viewport(innerWidth, innerHeight))
		await page.viewport(360, 640)
		// Four 48px cells, 4px between them and 16px at the edges.
		await render(Harness, { variant: 'docked', width: '236px' })

		const boxes = items().map((i) => i.getBoundingClientRect())
		expect(boxes.map((b) => b.width)).toEqual([40, 40, 40, 40])
		expect(Math.round(boxes[1].left - boxes[0].left)).toBe(52)
	})

	test('vibrant colours a docked toolbar too', async () => {
		await render(Harness, { variant: 'docked', color: 'vibrant' })

		expect(toolbar().classList.contains('np-toolbar-vibrant')).toBe(true)
	})

	test.each([
		{
			color: 'standard',
			icon: '--np-color-on-surface-variant',
			selected: ['--np-color-secondary-container', '--np-color-on-secondary-container'],
		},
		{
			color: 'vibrant',
			icon: '--np-color-on-primary-container',
			selected: ['--np-color-surface-container', '--np-color-on-surface'],
		},
	] as const)(
		'$color colors icons and labels alike, and gives a tonal toggle a container once selected',
		async ({ color, icon, selected }) => {
			await render(Harness, { variant: 'floating', color, label: 'Back' })
			const colorOf = (token: string) => {
				const probe = document.createElement('div')
				probe.style.color = `var(${token})`
				toolbar().append(probe)
				const value = getComputedStyle(probe).color
				probe.remove()
				return value
			}
			const label = page.getByRole('button', { name: 'Back' }).element()
			expect(getComputedStyle(label).color).toBe(colorOf(icon))
			const toggle = items()[0]
			expect(getComputedStyle(toggle).backgroundColor).toBe('rgba(0, 0, 0, 0)')
			expect(getComputedStyle(toggle).color).toBe(colorOf(icon))

			await page.elementLocator(toggle).click()

			await expect.poll(() => getComputedStyle(toggle).backgroundColor).toBe(colorOf(selected[0]))
			expect(getComputedStyle(toggle).color).toBe(colorOf(selected[1]))
		},
	)

	test('horizontal leaves the tooltip on the block axis, centered on its action', async () => {
		await render(Harness, { orientation: 'horizontal' })

		const { item, tooltip } = await openTooltipOfSecondAction()

		const box = tooltip.getBoundingClientRect()
		const anchor = item.getBoundingClientRect()
		expect(covers(anchor, box)).toBe(false)
		expect(box.bottom <= anchor.top || box.top >= anchor.bottom).toBe(true)
		expect(Math.abs((box.left + box.right) / 2 - (anchor.left + anchor.right) / 2)).toBeLessThan(2)
	})
})
