import { describe, expect, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import Harness from './ScrollFieldHarness.test.svelte'

const setup = (props: Record<string, unknown> = {}) =>
	render(Harness, { min: 0, max: 23, value: 7, ...props })

const field = () => document.querySelector<HTMLElement>('.np-scroll-field')!
const spinbutton = () => page.getByRole('spinbutton', { name: 'Hour' })
const boundValue = () => page.getByTestId('bound-value')
const changes = () => page.getByTestId('changes')
const activeText = () =>
	document.querySelector('.np-scroll-field-value.np-active')?.textContent?.trim()

/** The value text of the row in the middle of the field, read from where it is drawn. */
const centredText = () => {
	const box = field().getBoundingClientRect()
	const middle = box.top + box.height / 2
	const rows = [...field().querySelectorAll<HTMLElement>('.np-scroll-field-value')]
	const hit = rows.find((row) => {
		const rect = row.getBoundingClientRect()
		return rect.top <= middle && rect.bottom >= middle
	})
	return hit?.textContent?.trim()
}

const pad = (input: number) => `${input}`.padStart(2, '0')

/** Turns the wheel over the field, and tells whether the browser may still scroll the page. */
const turn = (deltaY: number) =>
	field().dispatchEvent(new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true }))

describe('ScrollField', () => {
	test('is a spinbutton that names its value', async () => {
		await setup({ format: pad })
		await expect.element(spinbutton()).toHaveAttribute('aria-valuenow', '7')
		await expect.element(spinbutton()).toHaveAttribute('aria-valuetext', '07')
		await expect.element(spinbutton()).toHaveAttribute('aria-valuemin', '0')
		await expect.element(spinbutton()).toHaveAttribute('aria-valuemax', '23')
	})

	test('shows its value in the middle', async () => {
		await setup({ format: pad })
		await expect.poll(centredText).toBe('07')
		expect(activeText()).toBe('07')
	})

	test('goes to the value below with ArrowDown and above with ArrowUp', async () => {
		await setup()
		field().focus()

		await userEvent.keyboard('{ArrowDown}')
		await expect.element(boundValue()).toHaveTextContent('8')
		await expect.poll(centredText).toBe('8')

		await userEvent.keyboard('{ArrowUp}{ArrowUp}')
		await expect.element(boundValue()).toHaveTextContent('6')
		await expect.poll(centredText).toBe('6')
		await expect.element(changes()).toHaveTextContent('3')
	})

	test('goes to the first and last value with Home and End', async () => {
		await setup()
		field().focus()

		await userEvent.keyboard('{End}')
		await expect.element(boundValue()).toHaveTextContent('23')

		await userEvent.keyboard('{Home}')
		await expect.element(boundValue()).toHaveTextContent('0')
		await expect.poll(centredText).toBe('0')
	})

	test('stops at the ends without loop', async () => {
		await setup({ value: 0 })
		field().focus()

		await userEvent.keyboard('{ArrowUp}')

		await expect.element(boundValue()).toHaveTextContent('0')
		await expect.element(changes()).toHaveTextContent('0')
	})

	test('runs on from the first value to the last with loop', async () => {
		await setup({ value: 0, loop: true })
		field().focus()

		await userEvent.keyboard('{ArrowUp}')
		await expect.element(boundValue()).toHaveTextContent('23')
		await expect.poll(centredText).toBe('23')

		await userEvent.keyboard('{ArrowDown}{ArrowDown}')
		await expect.element(boundValue()).toHaveTextContent('1')
		await expect.poll(centredText).toBe('1')
	})

	test('skips values out of reach', async () => {
		await setup({ value: 7, isValueEnabled: (input: number) => input !== 8 && input !== 9 })
		field().focus()

		await userEvent.keyboard('{ArrowDown}')

		await expect.element(boundValue()).toHaveTextContent('10')
		await expect.poll(centredText).toBe('10')
	})

	test('selects a neighbouring value on a click', async () => {
		await setup({ format: pad })
		await expect.poll(centredText).toBe('07')
		const below = [...field().querySelectorAll<HTMLElement>('.np-scroll-field-value')].find(
			(row) => row.textContent?.trim() === '08',
		)!

		below.click()

		await expect.element(boundValue()).toHaveTextContent('8')
		await expect.poll(centredText).toBe('08')
	})

	test('follows a value set from outside', async () => {
		await setup()
		await expect.poll(centredText).toBe('7')

		await page.getByTestId('set-ten').click()

		await expect.poll(centredText).toBe('10')
		await expect.element(spinbutton()).toHaveAttribute('aria-valuenow', '10')
	})

	test('takes the value it comes to rest on after a scroll', async () => {
		await setup()
		await expect.poll(centredText).toBe('7')
		const row = field().querySelector<HTMLElement>('.np-scroll-field-value')!.offsetHeight

		field().scrollTop += row * 3

		await expect.element(boundValue()).toHaveTextContent('10')
		await expect.poll(centredText).toBe('10')
	})

	test('follows the wheel and rolls to the nearest value once it stops', async () => {
		await setup({ value: 22, loop: true })
		await expect.poll(centredText).toBe('22')
		const row = field().querySelector<HTMLElement>('.np-scroll-field-value')!.offsetHeight

		// The field scrolls itself, so the page stays put. Quick turns add up to 2.4 rows.
		expect(turn(row * 1.2)).toBe(false)
		turn(row * 1.2)

		await expect.element(boundValue()).toHaveTextContent('0')
		await expect.poll(centredText).toBe('0')
		await expect.poll(() => field().scrollTop % row).toBe(0)
	})

	test('moves one value for a notch too small to reach the next row', async () => {
		await setup()
		await expect.poll(centredText).toBe('7')

		turn(4)

		await expect.element(boundValue()).toHaveTextContent('8')
		await expect.poll(centredText).toBe('8')
	})

	test('moves one value for each slow notch of the wheel', async () => {
		await setup()
		await expect.poll(centredText).toBe('7')

		for (let notch = 0; notch < 3; notch += 1) {
			turn(4)
			await new Promise((resolve) => setTimeout(resolve, 200))
		}

		await expect.element(boundValue()).toHaveTextContent('10')
		await expect.poll(centredText).toBe('10')
	})

	test('moves off a value out of reach once it comes to rest', async () => {
		await setup({ isValueEnabled: (input: number) => input !== 9 })
		await expect.poll(centredText).toBe('7')
		const row = field().querySelector<HTMLElement>('.np-scroll-field-value')!.offsetHeight

		field().scrollTop += row * 2

		// Rests on 9, which is out of reach, so it moves on to 10.
		await expect.poll(centredText).toBe('10')
		await expect.element(boundValue()).toHaveTextContent('10')
	})

	test('picks its size from its longest value', async () => {
		await setup({ min: 0, max: 9999 })
		expect(field().classList).toContain('np-scroll-field-l')
		expect(field().getBoundingClientRect().width).toBeGreaterThanOrEqual(186)
	})

	test('cannot be changed while disabled', async () => {
		await setup({ disabled: true })
		field().focus()

		await userEvent.keyboard('{ArrowDown}')

		await expect.element(boundValue()).toHaveTextContent('7')
		await expect.element(spinbutton()).toHaveAttribute('aria-disabled', 'true')
	})

	test('submits its value under a name', async () => {
		await setup({ name: 'hour' })
		const hidden = document.querySelector<HTMLInputElement>('input[name="hour"]')!
		expect(hidden.value).toBe('7')
	})

	test('keeps a value between two steps until another is picked', async () => {
		await setup({ max: 55, step: 5 })
		await expect.poll(centredText).toBe('5')
		// Longer than the pause after which a scroll counts as resting.
		await new Promise((resolve) => setTimeout(resolve, 300))

		await expect.element(boundValue()).toHaveTextContent('7')
		await expect.element(changes()).toHaveTextContent('0')
	})

	test('submits the value it shows when it has none', async () => {
		await setup({ name: 'hour', value: undefined, min: 3 })
		const hidden = document.querySelector<HTMLInputElement>('input[name="hour"]')!
		expect(hidden.value).toBe('3')
	})

	test('leaves its value out of the form while disabled', async () => {
		await setup({ name: 'hour', disabled: true })
		const hidden = document.querySelector<HTMLInputElement>('input[name="hour"]')!
		expect(hidden.disabled).toBe(true)
	})
})
