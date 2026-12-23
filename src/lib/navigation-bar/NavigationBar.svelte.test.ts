import { describe, expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { resolve } from '#lib/internal/colors.test.helpers.js'
import Harness from './NavigationBarHarness.test.svelte'

const items = () => [...document.querySelectorAll<HTMLElement>('.np-navigation-bar-item')]
const labels = () => [...document.querySelectorAll<HTMLElement>('.np-navigation-bar-item-label')]

describe('NavigationBar', async () => {
	test('renders a nav with one item per child', async () => {
		await render(Harness)

		expect(document.querySelector('nav.np-navigation-bar')).not.toBeNull()
		expect(items()).toHaveLength(3)
	})

	test('marks the selected item as the current page', async () => {
		await render(Harness, { selected: 'search' })

		const current = items().filter((i) => i.getAttribute('aria-current') === 'page')
		expect(current).toHaveLength(1)
		expect(current[0].textContent).toContain('Search')
	})

	test('only the selected item is a tab stop, so the bar is one stop in the tab order', async () => {
		await render(Harness, { selected: 'search' })

		const stops = items().filter((i) => i.tabIndex === 0)
		expect(stops).toHaveLength(1)
		expect(stops[0].textContent).toContain('Search')
	})

	test('an arrow key moves focus along the row', async () => {
		await render(Harness, { selected: 'home' })
		items()[0].focus()
		expect(document.activeElement).toBe(items()[0])

		await page
			.getByRole('navigation')
			.element()
			.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))

		await expect.poll(() => document.activeElement === items()[1]).toBe(true)
	})

	test('a badge is read after the destination, as its description', async () => {
		await render(Harness)

		const mail = page.getByRole('button', { name: 'Mail', exact: true })
		await expect.element(mail).toHaveAccessibleDescription('3 unread')
		const badge = document.querySelector<HTMLElement>('.np-badge-container')!
		expect(badge.getAttribute('aria-hidden')).toBe('true')
		expect(badge.textContent).toContain('3')
	})

	for (const orientation of ['vertical', 'horizontal'] as const) {
		test(`the bar is 64px tall (${orientation})`, async () => {
			await render(Harness, { orientation })

			expect(document.querySelector('nav')!.getBoundingClientRect().height).toBe(64)
		})
	}

	test('horizontal items keep their own width and sit centred with 32px between them', async () => {
		await render(Harness, { orientation: 'horizontal' })

		const nav = document.querySelector('nav')!.getBoundingClientRect()
		const rects = items().map((item) => item.getBoundingClientRect())
		expect(rects[0].width).toBeLessThan(nav.width / 3)
		expect(rects[1].left - rects[0].right).toBe(32)
		const left = rects[0].left - nav.left
		const right = nav.right - rects[rects.length - 1].right
		expect(Math.abs(left - right)).toBeLessThanOrEqual(1)
		expect(rects[0].height).toBe(40)
	})

	for (const asLinks of [false, true]) {
		test(`vertical items keep 6px at each side, so pills never touch (${asLinks ? 'links' : 'buttons'})`, async () => {
			await render(Harness, { asLinks })

			const style = getComputedStyle(items()[0])
			expect(style.paddingInlineStart).toBe('6px')
			expect(style.paddingInlineEnd).toBe('6px')
			expect(style.paddingBlockStart).toBe('0px')
		})
	}

	test('hovering the icon itself shows the hover state layer', async () => {
		await render(Harness)

		const item = items()[1]
		await page.elementLocator(item.querySelector('.np-navigation-bar-item-icon')!).hover()
		await expect
			.poll(() => item.querySelector('.np-ripple-surface')!.classList.contains('np-ripple-hovered'))
			.toBe(true)
	})

	test('the state layer is on secondary container, selected or not', async () => {
		await render(Harness)

		for (const item of items())
			expect(
				getComputedStyle(item.querySelector('.np-ripple-surface')!, '::before').backgroundColor,
			).toBe(resolve('--np-color-on-secondary-container'))
	})

	test('a focused item shows a 10% state layer', async () => {
		await render(Harness)

		await userEvent.tab()
		const layer = items()[0].querySelector('.np-ripple-surface')!
		await expect.poll(() => getComputedStyle(layer, '::before').opacity).toBe('0.1')
	})

	for (const orientation of ['vertical', 'horizontal'] as const) {
		test(`a large badge sits 12px inside the icon and 2px above it (${orientation})`, async () => {
			await render(Harness, { orientation })

			// The 24px icon sits centred in its container; the icon font is not loaded in tests.
			const item = items()[2]
			const box = item.querySelector('.np-navigation-bar-item-icon')!.getBoundingClientRect()
			const iconTop = box.top + box.height / 2 - 12
			const iconRight = box.left + box.width / 2 + 12
			const badge = item.querySelector('.np-badge-container')!.getBoundingClientRect()
			expect(iconTop - badge.top).toBe(2)
			expect(iconRight - badge.left).toBe(12)
		})
	}
})

