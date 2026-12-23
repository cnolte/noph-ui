import { createRawSnippet } from 'svelte'
import { describe, expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { resolve } from '#lib/internal/colors.test.helpers.js'
import Item from './Item.svelte'
import Expressive from './ListExpressiveHarness.test.svelte'
import Harness from './ListKeyboardHarness.test.svelte'
import Selection from './ListSelectionHarness.test.svelte'

const actions = () => [...document.querySelectorAll<HTMLElement>('.np-item')]
const focusedText = () => document.activeElement?.textContent?.trim()

describe('List keyboard', async () => {
	test('one tab stop, on the first item', async () => {
		await render(Harness)
		expect(actions().map((a) => a.tabIndex)).toEqual([0, -1, -1])
	})

	test('the tab stop sits on the selected item', async () => {
		await render(Harness, { selected: 'Work' })
		expect(actions().map((a) => a.tabIndex)).toEqual([-1, 0, -1])
	})

	test('↓ and → move on, ↑ and ← move back, wrapping at the ends', async () => {
		await render(Harness)
		actions()[0].focus()

		await userEvent.keyboard('{ArrowDown}')
		expect(focusedText()).toBe('Work')
		await userEvent.keyboard('{ArrowRight}')
		expect(focusedText()).toBe('Gym')
		await userEvent.keyboard('{ArrowDown}')
		expect(focusedText()).toBe('Home')
		await userEvent.keyboard('{ArrowUp}')
		expect(focusedText()).toBe('Gym')
		await userEvent.keyboard('{ArrowLeft}')
		expect(focusedText()).toBe('Work')
	})

	test('Space follows a link item', async () => {
		await render(Harness)
		actions()[2].focus()

		await userEvent.keyboard(' ')

		expect(location.hash).toBe('#gym')
	})
})

describe('Item layout', async () => {
	const text = (value: string) =>
		createRawSnippet(() => ({ render: () => `<span>${value}</span>` }))

	test('three lines come to 88px', async () => {
		await render(Item, {
			children: text('Label'),
			supportingText: 'Supporting text that is long enough to fill up two lines of the item',
			style: 'width: 240px',
		} as never)
		expect(document.querySelector('.np-item')!.getBoundingClientRect().height).toBe(88)
	})

	test('leaves 16px between the elements', async () => {
		await render(Item, { children: text('Label'), end: '100+' } as never)
		expect(getComputedStyle(document.querySelector('.np-item')!).columnGap).toBe('16px')
		expect(getComputedStyle(document.querySelector('.np-item-end')!).fontSize).toBe('11px')
	})

	test('an avatar takes 40px and shows the initials', async () => {
		await render(Item, { children: text('Ada'), avatar: 'A' } as never)
		const avatar = document.querySelector<HTMLElement>('.np-item-avatar')!
		expect(avatar.getBoundingClientRect().width).toBe(40)
		expect(avatar.textContent!.trim()).toBe('A')
	})
})

describe('List selection', async () => {
	test('single is a listbox of options that announce their state', async () => {
		await render(Selection)
		const listbox = page.getByRole('listbox', { name: 'Places' })
		await expect.element(listbox).toBeVisible()
		expect(listbox.element().hasAttribute('aria-multiselectable')).toBe(false)
		await expect
			.element(page.getByRole('option', { name: 'Work' }))
			.toHaveAttribute('aria-selected', 'true')
		await expect
			.element(page.getByRole('option', { name: 'Home' }))
			.toHaveAttribute('aria-selected', 'false')
		expect(document.querySelector('li')!.getAttribute('role')).toBe('none')
	})

	test('the tab stop follows a selection changed from outside', async () => {
		const { rerender } = await render(Selection)
		expect(actions().map((a) => a.tabIndex)).toEqual([-1, 0, -1])

		// Nothing in the list has focus, so only the new selection can move the tab stop.
		await rerender({ chosen: ['Gym'] })

		await expect.poll(() => actions().map((a) => a.tabIndex)).toEqual([-1, -1, 0])
	})

	test('the state layer of a selected item stays on surface', async () => {
		await render(Selection)
		const layer = document.querySelector('.np-item.selected > .np-ripple-surface')!
		expect(getComputedStyle(layer, '::before').backgroundColor).toBe(
			resolve('--np-color-on-surface'),
		)
	})

	test('multiple marks the listbox multiselectable', async () => {
		await render(Selection, { selection: 'multiple' })
		await expect
			.element(page.getByRole('listbox', { name: 'Places' }))
			.toHaveAttribute('aria-multiselectable', 'true')
	})
})

describe('Expressive list', async () => {
	const radius = (element: Element) => getComputedStyle(element).borderStartStartRadius
	const list = () => document.querySelector('ul')!

	test('baseline is square', async () => {
		await render(Selection, { variant: 'baseline', chosen: [] })
		expect(list().className).not.toContain('np-list-expressive')
		expect(radius(actions()[0])).toBe('0px')
	})

	test('is the default, and rounds the ends of the list and the selected item', async () => {
		await render(Selection)
		expect(list().classList.contains('np-list-expressive')).toBe(true)
		expect(getComputedStyle(list()).borderTopLeftRadius).toBe('16px')
		const [home, work, gym] = actions()
		expect(radius(home)).toBe('16px')
		expect(getComputedStyle(home).borderEndStartRadius).toBe('4px')
		expect(radius(work)).toBe('16px')
		expect(getComputedStyle(gym).borderEndEndRadius).toBe('16px')
		expect(radius(gym)).toBe('4px')
	})

	test('hover rounds an item a little, and leaves a selected or focused one fully round', async () => {
		await render(Selection)
		// The value the corners animate to.
		const target = (element: Element) => getComputedStyle(element).getPropertyValue('--_radius')
		const [home, work] = actions()

		await userEvent.hover(home)
		expect(target(home)).toBe('0.75rem')
		await userEvent.keyboard('{Tab}{ArrowUp}')
		expect(document.activeElement).toBe(home)
		expect(target(home)).toBe('1rem')
		await userEvent.hover(work)
		expect(target(work)).toBe('1rem')
	})

	test('segmented puts 2px between the items, each with a container', async () => {
		await render(Selection, { segmented: true, chosen: [] })
		expect(list().classList.contains('np-list-segmented')).toBe(true)
		expect(getComputedStyle(list()).rowGap).toBe('2px')
		expect(getComputedStyle(actions()[0]).backgroundColor).not.toBe('rgba(0, 0, 0, 0)')
	})

	test('an item themed with custom properties keeps its place in the list', async () => {
		await render(Expressive)
		const corners = (index: number) => {
			const style = getComputedStyle(actions()[index])
			return [style.borderStartStartRadius, style.borderEndStartRadius]
		}
		expect(corners(0)).toEqual(['16px', '4px'])
		expect(corners(1)).toEqual(['4px', '4px'])
		expect(corners(3)).toEqual(['4px', '16px'])
	})

	test('three lines come to 88px', async () => {
		await render(Expressive)
		expect(actions()[2].offsetHeight).toBe(88)
	})

	test('segmented has no effect on a baseline list', async () => {
		await render(Selection, { variant: 'baseline', segmented: true })
		expect(list().classList.contains('np-list-segmented')).toBe(false)
	})

	test('keeps the selection semantics and the tab stop', async () => {
		await render(Selection, { segmented: true })
		await expect
			.element(page.getByRole('option', { name: 'Work' }))
			.toHaveAttribute('aria-selected', 'true')
		expect(actions().map((a) => a.tabIndex)).toEqual([-1, 0, -1])
	})
})
