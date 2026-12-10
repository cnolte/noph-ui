import { onMount } from 'svelte'

export const PRESS_DURATION = 100

/** The pressed state of a shape morph, on for `PRESS_DURATION` after each press. */
export class PressMorph {
	// Only `press` turns it on, and its timeout off again.
	#pressed = $state(false)
	#timeout: ReturnType<typeof setTimeout> | undefined

	// Create it while the component initialises, so a running timeout ends when it unmounts.
	constructor() {
		onMount(() => () => {
			clearTimeout(this.#timeout)
			this.#pressed = false
		})
	}

	get pressed() {
		return this.#pressed
	}

	press() {
		clearTimeout(this.#timeout)
		this.#pressed = true
		this.#timeout = setTimeout(() => (this.#pressed = false), PRESS_DURATION)
	}
}
