import { describe, expect, test } from 'vitest'
import { createRawSnippet } from 'svelte'
import { userEvent } from 'vitest/browser'
import { render } from 'vitest-browser-svelte'
import NativeSelect from './NativeSelect.svelte'
import Harness from './NativeSelectHarness.test.svelte'

const select = () => document.querySelector<HTMLSelectElement>('select')!

describe('NativeSelect', async () => {
	test('keeps a consumer aria-describedby alongside the supporting text', async () => {
		await render(NativeSelect, {
			label: 'Fruit',
			supportingText: 'Pick one',
			'aria-describedby': 'outside-hint',
		})

		const describedby = select().getAttribute('aria-describedby')!
		expect(describedby).toContain('outside-hint')
		expect(describedby).toMatch(/supporting-text-/)
	})

	test('keeps a consumer aria-describedby alongside an error message', async () => {
		await render(NativeSelect, {
			label: 'Fruit',
			issues: [{ message: 'Required' }],
			'aria-describedby': 'outside-hint',
			'aria-errormessage': 'outside-error',
		})

		expect(select().getAttribute('aria-describedby')).toContain('outside-hint')
		const errormessage = select().getAttribute('aria-errormessage')!
		expect(errormessage).toContain('outside-error')
		expect(errormessage).toMatch(/supporting-text-/)
	})

	test('issues alone switch on the error state', async () => {
		await render(NativeSelect, { label: 'Fruit', issues: [{ message: 'Required' }] })

		expect(select().getAttribute('aria-invalid')).toBe('true')
		const errormessage = select().getAttribute('aria-errormessage')!
		expect(document.getElementById(errormessage)?.textContent?.trim()).toBe('Required')
	})
})

describe('NativeSelect filled', async () => {
	test('shows the chosen option over its container', async () => {
		await render(NativeSelect, {
			label: 'Fruit',
			variant: 'filled',
			value: 'apple',
			children: createRawSnippet(() => ({
				render: () => '<option value="apple">Apple</option>',
			})),
		})

		// Hit testing follows the paint order, once the container can be hit at all.
		document.querySelector<HTMLElement>('.np-field-background')!.style.pointerEvents = 'auto'
		const box = select().getBoundingClientRect()
		const top = document.elementFromPoint(box.left + 24, box.top + box.height * 0.7)
		expect(top === select() || select().contains(top)).toBe(true)
	})
})

describe('NativeSelect menuVariant', async () => {
	const open = async (menuVariant?: 'baseline') => {
		await render(Harness, { menuVariant })
		await userEvent.click(select())
		await expect.poll(() => select().matches(':open')).toBe(true)
		const picker = getComputedStyle(select(), '::picker(select)')
		return { picker, options: [...select().options] }
	}
	const corners = (option: HTMLOptionElement) => {
		const style = getComputedStyle(option)
		return [style.borderStartStartRadius, style.borderEndStartRadius]
	}
	const colorOf = (token: string) => {
		const probe = document.createElement('div')
		probe.style.color = `var(${token})`
		document.body.append(probe)
		const { color } = getComputedStyle(probe)
		probe.remove()
		return color
	}

	test('the picker looks like an expressive menu by default', async () => {
		const { picker, options } = await open()

		expect(picker.borderTopLeftRadius).toBe('16px')
		expect(options.map((option) => option.offsetHeight)).toEqual([44, 44, 44])
		await expect.poll(() => corners(options[1])).toEqual(['12px', '12px'])
		expect(corners(options[0])).toEqual(['12px', '4px'])
		expect(corners(options[2])).toEqual(['4px', '12px'])
		expect(getComputedStyle(options[1]).color).toBe(colorOf('--np-color-on-tertiary-container'))
	})

	test('baseline goes back to square options', async () => {
		const { picker, options } = await open('baseline')

		expect(picker.borderTopLeftRadius).toBe('4px')
		expect(options.map((option) => option.offsetHeight)).toEqual([48, 48, 48])
		expect(getComputedStyle(options[1]).color).toBe(colorOf('--np-color-on-secondary-container'))
	})
})
