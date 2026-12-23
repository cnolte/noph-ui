import { describe, expect, test } from 'vitest'
import { render } from 'vitest-browser-svelte'
import Harness from './TextFieldChipsHarness.test.svelte'

const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
const many = Array.from({ length: 300 }, (_, index) => `Person ${index}`)

describe('TextField with a ChipSet', () => {
	test.each([
		{ variant: 'outlined', label: 'People', top: 13, height: 56 },
		{ variant: 'outlined', label: '', top: 13, height: 56 },
		{ variant: 'filled', label: 'People', top: 29, height: 72 },
		{ variant: 'filled', label: '', top: 13, height: 56 },
	] as const)(
		'$variant with label "$label": the chips line up with the input and have room for a focus ring',
		async ({ variant, label, top, height }) => {
			const { rerender } = await render(Harness, { variant, label })

			const chip = box('.np-input-chip')
			const set = box('.np-chip-set-wrapper')
			expect(chip.top - box('.np-field-box').top).toBe(top)
			expect(box('.np-field-box').height).toBe(height)
			expect(chip.top - set.top).toBeGreaterThanOrEqual(8)
			expect(chip.left - set.left).toBeGreaterThanOrEqual(8)
			expect(set.bottom - chip.bottom).toBeGreaterThanOrEqual(8)

			await rerender({ chips: [] })
			expect(box('.np-field-box').height).toBe(height)
		},
	)

	test('a tall chip set grows the field', async () => {
		await render(Harness, { chips: many })

		const set = document.querySelector('.np-chip-set-wrapper')!
		expect(set.scrollHeight).toBe(set.clientHeight)
		expect(box('.np-field-box').bottom).toBeGreaterThan(set.getBoundingClientRect().bottom)
	})

	test('a tall chip set with a limited height scrolls below the label', async () => {
		await render(Harness, { variant: 'filled', chips: many, setStyle: 'max-height: 120px' })

		const set = document.querySelector('.np-chip-set-wrapper')!
		expect(set.scrollHeight).toBeGreaterThan(set.clientHeight)
		// Up to the 8px for a focus ring, the space for the label is outside of what scrolls.
		expect(set.getBoundingClientRect().top - box('.np-field-box').top).toBe(21)
	})
})
