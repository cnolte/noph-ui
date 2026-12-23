import { describe, expect, onTestFinished, test, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { targetSize } from '#lib/internal/target.test.helpers.js'
import Harness from './TimePickerDialogHarness.test.svelte'

const VALUE = '14:30'

// The test window is wide enough for `auto` to pick the horizontal dial, so the other tests fix the
// vertical layout and the adaptive tests below set the window size they need.
const setup = (props: Record<string, unknown> = {}) =>
	render(Harness, { locale: 'en-US', value: VALUE, layout: 'vertical', ...props })

/** A window of this size for the rest of the test. */
const windowOf = async (width: number, height: number) => {
	await page.viewport(width, height)
	onTestFinished(() => page.viewport(1024, 900))
}

const boundValue = () => page.getByTestId('bound-value')
const action = (name: string) => page.getByRole('button', { name, exact: true })
const panel = () => document.querySelector<HTMLElement>('.np-time-picker')
const dial = () => document.querySelector<HTMLElement>('.np-clock-dial')
/** An hour or minute field of the dial: a toggle button, pressed while the dial edits it. */
const selector = (name: string) => page.getByRole('button', { name, exact: true })
const radio = (name: string) => page.getByRole('radio', { name, exact: true })
const spinbutton = (name: string) => page.getByRole('spinbutton', { name, exact: true })
const box = (selectorText: string) => {
	const found = document.querySelector<HTMLElement>(selectorText)!
	const rect = found.getBoundingClientRect()
	return { width: Math.round(rect.width), height: Math.round(rect.height) }
}

const openPicker = async () => {
	// The dialog resets the picker and focuses the hour on its toggle event, which comes a task
	// after it opens. A frame later both are done.
	const toggled = new Promise((resolve) =>
		document.addEventListener('toggle', resolve, { once: true, capture: true }),
	)
	await action('Open the picker').click()
	await toggled
	await new Promise(requestAnimationFrame)
	await expect.poll(() => !!panel()).toBe(true)
}

const expectClosed = () => expect.poll(() => !!panel()).toBe(false)

let nextPointer = 1

/** A tap on a ring position, 0 at the top going clockwise. */
const tap = (turns: number, ratio = 0.454) => {
	const target = dial()!
	const rect = target.getBoundingClientRect()
	const angle = turns * 2 * Math.PI - Math.PI / 2
	// The handle's radius comes off the ring, as it does in the dial itself.
	const radius = ratio * rect.width - 24
	const shared = {
		pointerId: nextPointer++,
		pointerType: 'touch',
		isPrimary: true,
		bubbles: true,
		clientX: rect.x + rect.width / 2 + Math.cos(angle) * radius,
		clientY: rect.y + rect.height / 2 + Math.sin(angle) * radius,
	}
	target.dispatchEvent(new PointerEvent('pointerdown', shared))
	target.dispatchEvent(new PointerEvent('pointerup', shared))
}

describe('layout and geometry', async () => {
	test('is the vertical 12 hour picker of the spec', async () => {
		await setup({ hour12: true })
		await openPicker()

		expect(box('.np-time-picker')).toEqual({ width: 280, height: expect.any(Number) })
		expect(box('.np-time-field')).toEqual({ width: 100, height: 120 })
		expect(box('.np-time-separator').width).toBe(16)
		expect(box('.np-period-option')).toEqual({ width: 56, height: 56 })
		expect(box('.np-period-selector')).toEqual({ width: 56, height: 120 })
		expect(box('.np-clock-dial')).toEqual({ width: 256, height: 256 })
	})

	test('widens the fields of a 24 hour vertical dial, which has no period selector', async () => {
		await setup({ hour12: false })
		await openPicker()

		expect(box('.np-time-field')).toEqual({ width: 132, height: 120 })
		expect(document.querySelector('.np-period-selector')).toBeNull()
	})

	test('lets a theme size the fields and the period selector', async () => {
		const root = document.documentElement.style
		root.setProperty('--np-time-picker-time-selector-container-width', '128px')
		root.setProperty('--np-time-picker-period-selector-height', '90px')
		try {
			// Without the token the two fields share the 280px row at about 124px each, so 128px is the token.
			const wide = await setup({ mode: 'scroll', hour12: false })
			await openPicker()
			expect(box('.np-time-scroll').width).toBe(128)
			wide.unmount()

			await setup({ hour12: true })
			await openPicker()
			expect(box('.np-period-option').height).toBe(90)
		} finally {
			root.removeProperty('--np-time-picker-time-selector-container-width')
			root.removeProperty('--np-time-picker-period-selector-height')
		}
	})

	test('lays the period selector out along the bottom when horizontal', async () => {
		await setup({ hour12: true, layout: 'horizontal' })
		await openPicker()

		expect(panel()!.classList.contains('np-horizontal')).toBe(true)
		expect(box('.np-period-selector')).toEqual({ width: 216, height: 40 })
		expect(box('.np-period-option')).toEqual({ width: 100, height: 40 })
		for (const option of document.querySelectorAll('.np-period-option'))
			expect(targetSize(option)).toEqual({ width: 100, height: 48 })
	})

	test('fits its panel, so nothing scrolls', async () => {
		await setup({ hour12: true })
		await openPicker()
		const scroller = document.querySelector<HTMLElement>('.np-dialog-scroller')!
		expect(scroller.scrollWidth).toBe(scroller.clientWidth)
		expect(scroller.scrollHeight).toBe(scroller.clientHeight)
	})

	test('gives the container the 12dp padding of the spec', async () => {
		await setup()
		await openPicker()
		const surface = document.querySelector<HTMLElement>('.np-time-picker-dialog .np-dialog')!
		expect(getComputedStyle(surface).padding).toBe('12px')
		expect(box('.np-time-picker-dialog .np-dialog').width).toBe(304)
	})

	test('gives the wide dial layout 24dp of padding', async () => {
		await setup({ layout: 'horizontal' })
		await openPicker()
		const surface = document.querySelector<HTMLElement>('.np-time-picker-dialog .np-dialog')!
		expect(getComputedStyle(surface).padding).toBe('24px')
	})

	test('has no headline and is named through aria-label', async () => {
		const first = await setup()
		await openPicker()
		await expect.element(page.getByRole('dialog', { name: 'Select time' })).toBeInTheDocument()
		first.unmount()

		await setup({ 'aria-label': 'Pickup time' })
		await openPicker()
		await expect.element(page.getByRole('dialog', { name: 'Pickup time' })).toBeInTheDocument()
	})

	test('is the 304 by 200dp modal of the spec for scroll and input, 8dp above the actions', async () => {
		for (const mode of ['scroll', 'input']) {
			const { unmount } = await setup({ mode, hour12: true })
			await openPicker()
			expect(box('.np-time-picker-dialog .np-dialog'), mode).toEqual({ width: 304, height: 200 })
			const fields = document.querySelector('.np-time-picker')!.getBoundingClientRect()
			const actions = document.querySelector('.np-dialog-actions')!.getBoundingClientRect()
			expect(Math.round(actions.top - fields.bottom), mode).toBe(8)
			unmount()
		}
	})

	test('narrows the 24 hour scroll and input modal to its 100dp fields', async () => {
		for (const mode of ['scroll', 'input']) {
			const { unmount } = await setup({ mode, hour12: false })
			await openPicker()
			expect(box('.np-time-picker-dialog .np-dialog').width, mode).toBe(240)
			expect(box(mode === 'scroll' ? '.np-time-scroll' : '.np-time-input').width, mode).toBe(100)
			unmount()
		}
	})

	test('leaves 12dp under the vertical dial and 24dp in the wide layout', async () => {
		const gap = () => {
			const body = document.querySelector('.np-time-picker')!.getBoundingClientRect()
			const actions = document.querySelector('.np-dialog-actions')!.getBoundingClientRect()
			return Math.round(actions.top - body.bottom)
		}
		const vertical = await setup({ hour12: true })
		await openPicker()
		expect(gap()).toBe(12)
		vertical.unmount()

		await setup({ hour12: true, layout: 'horizontal' })
		await openPicker()
		expect(gap()).toBe(24)
	})

	test('sets the numbers of every field in display large', async () => {
		for (const mode of ['dial', 'input', 'scroll']) {
			const { unmount } = await setup({ mode, hour12: true })
			await openPicker()
			const number = document.querySelector<HTMLElement>(
				mode === 'dial'
					? '.np-time-field span'
					: mode === 'input'
						? '.np-time-input input'
						: '.np-scroll-field-value.np-active',
			)!
			const style = getComputedStyle(number)
			expect([style.fontSize, style.lineHeight, style.fontWeight], mode).toEqual([
				'57px',
				'64px',
				'500',
			])
			unmount()
		}
	})

	test('leaves room for the focus ring of a field at the edge', async () => {
		await setup({ hour12: true, layout: 'vertical' })
		await openPicker()
		const scroller = document.querySelector('.np-dialog-scroller')!.getBoundingClientRect()
		const field = document.querySelector('.np-time-field')!.getBoundingClientRect()
		// 3px of ring 2px out, growing to 6px as it comes in.
		expect(field.left - scroller.left).toBeGreaterThanOrEqual(8)
		expect(field.top - scroller.top).toBeGreaterThanOrEqual(8)
	})

	test('rounds an unchosen day period to half its height, as Button and IconButton do', async () => {
		const radius = (name: string) => getComputedStyle(radio(name).element()).borderRadius
		const vertical = await setup({ hour12: true })
		await openPicker()
		expect(radius('AM')).toBe('28px')
		expect(radius('PM')).toBe('16px')
		vertical.unmount()

		await setup({ hour12: true, layout: 'horizontal' })
		await openPicker()
		expect(radius('AM')).toBe('20px')
		expect(radius('PM')).toBe('12px')
	})

	test('centres the fields and the day period beside the wide dial', async () => {
		await setup({ hour12: true, layout: 'horizontal' })
		await openPicker()
		const fields = document.querySelector('.np-time-picker-fields')!.getBoundingClientRect()
		const face = dial()!.getBoundingClientRect()
		expect(Math.round(fields.top + fields.height / 2)).toBe(Math.round(face.top + face.height / 2))
		expect(Math.round(fields.height)).toBe(176)
	})

	test('auto picks the vertical dial in a tall phone sized window', async () => {
		await windowOf(412, 900)
		await setup({ hour12: true, layout: 'auto' })
		await openPicker()
		expect(panel()!.classList.contains('np-horizontal')).toBe(false)
		expect(dial()).not.toBeNull()
	})

	test('auto picks the horizontal dial in a wide window, as the spec does at larger breakpoints', async () => {
		await windowOf(1024, 900)
		await setup({ hour12: true, layout: 'auto' })
		await openPicker()
		expect(panel()!.classList.contains('np-horizontal')).toBe(true)
	})

	test('auto turns the dial horizontal when the window is too short for the vertical one', async () => {
		await windowOf(700, 480)
		await setup({ hour12: true, layout: 'auto' })
		await openPicker()
		expect(panel()!.classList.contains('np-horizontal')).toBe(true)
		const scroller = document.querySelector<HTMLElement>('.np-dialog-scroller')!
		expect(scroller.scrollHeight).toBe(scroller.clientHeight)
	})

	test('auto shows the scroll fields when no dial fits, and keeps the dial as the mode', async () => {
		await windowOf(412, 400)
		await setup({ hour12: true, layout: 'auto' })
		await openPicker()
		expect(dial()).toBeNull()
		await expect.element(page.getByRole('spinbutton', { name: 'Hour' })).toBeInTheDocument()
		await expect.element(page.getByTestId('bound-mode')).toHaveTextContent('dial')

		await action('Toggle input picker').click()
		await expect.element(page.getByRole('textbox', { name: 'Hour' })).toBeInTheDocument()
		await action('Toggle scroll picker').click()
		await expect.element(page.getByRole('spinbutton', { name: 'Hour' })).toBeInTheDocument()
		await expect.element(page.getByTestId('bound-mode')).toHaveTextContent('dial')

		await page.viewport(412, 900)
		await expect.poll(() => !!dial()).toBe(true)
	})

	test('a fixed layout keeps the dial, whatever the window', async () => {
		await windowOf(412, 400)
		await setup({ hour12: true, layout: 'vertical' })
		await openPicker()
		expect(dial()).not.toBeNull()
	})
})

describe('dial', async () => {
	test('opens on the value it was given', async () => {
		await setup({ hour12: true })
		await openPicker()
		await expect.element(selector('Hour, 02')).toBeInTheDocument()
		await expect.element(selector('Minute, 30')).toBeInTheDocument()
	})

	test('opens on the hour, then moves on to the minute once the finger lifts', async () => {
		await setup({ hour12: true })
		await openPicker()
		await expect.element(selector('Hour, 02')).toHaveAttribute('aria-pressed', 'true')

		tap(3 / 12)
		await expect.element(selector('Hour, 03')).toHaveAttribute('aria-pressed', 'false')
		await expect.element(selector('Minute, 30')).toHaveAttribute('aria-pressed', 'true')
	})

	test('leaves the hour alone for a keyboard user, who may still be adjusting it', async () => {
		await setup({ hour12: true })
		await openPicker()

		const two = page.getByRole('option', { name: 'Hour 2 of 12', exact: true }).element()
		;(two as HTMLElement).focus()
		await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}')

		await expect.element(selector('Hour, 05')).toHaveAttribute('aria-pressed', 'true')
		await expect.poll(() => document.activeElement?.getAttribute('aria-label')).toBe('Hour 5 of 12')
	})

	test('moves on to the minute when the hour is chosen with Enter', async () => {
		await setup({ hour12: true })
		await openPicker()

		const five = page.getByRole('option', { name: 'Hour 5 of 12', exact: true }).element()
		;(five as HTMLElement).focus()
		await userEvent.keyboard('{Enter}')

		await expect.element(selector('Minute, 30')).toHaveAttribute('aria-pressed', 'true')
		await expect
			.poll(() => document.activeElement?.getAttribute('aria-label'))
			.toBe('Minute 30 of 60')
	})

	test('puts the focus on the hour field when it opens', async () => {
		await setup({ hour12: true })
		await openPicker()
		await expect.poll(() => document.activeElement?.getAttribute('aria-label')).toBe('Hour, 02')
	})

	test('hands the keyboard on to the dial from a field with Enter', async () => {
		await setup({ hour12: true })
		await openPicker()
		;(selector('Minute, 30').element() as HTMLElement).focus()
		await userEvent.keyboard('{Enter}')

		await expect
			.poll(() => document.activeElement?.getAttribute('aria-label'))
			.toBe('Minute 30 of 60')
	})

	test('switching field by hand moves the dial to that field', async () => {
		await setup({ hour12: true })
		await openPicker()
		await selector('Minute, 30').click()
		await expect.element(page.getByRole('listbox', { name: 'Select minute' })).toBeInTheDocument()
	})

	test('the period selector moves the value across the half of the day', async () => {
		await setup({ hour12: true })
		await openPicker()
		await radio('AM').click()
		await expect.element(selector('Hour, 02')).toBeInTheDocument()

		await action('OK').click()
		await expect.element(boundValue()).toHaveTextContent('02:30')
	})

	test('moves the day period with the arrow keys', async () => {
		await setup({ hour12: true })
		await openPicker()
		;(radio('PM').element() as HTMLElement).focus()

		await userEvent.keyboard('{ArrowUp}')
		await expect.element(radio('AM')).toHaveAttribute('aria-checked', 'true')
		await expect.poll(() => document.activeElement).toBe(radio('AM').element())
		await userEvent.keyboard('{ArrowRight}')
		await expect.element(radio('PM')).toHaveAttribute('aria-checked', 'true')
		await userEvent.keyboard('{ArrowLeft}')
		await expect.element(radio('AM')).toHaveAttribute('aria-checked', 'true')
		await userEvent.keyboard('{ArrowDown}')
		await expect.element(radio('PM')).toHaveAttribute('aria-checked', 'true')
	})

	test('swaps left and right for the day period in a right-to-left layout', async () => {
		document.documentElement.dir = 'rtl'
		onTestFinished(() => document.documentElement.removeAttribute('dir'))
		await setup({ hour12: true, layout: 'horizontal' })
		await openPicker()
		// Side by side, AM comes first and so sits on the right.
		const am = radio('AM').element().getBoundingClientRect()
		const pm = radio('PM').element().getBoundingClientRect()
		expect(am.left).toBeGreaterThan(pm.left)
		;(radio('PM').element() as HTMLElement).focus()

		await userEvent.keyboard('{ArrowRight}')
		await expect.element(radio('AM')).toHaveAttribute('aria-checked', 'true')
		await userEvent.keyboard('{ArrowLeft}')
		await expect.element(radio('PM')).toHaveAttribute('aria-checked', 'true')
		// Up and down keep their meaning.
		await userEvent.keyboard('{ArrowUp}')
		await expect.element(radio('AM')).toHaveAttribute('aria-checked', 'true')
	})
})