describe('NavigationBarItem', async () => {
	test('renders a button by default and a link with href', async () => {
		await render(Harness)
		expect(document.querySelector('button.np-navigation-bar-item')).not.toBeNull()
	})

	test('labelBehavior="always" keeps every label visible', async () => {
		await render(Harness, { selected: 'home', labelBehavior: 'always' })

		expect(labels().every((l) => getComputedStyle(l).visibility === 'visible')).toBe(true)
	})

	test('labelBehavior="selected" shows only the selected label but keeps the layout and names', async () => {
		await render(Harness, { selected: 'search', labelBehavior: 'selected' })

		const visible = labels().filter((l) => getComputedStyle(l).opacity === '1')
		expect(visible).toHaveLength(1)
		expect(visible[0].textContent).toContain('Search')
		expect(labels().every((l) => l.getBoundingClientRect().height > 0)).toBe(true)
		await expect.element(page.getByRole('button', { name: 'Mail' })).toBeInTheDocument()
	})

	test('the item is a link when given an href', async () => {
		await render(Harness, { asLinks: true })

		expect(document.querySelectorAll('a.np-navigation-bar-item')).toHaveLength(3)
		expect(document.querySelector('button.np-navigation-bar-item')).toBeNull()
	})

	test('equal-weight stretches every item to the same width', async () => {
		await render(Harness, { arrangement: 'equal-weight' })

		const widths = items().map((i) => Math.round(i.getBoundingClientRect().width))
		expect(new Set(widths).size).toBe(1)
	})

	test('centered sizes items to their content and groups them in the middle', async () => {
		await render(Harness, { arrangement: 'centered' })

		const bar = document.querySelector<HTMLElement>('.np-navigation-bar')!
		const barBox = bar.getBoundingClientRect()
		const boxes = items().map((i) => i.getBoundingClientRect())

		expect(items().every((i) => getComputedStyle(i).flexGrow === '0')).toBe(true)
		const spanned = boxes.at(-1)!.right - boxes[0].left
		expect(spanned).toBeLessThan(barBox.width)
		const startGap = boxes[0].left - barBox.left
		const endGap = barBox.right - boxes.at(-1)!.right
		expect(Math.abs(startGap - endGap)).toBeLessThan(2)
	})
})

