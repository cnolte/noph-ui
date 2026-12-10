import { expect, test } from '@playwright/test'

test('the time picker takes a time from the scroll fields', async ({ page }) => {
	const errors: string[] = []
	page.on('pageerror', (error) => errors.push(error.message))

	await page.goto('/components/time-picker')
	await expect(page).toHaveTitle('Time pickers - Material 3 time picker for Svelte - Noph UI')
	// The docked picker opens on two scroll fields.
	await expect(page.getByRole('heading', { name: 'Time pickers', level: 1 })).toBeVisible()
	await page.waitForLoadState('networkidle')

	// The field sits inside its label, so the accessible name carries the trailing button and the
	// supporting text after the label text. Match the start of it.
	const input = page.getByRole('textbox', { name: /^Time\b/ }).first()
	await expect(input).toHaveValue('02:30 PM')

	await page.getByRole('button', { name: 'Show time picker' }).first().click()
	// Only the open picker is in the accessibility tree, so the label is enough to find it.
	const panel = page.getByRole('dialog', { name: 'Time', exact: true })
	await expect(panel).toBeVisible()

	const hour = panel.getByRole('spinbutton', { name: 'Hour', exact: true })
	await expect(hour).toBeFocused()
	await page.keyboard.press('ArrowDown')
	await page.keyboard.press('ArrowDown')
	await page.keyboard.press('ArrowDown')
	await expect(hour).toHaveAttribute('aria-valuenow', '5')
	await panel.getByRole('button', { name: 'OK', exact: true }).click()

	await expect(input).toHaveValue('05:30 PM')
	// The Usage demo prints the bound value, so the hidden form input needs no CSS hook.
	await expect(page.getByText('17:30', { exact: true })).toBeVisible()

	expect(errors).toEqual([])
})

test('the dial and the input mode are two ways into the same value', async ({ page }) => {
	const errors: string[] = []
	page.on('pageerror', (error) => errors.push(error.message))

	await page.goto('/components/time-picker')
	await page.waitForLoadState('networkidle')

	// The Modes demo opens the modal on the dial.
	await page.getByRole('button', { name: 'Dial', exact: true }).click()
	const entry = page.getByRole('dialog', { name: 'Select time' })
	await expect(entry).toBeVisible()
	await expect(entry.getByRole('listbox', { name: 'Select hour' })).toBeVisible()

	await entry.getByRole('button', { name: 'Toggle input picker' }).click()
	await expect(entry.getByRole('listbox', { name: 'Select hour' })).toHaveCount(0)

	await entry.getByRole('textbox', { name: 'Hour' }).fill('11')
	await entry.getByRole('textbox', { name: 'Minute' }).fill('45')
	await entry.getByRole('button', { name: 'OK', exact: true }).click()

	await expect(entry).toBeHidden()
	// The Modes demo prints the bound value.
	await expect(page.getByText('11:45', { exact: true })).toBeVisible()
	expect(errors).toEqual([])
})
