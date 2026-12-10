import { expect, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import Harness from './SnackbarHarness.test.svelte'
import type { SnackbarProps } from './types.ts'

type Props = Omit<SnackbarProps, 'icon' | 'open' | 'timeout'> & { withIcon?: boolean }

const TIMEOUT = 100

const surface = () => document.querySelector<HTMLElement>('.np-snackbar')!
const isOpen = () => surface().matches(':popover-open')
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const hover = (el: HTMLElement) => page.elementLocator(el).hover()
const elsewhere = () => document.getElementById('elsewhere')!

const openWithoutTimer = async (props: Props) => {
	const { rerender } = await render(Harness, { ...props, open: true, timeout: 0 })
	await expect.poll(isOpen, { timeout: 3000 }).toBe(true)
	await hover(elsewhere())
	return () => rerender({ ...props, open: true, timeout: TIMEOUT })
}

test('closes itself once the timeout has run', async () => {
	const arm = await openWithoutTimer({ label: 'Saved' })

	await arm()

	await expect.poll(isOpen, { timeout: 3000 }).toBe(false)
})

test('stays open when there is no timeout', async () => {
	await openWithoutTimer({ label: 'Saved' })

	await wait(TIMEOUT * 3)

	expect(isOpen()).toBe(true)
})

test('holds while it is hovered and starts over once the pointer leaves', async () => {
	const arm = await openWithoutTimer({ label: 'Saved' })
	await hover(surface())
	await arm()

	await wait(TIMEOUT * 3)
	expect(isOpen()).toBe(true)

	await hover(elsewhere())

	await expect.poll(isOpen, { timeout: 3000 }).toBe(false)
})

test('holds while something inside it has focus', async () => {
	const arm = await openWithoutTimer({ label: 'Saved', actionLabel: 'Undo' })
	const action = surface().querySelector('button')!
	action.focus()
	expect(document.activeElement).toBe(action)
	await arm()

	await wait(TIMEOUT * 3)
	expect(isOpen()).toBe(true)

	action.blur()

	await expect.poll(isOpen, { timeout: 3000 }).toBe(false)
})

test('the icon button closes it and carries iconAriaLabel', async () => {
	await render(Harness, { label: 'Saved', open: true, timeout: 0, iconAriaLabel: 'Dismiss' })
	await expect.poll(isOpen, { timeout: 3000 }).toBe(true)

	await page.getByRole('button', { name: 'Dismiss' }).click()

	await expect.poll(isOpen, { timeout: 3000 }).toBe(false)
})

test('is one polite status region, named by its label', async () => {
	await render(Harness, {
		label: 'Reservation saved',
		supportingText: 'Table for two',
		open: true,
		timeout: 0,
	})
	await expect.poll(isOpen, { timeout: 3000 }).toBe(true)

	const status = surface()
	expect(status.getAttribute('role')).toBe('status')
	const labelId = status.getAttribute('aria-labelledby')
	expect(document.getElementById(labelId ?? '')?.textContent).toBe('Reservation saved')
	expect(status.textContent).toContain('Reservation saved')
	expect(status.textContent).toContain('Table for two')
})

test('a caller aria-label names the status region', async () => {
	await render(Harness, { label: 'Saved', open: true, timeout: 0, 'aria-label': 'Reservation' })
	await expect.poll(isOpen, { timeout: 3000 }).toBe(true)

	await expect.element(page.getByRole('status', { name: 'Reservation' })).toBeInTheDocument()
})

test('sets the message in regular weight and only the action in medium', async () => {
	await openWithoutTimer({ label: 'Saved', supportingText: 'In Vacation', actionLabel: 'Undo' })

	const weight = (selector: string) =>
		getComputedStyle(surface().querySelector(selector)!).fontWeight

	expect(weight('.np-snackbar-label')).toBe('400')
	expect(weight('.np-snackbar-supporting-text')).toBe('400')
	expect(weight('button')).toBe('500')
})

test('keeps 8px between the action and the trailing edge without an icon', async () => {
	await openWithoutTimer({ label: 'Saved', actionLabel: 'Undo', withIcon: false })

	const action = surface().querySelector('button')!.getBoundingClientRect()

	expect(surface().getBoundingClientRect().right - action.right).toBeCloseTo(8, 0)
})

test('a snackbar with only a label keeps its usual trailing padding', async () => {
	await openWithoutTimer({ label: 'Saved', withIcon: false })

	const text = surface().querySelector('.np-snackbar-label-container')!.getBoundingClientRect()

	expect(surface().getBoundingClientRect().right).toBeCloseTo(text.right, 0)
})
