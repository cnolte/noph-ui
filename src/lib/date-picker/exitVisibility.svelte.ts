import { afterExit } from '#lib/animation.js'

interface PendingExit {
	cancel: () => void
	onDone?: () => void
}

/** Keeps a picker's content drawn while its container plays the exit animation. */
export class ExitVisibility {
	// Only `show` and a finished exit change it.
	#visible = $state(false)
	#pending: PendingExit | undefined

	// Create it while the component initialises, so an exit still running stops when it unmounts.
	constructor() {
		$effect(() => () => this.#pending?.cancel())
	}

	get visible() {
		return this.#visible
	}

	show() {
		// Opened again while the last close still animates: its cleanup runs now, so the new
		// opening starts from the state a finished close leaves.
		const unfinished = this.#pending
		this.#pending = undefined
		unfinished?.cancel()
		unfinished?.onDone?.()
		this.#visible = true
	}

	scheduleExit(element: Element | undefined, onDone?: () => void) {
		const exit: PendingExit = { cancel: () => {}, onDone }
		this.#pending = exit
		exit.cancel = afterExit(element, () => {
			if (this.#pending === exit) this.#pending = undefined
			this.#visible = false
			onDone?.()
		})
	}
}
