import { describe, expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import IconOnly from './SplitButtonIconOnly.test.svelte'
import Harness from './SplitButtonHarness.test.svelte'

const halves = () => [...document.querySelectorAll<HTMLElement>('.np-split-button .np-button')]
const trigger = () => document.querySelector<HTMLElement>('.np-split-button-trigger')!
const menu = () => document.querySelector<HTMLElement>('.np-menu-container')!

describe('SplitButton', async () => {
	test('renders two halves that share the group', async () => {
		await render(Harness)

		expect(halves()).toHaveLength(2)
		expect(halves()[0].textContent).toContain('Save')
	})

	test('the menu is expressive, or baseline with menuVariant', async () => {
		const { rerender } = await render(Harness)
		expect(menu().classList.contains('np-menu-expressive')).toBe(true)

		await rerender({ menuVariant: 'baseline' })
		expect(menu().classList.contains('np-menu-expressive')).toBe(false)
	})

	test('the trailing half is named, since it shows only a caret', async () => {
		await render(Harness)

		expect(trigger().getAttribute('aria-label')).toBe('More options')
		expect(trigger().getAttribute('aria-haspopup')).toBe('menu')
	})

	test('the action half runs its own handler and does not open the menu', async () => {
		await render(Harness)
		const clicks = () => document.querySelector('[data-testid="clicks"]')!.textContent

		await page.getByRole('button', { name: 'Save' }).click()

		await expect.poll(clicks).toBe('1')
		expect(menu().matches(':popover-open')).toBe(false)
	})

	test('the trailing half opens the menu', async () => {
		await render(Harness)
		expect(menu().matches(':popover-open')).toBe(false)

		await page.getByRole('button', { name: 'More options' }).click()

		await expect.poll(() => menu().matches(':popover-open')).toBe(true)
		await expect.poll(() => trigger().getAttribute('aria-expanded')).toBe('true')
	})

	test('the trailing half rounds out fully while its menu is open', async () => {
		await render(Harness)
		const { height } = trigger().getBoundingClientRect()

		await page.getByRole('button', { name: 'More options' }).click()

		await expect.poll(() => trigger().getAttribute('aria-expanded')).toBe('true')
		const more = getComputedStyle(trigger())
		expect(more.borderStartStartRadius).toBe(`${height / 2}px`)
		expect(more.borderStartEndRadius).toBe(`${height / 2}px`)
	})

	test('bind:open opens the menu from the app', async () => {
		const { rerender } = await render(Harness, { open: false })

		await rerender({ open: true })

		await expect.poll(() => menu().matches(':popover-open')).toBe(true)
	})

	test('disabled disables both halves', async () => {
		await render(Harness, { disabled: true })

		expect(halves().every((h) => (h as HTMLButtonElement).disabled)).toBe(true)
	})

	test('both halves take the same variant, including elevated', async () => {
		await render(Harness, { variant: 'elevated' })

		expect(halves().every((h) => h.classList.contains('elevated'))).toBe(true)
	})
})

describe('SplitButton spec', async () => {
	test('the halves meet with 4px inner corners, 20px outer, and keep their own width', async () => {
		await render(Harness)
		const [action, more] = halves().map((h) => getComputedStyle(h))
		expect(action.borderStartStartRadius).toBe('20px')
		expect(action.borderStartEndRadius).toBe('4px')
		expect(more.borderStartStartRadius).toBe('4px')
		expect(more.borderStartEndRadius).toBe('20px')
		expect(document.querySelector('.np-split-button')!.getBoundingClientRect().width).toBeLessThan(
			window.innerWidth / 2,
		)
	})

	test.each([
		{ size: 'xs', width: 48, height: 32 },
		{ size: 's', width: 48, height: 40 },
		{ size: 'm', width: 56, height: 56 },
		{ size: 'l', width: 96, height: 96 },
	] as const)(
		'the trailing half is $width by $height at $size, with a 48px target',
		async ({ size, width, height }) => {
			await render(Harness, { size })

			const box = trigger().getBoundingClientRect()
			expect(box.width).toBe(width)
			expect(box.height).toBe(height)
			const target = trigger().querySelector('.np-touch')!.getBoundingClientRect()
			expect(target.width).toBeGreaterThanOrEqual(48)
			expect(target.height).toBeGreaterThanOrEqual(48)
		},
	)

	test('Tab moves from the leading to the trailing button', async () => {
		await render(Harness)
		halves()[0].focus()

		await userEvent.keyboard('{Tab}')

		expect(document.activeElement).toBe(trigger())
	})

	test('an icon only split button is named by its label', async () => {
		await render(IconOnly)

		await expect.element(page.getByRole('button', { name: 'Edit', exact: true })).toBeVisible()
		expect(halves()[0].querySelector('.children-wrapper')).toBeNull()
	})
})