describe('input mode', async () => {
	test('swaps the dial for two fields, and back again', async () => {
		await setup({ hour12: true })
		await openPicker()
		await expect.poll(() => !!dial()).toBe(true)

		await action('Toggle input picker').click()
		await expect.poll(() => !!dial()).toBe(false)
		await expect.element(page.getByRole('textbox', { name: 'Hour' })).toBeInTheDocument()
		await expect.element(page.getByRole('textbox', { name: 'Minute' })).toBeInTheDocument()

		await action('Toggle dial picker').click()
		await expect.poll(() => !!dial()).toBe(true)
	})

	test('a switch of view morphs the size of the panel', async () => {
		// The test browser runs with reduced motion, which skips the morph.
		const matchMedia = window.matchMedia.bind(window)
		vi.spyOn(window, 'matchMedia').mockImplementation((query) =>
			query.includes('reduce') ? { ...matchMedia(query), matches: false } : matchMedia(query),
		)
		onTestFinished(() => {
			vi.restoreAllMocks()
		})
		await setup({ mode: 'input' })
		await openPicker()
		const heights = () =>
			panel()!
				.getAnimations()
				.flatMap((animation) => (animation.effect as KeyframeEffect).getKeyframes())
				.map((frame) => Number.parseFloat(String(frame.height)))

		await action('Toggle dial picker').click()

		const [from, to] = heights()
		expect(to).toBeGreaterThan(from)
	})

	test('is the 100 by 120 field of the spec', async () => {
		await setup({ mode: 'input', hour12: true })
		await openPicker()
		expect(box('.np-time-input')).toEqual({ width: 100, height: 120 })
	})

	test('leaves 16dp between the fields for the colon', async () => {
		await setup({ mode: 'input', hour12: true })
		await openPicker()
		expect(box('.np-time-separator').width).toBe(16)
	})

	test('puts the focus on the hour when it opens', async () => {
		await setup({ mode: 'input', hour12: true })
		await openPicker()
		await expect.poll(() => document.activeElement?.getAttribute('aria-label')).toBe('Hour')
	})

	test('takes a typed hour and minute', async () => {
		await setup({ mode: 'input', hour12: false, value: '00:00' })
		await openPicker()

		await page.getByRole('textbox', { name: 'Hour' }).fill('18')
		await page.getByRole('textbox', { name: 'Minute' }).fill('45')
		await action('OK').click()
		await expect.element(boundValue()).toHaveTextContent('18:45')
	})

	test('holds an hour the clock cannot reach out of the value', async () => {
		await setup({ mode: 'input', hour12: false, value: '10:00' })
		await openPicker()

		const hour = page.getByRole('textbox', { name: 'Hour' })
		await hour.fill('99')
		await expect.element(hour).toHaveAttribute('aria-invalid', 'true')

		await action('OK').click()
		await expect.element(boundValue()).toHaveTextContent('10:00')
	})

	test('moves on to the minute once the hour is whole', async () => {
		await setup({ mode: 'input', hour12: false, value: '00:00' })
		await openPicker()

		await page.getByRole('textbox', { name: 'Hour' }).fill('11')
		await expect.poll(() => document.activeElement?.getAttribute('aria-label')).toBe('Minute')
	})
})

