import { describe, expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import Harness from './MenuGroupHarness.test.svelte'
import Mixed from './MenuGroupMixedHarness.test.svelte'
import Nested from './MenuNestedHarness.test.svelte'

const menu = () => document.querySelector<HTMLElement>('.np-menu-container')!
const focusedText = () =>
	document.activeElement?.querySelector('.np-item-headline')?.textContent?.trim()

const openMenu = async (props = {}) => {
	await render(Harness, props)
	await page.getByRole('button', { name: 'Open the menu' }).click()
	await expect.poll(() => menu().matches(':popover-open')).toBe(true)
}

const colorOf = (token: string) => {
	const probe = document.createElement('div')
	probe.style.color = `var(${token})`
	document.body.append(probe)
	const { color } = getComputedStyle(probe)
	probe.remove()
	return color
}

const TRANSPARENT = 'rgba(0, 0, 0, 0)'

describe('MenuGroup', async () => {
	test('is a group named by its label', async () => {
		await openMenu()
		await expect.element(page.getByRole('group', { name: 'Sort by' })).toBeVisible()
		expect(document.querySelectorAll('[role="group"]')).toHaveLength(2)
	})

	test('arrow keys and typeahead cross the groups', async () => {
		await openMenu()
		await expect.poll(focusedText).toBe('Name')

		await userEvent.keyboard('{ArrowDown}{ArrowDown}')
		expect(focusedText()).toBe('Refresh')
		await userEvent.keyboard('{ArrowUp}')
		expect(focusedText()).toBe('Date')
		await userEvent.keyboard('s')
		expect(focusedText()).toBe('Settings')
	})

	test('the label is not an item', async () => {
		await openMenu()
		expect(document.querySelectorAll('[role^="menuitem"]')).toHaveLength(4)
	})
})

describe('Expressive menu', async () => {
	const groups = () => [...document.querySelectorAll<HTMLElement>('.np-menu-group')]

	test('baseline groups are apart by a divider', async () => {
		await openMenu({ variant: 'baseline' })
		expect(menu().classList.contains('np-menu-expressive')).toBe(false)
		expect(getComputedStyle(groups()[1]).borderTopWidth).toBe('1px')
	})

	test('expressive groups are surfaces 2px apart, with round outer corners', async () => {
		await openMenu()
		expect(menu().classList.contains('np-menu-expressive')).toBe(true)
		const [first, second] = groups()
		expect(second.getBoundingClientRect().top - first.getBoundingClientRect().bottom).toBe(2)
		expect(getComputedStyle(first).borderTopLeftRadius).toBe('16px')
		expect(getComputedStyle(first).borderBottomLeftRadius).toBe('8px')
		expect(getComputedStyle(menu()).backgroundColor).toBe('rgba(0, 0, 0, 0)')
	})

	test.each([
		['standard', '--np-color-tertiary-container', '--np-color-on-tertiary-container'],
		['vibrant', '--np-color-tertiary', '--np-color-on-tertiary'],
	])('the selected item of a %s menu is 12px round in %s', async (color, container, label) => {
		await openMenu({ color })
		const selected = getComputedStyle(document.querySelector('.np-item.selected')!)
		expect(selected.borderEndStartRadius).toBe('12px')
		await expect.poll(() => selected.backgroundColor).toBe(colorOf(container))
		expect(selected.color).toBe(colorOf(label))
		const layer = document.querySelector('.np-item.selected > .np-ripple-surface')!
		expect(getComputedStyle(layer, '::before').backgroundColor).toBe(colorOf(label))
	})

	test.each([
		[undefined, 44, '16px', '14px'],
		['baseline', 48, '12px', '16px'],
	])('items of variant %s are %dpx high', async (variant, height, padding, fontSize) => {
		await openMenu({ variant })
		const item = document.querySelector<HTMLElement>('.np-item')!
		expect(item.offsetHeight).toBe(height)
		expect(getComputedStyle(item).paddingInlineStart).toBe(padding)
		expect(getComputedStyle(item.querySelector('.np-item-headline')!).fontSize).toBe(fontSize)
	})

	test('an item themed with custom properties keeps its place in the group', async () => {
		await openMenu()
		const items = [...document.querySelectorAll('.np-item')]
		const style = getComputedStyle(items.at(-1)!)
		expect([style.borderStartStartRadius, style.borderEndStartRadius]).toEqual(['4px', '12px'])
	})

	test('vibrant sets its class only on an expressive menu', async () => {
		await openMenu({ color: 'vibrant' })
		expect(menu().classList.contains('np-menu-vibrant')).toBe(true)
	})

	test('vibrant has no effect on a baseline menu', async () => {
		await openMenu({ variant: 'baseline', color: 'vibrant' })
		expect(menu().classList.contains('np-menu-vibrant')).toBe(false)
	})
})

describe('groups next to loose items', async () => {
	const show = async (props = {}) => {
		await render(Mixed, props)
		menu().showPopover()
	}
	const groups = () => [...document.querySelectorAll<HTMLElement>('.np-menu-group')]

	test('the menu keeps its surface, so the loose items have one', async () => {
		await show({ loose: true })

		expect(getComputedStyle(menu()).backgroundColor).toBe(
			colorOf('--np-color-surface-container-low'),
		)
		const inset = (element: Element) =>
			element.getBoundingClientRect().left - menu().getBoundingClientRect().left
		expect([...document.querySelectorAll('.np-item')].map(inset)).toEqual([4, 4, 4])
		expect(getComputedStyle(groups()[1]).borderTopWidth).toBe('1px')
	})

	test('groups alone replace the surface, also when one has custom properties', async () => {
		await show()

		expect(getComputedStyle(menu()).backgroundColor).toBe(TRANSPARENT)
		const [first, second] = groups()
		expect(second.getBoundingClientRect().top - first.getBoundingClientRect().bottom).toBe(2)
		expect(getComputedStyle(second).borderTopWidth).toBe('0px')
	})

	test('a baseline group with custom properties keeps its divider', async () => {
		await show({ variant: 'baseline' })

		expect(getComputedStyle(groups()[0]).borderTopWidth).toBe('0px')
		expect(getComputedStyle(groups()[1]).borderTopWidth).toBe('1px')
	})

	const groupShadows = () => groups().map((group) => getComputedStyle(group, '::before').boxShadow)

	test('each group casts its own shadow and the menu none', async () => {
		await show()
		await expect.poll(() => getComputedStyle(menu()).boxShadow).toBe('none')

		expect(getComputedStyle(menu()).overflowY).toBe('visible')
		expect(groupShadows()).toHaveLength(2)
		for (const shadow of groupShadows()) expect(shadow).toContain('rgba')
	})

	test('a menu that scrolls casts the shadow itself', async () => {
		await show({ style: 'max-height: 80px' })
		await expect.poll(() => getComputedStyle(menu()).overflowY).toBe('auto')

		expect(menu().scrollHeight).toBeGreaterThan(menu().clientHeight)
		expect(getComputedStyle(menu()).boxShadow).not.toBe('none')
		expect(groupShadows()).toEqual(['none', 'none'])
	})

	test('a menu with loose items casts one shadow around all of it', async () => {
		await show({ loose: true })
		expect(getComputedStyle(menu()).boxShadow).not.toBe('none')
		expect(groupShadows()).toEqual(['none', 'none'])
	})

	test('the shadow follows --np-menu-elevation', async () => {
		await show()
		await expect.poll(() => groupShadows()[0]).not.toBe('none')

		menu().style.setProperty('--np-menu-elevation', 'none')
		expect(groupShadows()).toEqual(['none', 'none'])
		expect(getComputedStyle(menu()).boxShadow).toBe('none')
		expect(getComputedStyle(menu()).filter).toBe('none')
	})
})

describe('item tokens in a menu', async () => {
	test.each(['standard', 'vibrant'])('reach the items of a %s menu', async (color) => {
		document.documentElement.style.cssText =
			'--np-item-label-text-color: rgb(1, 1, 1); --np-item-selected-container-color: rgb(2, 2, 2)'
		try {
			await openMenu({ color })
			const [selected, item] = [...document.querySelectorAll<HTMLElement>('.np-item')]
			expect(getComputedStyle(item).color).toBe('rgb(1, 1, 1)')
			await expect.poll(() => getComputedStyle(selected).backgroundColor).toBe('rgb(2, 2, 2)')
		} finally {
			document.documentElement.style.cssText = ''
		}
	})

	test('a vibrant menu colors its items without them', async () => {
		await openMenu({ color: 'vibrant' })
		expect(getComputedStyle(document.querySelectorAll('.np-item')[1]).color).toBe(
			colorOf('--np-color-on-tertiary-container'),
		)
	})
})

describe('a menu inside an expressive menu', async () => {
	const show = async () => {
		await render(Nested)
		menu().showPopover()
	}

	test('keeps its own variant', async () => {
		await show()
		const listbox = document.querySelector<HTMLElement>('[role="listbox"]')!
		listbox.showPopover()

		const [selected, item] = [...listbox.querySelectorAll<HTMLElement>('.np-item')]
		expect(item.offsetHeight).toBe(48)
		expect(getComputedStyle(item).borderStartStartRadius).toBe('0px')
		expect(getComputedStyle(item).color).toBe(colorOf('--np-color-on-surface'))
		expect(getComputedStyle(selected).backgroundColor).toBe(
			colorOf('--np-color-secondary-container'),
		)
		expect(getComputedStyle(listbox.querySelector('.np-menu')!).paddingInlineStart).toBe('0px')
	})

	test('keeps its own color', async () => {
		await show()
		const inner = document.querySelector('.np-split-button .np-menu-container')!
		const label = inner.querySelector('.np-menu-group-label')!
		expect(getComputedStyle(label).color).toBe(colorOf('--np-color-on-surface-variant'))
		expect(getComputedStyle(inner.querySelector('.np-item')!).color).toBe(
			colorOf('--np-color-on-surface'),
		)
	})

	test('leaves the surface of the outer menu alone with its groups', async () => {
		await show()
		expect(getComputedStyle(menu()).backgroundColor).toBe(colorOf('--np-color-tertiary-container'))
	})
})
