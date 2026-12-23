import { describe, expect, onTestFinished, test } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import { targetSize } from '#lib/internal/target.test.helpers.js'
import Harness from './TimePickerHarness.test.svelte'

const setup = (props: Record<string, unknown> = {}) =>
	render(Harness, { locale: 'en-US', value: '14:30', ...props })

const spinbutton = (name: string) => page.getByRole('spinbutton', { name, exact: true })
const action = (name: string) => page.getByRole('button', { name, exact: true })
const boundValue = () => page.getByTestId('bound-value')
const box = (selector: string) => {
	const rect = document.querySelector<HTMLElement>(selector)!.getBoundingClientRect()
	return { width: Math.round(rect.width), height: Math.round(rect.height) }
}

describe('TimePicker', () => {
	test('is a named group of two scroll fields, without a confirm step', async () => {
		await setup({ hour12: true })
		await expect.element(page.getByRole('group', { name: 'Select time' })).toBeInTheDocument()
		await expect.element(spinbutton('Hour')).toHaveAttribute('aria-valuenow', '2')
		await expect.element(spinbutton('Minute')).toHaveAttribute('aria-valuenow', '30')
		await expect.element(action('OK')).not.toBeInTheDocument()
	})

	test('takes every change as the value at once', async () => {
		await setup({ hour12: true })
		;(spinbutton('Minute').element() as HTMLElement).focus()
		await userEvent.keyboard('{ArrowDown}')

		await expect.element(boundValue()).toHaveTextContent('14:31')
		await expect.element(page.getByTestId('changes')).toHaveTextContent('1')
	})

	test('moves its fields to a value set from outside', async () => {
		await setup({ hour12: false })
		await action('Set to 9:15').click()
		await expect.element(spinbutton('Hour')).toHaveAttribute('aria-valuenow', '9')
		await expect.element(spinbutton('Minute')).toHaveAttribute('aria-valuenow', '15')
		await expect.element(page.getByTestId('changes')).toHaveTextContent('0')
	})

	test('moves across the half of the day with the period buttons', async () => {
		await setup({ hour12: true })
		await page.getByRole('radio', { name: 'AM', exact: true }).click()
		await expect.element(boundValue()).toHaveTextContent('02:30')
	})

	test('toggles between the scroll fields and typed fields, never to a dial', async () => {
		await setup({ hour12: true })
		await action('Toggle input picker').click()
		await expect.element(page.getByRole('textbox', { name: 'Hour' })).toBeInTheDocument()
		await expect.element(page.getByTestId('bound-mode')).toHaveTextContent('input')
		await expect.poll(() => document.activeElement?.getAttribute('aria-label')).toBe('Hour')

		await action('Toggle scroll picker').click()
		await expect.element(spinbutton('Hour')).toBeInTheDocument()
		await expect.element(page.getByTestId('bound-mode')).toHaveTextContent('scroll')
	})

	test('takes a typed time straight away', async () => {
		await setup({ hour12: false, mode: 'input' })
		await page.getByRole('textbox', { name: 'Hour' }).fill('18')
		await expect.element(boundValue()).toHaveTextContent('18:30')
	})

	test('keeps a time that isTimeEnabled turns down out of the value', async () => {
		await setup({
			hour12: false,
			mode: 'input',
			isTimeEnabled: (minutes: number) => minutes % 60 !== 7,
		})
		await page.getByRole('textbox', { name: 'Minute' }).fill('07')

		await expect.element(page.getByRole('alert')).toHaveTextContent('Enter a valid time.')
		await expect.element(boundValue()).toHaveTextContent('14:30')
		await expect.element(page.getByTestId('changes')).toHaveTextContent('0')
	})

	test('leaves the toggle out on request', async () => {
		await setup({ modeToggle: false, hour12: false })
		await expect.element(action('Toggle input picker')).not.toBeInTheDocument()
		expect(document.querySelector('.np-time-picker-side')).toBeNull()
	})

	test('has the taller fields and smaller period buttons of an inline picker', async () => {
		await setup({ hour12: true })
		expect(box('.np-time-scroll').height).toBe(140)
		expect(box('.np-period-option').height).toBe(40)
		expect(box('.np-time-picker-mode-toggle').height).toBeGreaterThanOrEqual(40)
	})

	test('gives its period buttons a 48px target, side by side', async () => {
		document.body.style.padding = '16px'
		onTestFinished(() => {
			document.body.style.removeProperty('padding')
		})
		await setup({ hour12: true })
		for (const name of ['AM', 'PM'])
			expect(targetSize(page.getByRole('radio', { name, exact: true }).element())).toEqual({
				width: 48,
				height: 48,
			})
	})

	test('keeps the mode toggle at the bottom of its column, also without the day period', async () => {
		await setup({ hour12: false })
		const field = document.querySelector('.np-time-scroll')!.getBoundingClientRect()
		const toggle = document
			.querySelector('.np-time-picker-mode-toggle')!
			.closest('.np-time-picker-side > *')!
			.getBoundingClientRect()
		expect(Math.round(toggle.bottom)).toBe(Math.round(field.bottom))
	})

	test('can be turned off', async () => {
		await setup({ disabled: true, hour12: true })
		await expect.element(spinbutton('Hour')).toHaveAttribute('aria-disabled', 'true')
		await expect.element(page.getByRole('radio', { name: 'AM', exact: true })).toBeDisabled()
		await expect.element(action('Toggle input picker')).toBeDisabled()
	})

	test('carries the value in a hidden input for a form to submit', async () => {
		await setup({ name: 'pickup' })
		const hidden = document.querySelector<HTMLInputElement>('input.np-time-picker-value')!
		expect(hidden.name).toBe('pickup')
		expect(hidden.value).toBe('14:30')
	})

	test('submits the time its fields show, inside min and max', async () => {
		await setup({ name: 'pickup', value: '23:00', max: '12:00', hour12: false })
		await expect.element(spinbutton('Hour')).toHaveAttribute('aria-valuenow', '12')
		const hidden = document.querySelector<HTMLInputElement>('input.np-time-picker-value')!
		expect(hidden.value).toBe('12:00')
	})

	test('leaves its value out of the form while disabled', async () => {
		await setup({ name: 'pickup', disabled: true })
		const hidden = document.querySelector<HTMLInputElement>('input.np-time-picker-value')!
		expect(hidden.disabled).toBe(true)
	})

	test('keeps a minute between two steps until another is picked', async () => {
		await setup({ value: '10:07', minuteStep: 5, hour12: false })
		await expect.element(spinbutton('Minute')).toHaveAttribute('aria-valuenow', '7')
		// Longer than the pause after which a scroll field counts as resting.
		await new Promise((resolve) => setTimeout(resolve, 300))

		await expect.element(boundValue()).toHaveTextContent('10:07')
		await expect.element(page.getByTestId('changes')).toHaveTextContent('0')
	})

	test('moves the tab stop to the other period when the selected one is out of reach', async () => {
		await setup({
			value: '09:00',
			hour12: true,
			isTimeEnabled: (minutes: number) => minutes >= 720,
		})
		await expect.element(page.getByRole('radio', { name: 'AM', exact: true })).toBeDisabled()
		await expect
			.element(page.getByRole('radio', { name: 'PM', exact: true }))
			.toHaveAttribute('tabindex', '0')
	})
})
