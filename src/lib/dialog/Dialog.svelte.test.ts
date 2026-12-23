import { describe, expect, onTestFinished, test } from 'vitest'
import { page } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import Harness from './DialogHarness.test.svelte'

const headline = () => document.querySelector<HTMLElement>('.np-dialog-headline')!
const dialog = () => document.querySelector<HTMLDialogElement>('.np-dialog-container')!

describe('Dialog', () => {
	test('the headline is a level two heading, so it sits under the page heading', async () => {
		await render(Harness, { open: true })

		expect(headline().tagName).toBe('H2')
		expect(headline().textContent?.trim()).toBe('Reset settings?')
	})

	test('the heading level can be moved where the page needs it', async () => {
		await render(Harness, { open: true, headlineLevel: 3 })

		expect(headline().tagName).toBe('H3')
	})

	test('the dialog is named by its headline', async () => {
		await render(Harness, { open: true })

		const dialog = document.querySelector<HTMLDialogElement>('.np-dialog-container')!
		expect(document.getElementById(dialog.getAttribute('aria-labelledby')!)).toBe(headline())
	})

	test('focus lands on the first interactive element, not on the dialog', async () => {
		await render(Harness, { open: true })
		// The toggle event is queued after showModal(), so let it run first.
		await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)))

		expect(document.activeElement?.textContent).toBe('Reset')
	})

	test('a basic dialog is an alert dialog, unless given another role', async () => {
		const { rerender } = await render(Harness, { open: true })
		expect(dialog().getAttribute('role')).toBe('alertdialog')

		await rerender({ role: 'dialog' })
		expect(dialog().getAttribute('role')).toBe('dialog')
	})

	// The click handler closes the dialog at once, so the result can be read right after the click.
	test.each([
		{ name: 'a click on the scrim closes it by default', closedby: undefined, open: false },
		{
			name: 'closedby="closerequest" keeps it open on a click on the scrim',
			closedby: 'closerequest',
			open: true,
		},
	] as const)('$name', async ({ closedby, open }) => {
		await render(Harness, { open: true, closedby })

		dialog().click()
		expect(dialog().open).toBe(open)
	})

	test('closedby="none" keeps it open on Escape', async () => {
		await render(Harness, { open: true, closedby: 'none' })

		const cancel = new Event('cancel', { cancelable: true })
		dialog().dispatchEvent(cancel)
		expect(cancel.defaultPrevented).toBe(true)
	})

	test('long supporting text scrolls between the pinned headline and actions', async () => {
		await render(Harness, { open: true, supportingText: 'Text', long: true })

		const scroller = document.querySelector<HTMLElement>('.np-dialog-scroller')!
		expect(scroller.querySelector('.np-dialog-supporting-text')).not.toBeNull()
		expect(scroller.scrollHeight).toBeGreaterThan(scroller.clientHeight)
		const actions = document.querySelector('.np-dialog-actions')!.getBoundingClientRect()
		expect(actions.bottom).toBeLessThanOrEqual(window.innerHeight)
	})

	test.each([{ divider: false }, { divider: true }])(
		'the scrolling content has room for a focus ring at its edge, divider: $divider',
		async ({ divider }) => {
			await render(Harness, { open: true, supportingText: 'Text', divider })

			const scroller = document.querySelector<HTMLElement>('.np-dialog-scroller')!
			const outer = scroller.getBoundingClientRect()
			const text = scroller.querySelector('.np-dialog-supporting-text')!.getBoundingClientRect()
			expect(text.left - outer.left).toBeGreaterThanOrEqual(8)
			expect(outer.right - text.right).toBeGreaterThanOrEqual(8)
			expect(text.top - outer.top).toBeGreaterThanOrEqual(8)

			expect(text.left).toBe(headline().getBoundingClientRect().left)
			expect(text.right).toBe(headline().getBoundingClientRect().right)
		},
	)

	test('content does not scroll over the dividers', async () => {
		await render(Harness, { open: true, long: true, divider: true })

		const scroller = document.querySelector('.np-dialog-scroller')!.getBoundingClientRect()
		const [above, below] = [...document.querySelectorAll('.np-dialog .np-divider')].map((divider) =>
			divider.getBoundingClientRect(),
		)
		expect(scroller.top).toBeGreaterThanOrEqual(above.bottom)
		expect(scroller.bottom).toBeLessThanOrEqual(below.top)
	})

	test('content without a dialog padding stays edge to edge', async () => {
		await render(Harness, { open: true, supportingText: 'Text', padding: '0' })

		const surface = document.querySelector('.np-dialog')!.getBoundingClientRect()
		const text = document.querySelector('.np-dialog-supporting-text')!.getBoundingClientRect()
		expect(text.left).toBe(surface.left)
		expect(text.right).toBe(surface.right)
	})
})

describe('Full-screen dialog', () => {
	test('is a plain dialog with a close button, headline and action in its header', async () => {
		await render(Harness, { open: true, variant: 'full-screen' })

		expect(dialog().getAttribute('role')).toBe('dialog')
		const header = document.querySelector<HTMLElement>('.np-dialog-header')!
		expect(header.querySelector('[aria-label="Close"]')).not.toBeNull()
		expect(header.querySelector('.np-dialog-headline')).not.toBeNull()
		expect(header.textContent).toContain('Save')
		expect(Math.round(header.getBoundingClientRect().height)).toBe(56)
		expect(document.querySelector('.np-dialog-action-bar')!.textContent).toContain('Later')
	})

	test('the close button closes it', async () => {
		await render(Harness, { open: true, variant: 'full-screen' })

		document.querySelector<HTMLElement>('[aria-label="Close"]')!.click()
		await expect.poll(() => dialog().open).toBe(false)
	})

	test('preventing oncancel keeps it open when the close button is pressed', async () => {
		let asked = 0
		const { rerender } = await render(Harness, {
			open: true,
			variant: 'full-screen',
			oncancel: (event: Event) => {
				asked += 1
				event.preventDefault()
			},
		})
		const closeButton = document.querySelector<HTMLElement>('[aria-label="Close"]')!

		closeButton.click()
		expect(asked).toBe(1)
		expect(dialog().open).toBe(true)

		await rerender({ oncancel: undefined })
		closeButton.click()
		expect(dialog().open).toBe(false)
	})

	test('the close button also works with closedby="none"', async () => {
		await render(Harness, { open: true, variant: 'full-screen', closedby: 'none' })

		document.querySelector<HTMLElement>('[aria-label="Close"]')!.click()
		expect(dialog().open).toBe(false)
	})

	test('fills a compact window without rounded corners', async () => {
		const { innerWidth: width, innerHeight: height } = window
		await page.viewport(400, 800)
		onTestFinished(() => page.viewport(width, height))
		await render(Harness, { open: true, variant: 'full-screen' })

		const box = dialog().getBoundingClientRect()
		expect(Math.round(box.width)).toBe(400)
		expect(Math.round(box.height)).toBe(800)
		const surface = document.querySelector('.np-dialog')!
		expect(getComputedStyle(surface).borderTopLeftRadius).toBe('0px')
	})
})
