import { describe, expect, test } from 'vitest'
import { render } from 'vitest-browser-svelte'
import Slider from './Slider.svelte'

const labelOpen = () => !!document.querySelector('.np-slider-label-anchor:popover-open')

describe('Slider value label', async () => {
	test('shows on keyboard focus', async () => {
		await render(Slider, { labeled: true, value: 50, 'aria-label': 'Volume' })

		document.querySelector<HTMLInputElement>('input')!.focus()

		await expect.poll(labelOpen).toBe(true)
	})

	test('hides again once focus leaves', async () => {
		await render(Slider, { labeled: true, value: 50, 'aria-label': 'Volume' })
		const input = document.querySelector<HTMLInputElement>('input')!

		input.focus()
		await expect.poll(labelOpen).toBe(true)
		input.blur()

		await expect.poll(labelOpen).toBe(false)
	})
})

test('a range without endValue starts its end handle at max', async () => {
	await render(Slider, { range: true, value: 20, 'aria-label': 'Price' })

	expect(document.querySelector<HTMLInputElement>('.np-slider-input-end')!.value).toBe('100')
})
