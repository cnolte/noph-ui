import { describe, expect, test } from 'vitest'
import { typeaheadBuffer, typeaheadMatch } from './keyboard-nav.js'

const key = (char: string, timeStamp: number, extra: Partial<KeyboardEvent> = {}) =>
	({
		key: char,
		timeStamp,
		ctrlKey: false,
		metaKey: false,
		altKey: false,
		...extra,
	}) as KeyboardEvent

describe('typeaheadBuffer', () => {
	test('collects letters typed in quick succession', () => {
		const collect = typeaheadBuffer(500)

		expect(collect(key('b', 1000))).toBe('b')
		expect(collect(key('l', 1200))).toBe('bl')
		expect(collect(key('u', 1600))).toBe('blu')
	})

	test('starts over once the pause is longer than the timeout', () => {
		const collect = typeaheadBuffer(500)

		expect(collect(key('b', 1000))).toBe('b')
		expect(collect(key('l', 1100))).toBe('bl')
		expect(collect(key('b', 1601))).toBe('b')
	})

	test('keeps collecting when the pause equals the timeout', () => {
		const collect = typeaheadBuffer(500)

		collect(key('b', 1000))
		expect(collect(key('o', 1500))).toBe('bo')
	})

	test('ignores keys that are not letters', () => {
		const collect = typeaheadBuffer(500)

		expect(collect(key(' ', 1000))).toBeUndefined()
		expect(collect(key('Enter', 1000))).toBeUndefined()
		expect(collect(key('a', 1000, { ctrlKey: true }))).toBeUndefined()
		expect(collect(key('a', 1000, { metaKey: true }))).toBeUndefined()
		expect(collect(key('a', 1000, { altKey: true }))).toBeUndefined()
	})
})

describe('typeaheadMatch', () => {
	const labels = ['Apple', 'Banana', 'Blueberry', 'Bold', 'Cherry']

	test('a single letter moves to the next label after the current one', () => {
		expect(typeaheadMatch(labels, 0, 'b')).toBe(1)
		expect(typeaheadMatch(labels, 1, 'b')).toBe(2)
		expect(typeaheadMatch(labels, 3, 'b')).toBe(1)
	})

	test('several letters match from the current label itself', () => {
		expect(typeaheadMatch(labels, 1, 'bl')).toBe(2)
		expect(typeaheadMatch(labels, 2, 'bl')).toBe(2)
		expect(typeaheadMatch(labels, 0, 'bo')).toBe(3)
	})

	test('ignores case and surrounding spaces', () => {
		expect(typeaheadMatch(['  Apple', 'BANANA'], 0, 'B')).toBe(1)
		expect(typeaheadMatch(['  Apple', 'BANANA'], 1, 'a')).toBe(0)
	})

	test('wraps around the end of the list', () => {
		expect(typeaheadMatch(labels, 4, 'a')).toBe(0)
	})

	test('repeating one letter cycles through its labels', () => {
		expect(typeaheadMatch(labels, 1, 'bb')).toBe(2)
		expect(typeaheadMatch(labels, 3, 'bbb')).toBe(1)
	})

	test('finds nothing when no label starts with the text', () => {
		expect(typeaheadMatch(labels, 0, 'z')).toBe(-1)
		expect(typeaheadMatch(labels, 0, 'bz')).toBe(-1)
	})
})