describe('scroll mode', async () => {
	test('shows two scroll fields on the value it was given', async () => {
		await setup({ mode: 'scroll', hour12: true })
		await openPicker()
		await expect.element(spinbutton('Hour')).toHaveAttribute('aria-valuenow', '2')
		await expect.element(spinbutton('Minute')).toHaveAttribute('aria-valuenow', '30')
		expect(dial()).toBeNull()
		await expect.poll(() => document.activeElement?.getAttribute('aria-label')).toBe('Hour')
	})

	test('turns the hour with the arrow keys and commits it on OK', async () => {
		await setup({ mode: 'scroll', hour12: true })
		await openPicker()
		;(spinbutton('Hour').element() as HTMLElement).focus()
		await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}')
		await expect.element(spinbutton('Hour')).toHaveAttribute('aria-valuenow', '5')

		await action('OK').click()
		await expect.element(boundValue()).toHaveTextContent('17:30')
	})

	test('toggles to the input and back to the scroll fields', async () => {
		await setup({ mode: 'scroll', hour12: true })
		await openPicker()

		await action('Toggle input picker').click()
		await expect.element(page.getByRole('textbox', { name: 'Hour' })).toBeInTheDocument()
		await expect.element(page.getByTestId('bound-mode')).toHaveTextContent('input')

		await action('Toggle scroll picker').click()
		await expect.element(spinbutton('Hour')).toBeInTheDocument()
		await expect.element(page.getByTestId('bound-mode')).toHaveTextContent('scroll')
	})
})