describe('NavigationBarItem orientation', async () => {
	test('vertical stacks the icon above the label', async () => {
		await render(Harness, { orientation: 'vertical' })

		const item = items()[0]
		const icon = item.querySelector<HTMLElement>('.np-navigation-bar-item-icon')!
		const label = item.querySelector<HTMLElement>('.np-navigation-bar-item-label')!

		expect(icon.getBoundingClientRect().bottom).toBeLessThanOrEqual(
			label.getBoundingClientRect().top + 1,
		)
	})

	test('horizontal puts the icon beside the label', async () => {
		await render(Harness, { orientation: 'horizontal', arrangement: 'centered' })

		const item = items()[0]
		const icon = item.querySelector<HTMLElement>('.np-navigation-bar-item-icon')!
		const label = item.querySelector<HTMLElement>('.np-navigation-bar-item-label')!
		const iconBox = icon.getBoundingClientRect()
		const labelBox = label.getBoundingClientRect()

		expect(iconBox.left).toBeLessThan(labelBox.left)
		expect(iconBox.top).toBeLessThan(labelBox.bottom)
		expect(labelBox.top).toBeLessThan(iconBox.bottom)
	})

	const horizontal = () =>
		items().map((item) => item.classList.contains('np-navigation-bar-item-horizontal'))

	test('orientation on the bar lays out every item', async () => {
		await render(Harness, { barOrientation: 'horizontal' })

		expect(horizontal()).toEqual([true, true, true])
	})

	test("an item's own orientation wins over the bar's", async () => {
		await render(Harness, { barOrientation: 'horizontal', orientation: 'vertical' })

		expect(horizontal()).toEqual([false, false, false])
	})

	test("the items follow a change of the bar's orientation", async () => {
		const { rerender } = await render(Harness)

		await rerender({ barOrientation: 'horizontal' })
		await expect.poll(horizontal).toEqual([true, true, true])
		await rerender({ barOrientation: 'vertical' })
		await expect.poll(horizontal).toEqual([false, false, false])
	})

	test('the items follow a change of their own orientation', async () => {
		const { rerender } = await render(Harness, { orientation: 'vertical' })

		await rerender({ orientation: 'horizontal' })
		await expect.poll(horizontal).toEqual([true, true, true])
	})

	/** A part of the first item, by class: indicator, icon, label or the touch target. */
	const part = (selector: string) => items()[0].querySelector(selector)!.getBoundingClientRect()
	const middle = (box: DOMRect) => box.left + box.width / 2

	test('vertical: a 56 by 32px indicator centred around the icon', async () => {
		await render(Harness)

		const item = items()[0].getBoundingClientRect()
		const indicator = part('.np-navigation-bar-item-indicator')
		const icon = part('.np-navigation-bar-item-icon')
		expect([indicator.width, indicator.height]).toEqual([56, 32])
		expect(indicator.top).toBe(item.top)
		expect(middle(indicator)).toBeCloseTo(middle(item), 0)
		expect(middle(icon)).toBeCloseTo(middle(item), 0)
		expect(icon.top - indicator.top).toBe(4)
	})

	test('horizontal: the indicator spans the item, 16px around the icon and label', async () => {
		await render(Harness, { barOrientation: 'horizontal' })

		const item = items()[0].getBoundingClientRect()
		const icon = part('.np-navigation-bar-item-icon')
		const label = part('.np-navigation-bar-item-label')
		expect(part('.np-navigation-bar-item-indicator').toJSON()).toEqual(item.toJSON())
		expect(icon.left - item.left).toBe(16)
		expect(label.left - icon.right).toBe(4)
		expect(item.right - label.right).toBe(16)
	})

	test('an item narrower than its indicator keeps the indicator and touch target centred', async () => {
		await render(Harness)
		document.querySelector<HTMLElement>('nav')!.style.width = '180px'

		const center = middle(items()[0].getBoundingClientRect())
		expect(middle(part('.np-navigation-bar-item-indicator'))).toBeCloseTo(center, 0)
		expect(middle(part('.np-touch'))).toBeCloseTo(center, 0)
	})

	test('in a box that fits its content, vertical items are wide enough for indicator and label', async () => {
		const { container } = await render(Harness)
		container.style.width = 'fit-content'

		for (const item of items()) {
			const content = item.clientWidth - 12
			expect(content).toBeGreaterThanOrEqual(56)
			const label = item.querySelector('.np-navigation-bar-item-label')!
			expect(label.getBoundingClientRect().height).toBe(16)
		}
	})
})
