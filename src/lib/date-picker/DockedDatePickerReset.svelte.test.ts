import { describe, expect, test } from 'vitest'
import { render } from 'vitest-browser-svelte'
import Form from './DockedDatePickerForm.test.svelte'

const currentForm = () => [...document.querySelectorAll('form')].at(-1)!
const visibleText = (form: HTMLFormElement) =>
	form.querySelector<HTMLInputElement>('input:not([type=hidden])')!.value

const observed = (form: HTMLFormElement) => ({
	submitted: new FormData(form).get('deliveryDate'),
	shows: visibleText(form),
})

describe('DockedDatePicker form reset', async () => {
	test('stops submitting a value once the form is reset', async () => {
		await render(Form, { locale: 'en-US', value: '2025-08-17' })
		const form = currentForm()
		await expect.poll(() => new FormData(form).get('deliveryDate')).toBe('2025-08-17')

		form.reset()

		await expect.poll(() => observed(form)).toEqual({ submitted: '', shows: '' })
	})

	test('falls back to defaultValue, the way a value attribute would', async () => {
		await render(Form, { locale: 'en-US', value: '2025-08-17', defaultValue: '2025-01-02' })
		const form = currentForm()
		await expect.poll(() => new FormData(form).get('deliveryDate')).toBe('2025-08-17')

		form.reset()

		await expect
			.poll(() => observed(form))
			.toEqual({ submitted: '2025-01-02', shows: '01/02/2025' })
	})
})