describe('bounds', async () => {
	test('pulls a pick back inside the range rather than taking it', async () => {
		await setup({ hour12: false, min: '09:00', max: '17:00', value: '10:00' })
		await openPicker()

		tap(3 / 12, 0.454)
		await expect.element(selector('Hour, 09')).toBeInTheDocument()
	})

	test('takes a half of the day out of reach when no hour of it is left', async () => {
		await setup({ hour12: true, min: '13:00', max: '17:00', value: '14:00' })
		await openPicker()
		await expect.element(radio('AM')).toBeDisabled()
		await expect.element(radio('PM')).not.toBeDisabled()
	})

	test('refuses a time that isTimeEnabled turns down', async () => {
		await setup({
			hour12: false,
			value: '10:30',
			isTimeEnabled: (minutes: number) => minutes % 60 === 0,
		})
		await openPicker()
		await expect.element(action('OK')).toBeDisabled()
	})
})

describe('confirming', async () => {
	test('holds the value back until OK, and reports each change on the way', async () => {
		await setup({ hour12: true })
		await openPicker()

		tap(5 / 12)
		await expect.element(boundValue()).toHaveTextContent('14:30')
		await expect
			.poll(() => Number(page.getByTestId('changes').element().textContent))
			.toBeGreaterThan(0)
		await expect.element(page.getByTestId('last-change')).toHaveTextContent('17:30')

		await action('OK').click()
		await expect.element(boundValue()).toHaveTextContent('17:30')
		await expect.element(page.getByTestId('confirms')).toHaveTextContent('1')
	})

	test('leaves the value as it was on cancel', async () => {
		await setup({ hour12: true })
		await openPicker()

		tap(5 / 12)
		await action('Cancel').click()
		await expectClosed()
		await expect.element(boundValue()).toHaveTextContent('14:30')
		await expect.element(page.getByTestId('cancels')).toHaveTextContent('1')
	})

	test('cancels when it closes any way but through OK, as the date pickers do', async () => {
		await setup({ hour12: true })
		await openPicker()
		await userEvent.keyboard('{Escape}')
		await expectClosed()
		await expect.element(page.getByTestId('cancels')).toHaveTextContent('1')

		await openPicker()
		await action('OK').click()
		await expectClosed()
		await expect.element(page.getByTestId('cancels')).toHaveTextContent('1')
		await expect.element(page.getByTestId('confirms')).toHaveTextContent('1')
	})

	test('reopens on the committed value rather than the one that was abandoned', async () => {
		await setup({ hour12: true })
		await openPicker()
		tap(5 / 12)
		await action('Cancel').click()
		await expectClosed()

		await openPicker()
		await expect.element(selector('Hour, 02')).toBeInTheDocument()
	})

	test('carries the value in a hidden input for a form to submit', async () => {
		await setup({ name: 'meeting' })
		const hidden = document.querySelector<HTMLInputElement>('input.np-time-picker-value')!
		expect(hidden.name).toBe('meeting')
		expect(hidden.value).toBe('14:30')
	})
})

describe('open and close', async () => {
	test('open is bindable in both directions', async () => {
		await setup()
		const state = page.getByTestId('bound-open')
		await expect.element(state).toHaveTextContent('false')

		await openPicker()
		await expect.element(state).toHaveTextContent('true')

		await userEvent.keyboard('{Escape}')
		await expectClosed()
		await expect.element(state).toHaveTextContent('false')
	})

	test('shows the issues it is handed', async () => {
		await setup({ issues: [{ message: 'Outside opening hours.' }] })
		await openPicker()
		await expect.element(page.getByRole('alert')).toHaveTextContent('Outside opening hours.')
	})
})
