import { afterEach, describe, expect, test } from 'vitest'
import { render } from 'vitest-browser-svelte'
import { rippleHoverColor, ripplePressedColor } from '#lib/internal/colors.test.helpers.js'
import Ripple from './Ripple.svelte'

const root = document.documentElement.style

describe('Ripple', () => {
	afterEach(() => {
		root.removeProperty('color')
		root.removeProperty('--np-ripple-hover-color')
		root.removeProperty('--np-ripple-pressed-color')
	})

	test('takes the content color of the element it is in', async () => {
		root.setProperty('color', 'rgb(1, 2, 3)')
		await render(Ripple)
		expect(rippleHoverColor()).toBe('rgb(1, 2, 3)')
		expect(ripplePressedColor()).toContain('rgb(1, 2, 3)')
	})

	test('its tokens replace the content color', async () => {
		root.setProperty('color', 'rgb(1, 2, 3)')
		root.setProperty('--np-ripple-hover-color', 'rgb(4, 5, 6)')
		root.setProperty('--np-ripple-pressed-color', 'rgb(7, 8, 9)')
		await render(Ripple)
		expect(rippleHoverColor()).toBe('rgb(4, 5, 6)')
		expect(ripplePressedColor()).toContain('rgb(7, 8, 9)')
	})
})
