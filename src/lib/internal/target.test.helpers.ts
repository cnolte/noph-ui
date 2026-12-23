/**
 * How many pixels across and down the center of the element a click reaches it. The element needs
 * room around it: past the edge of the viewport there is nothing to hit.
 */
export const targetSize = (element: Element) => {
	const box = element.getBoundingClientRect()
	const x = Math.floor(box.left + box.width / 2)
	const y = Math.floor(box.top + box.height / 2)
	const reach = (dx: number, dy: number) => {
		let pixels = 0
		while (
			element.contains(document.elementFromPoint(x + dx * (pixels + 1), y + dy * (pixels + 1)))
		)
			pixels++
		return pixels
	}
	return { width: reach(-1, 0) + 1 + reach(1, 0), height: reach(0, -1) + 1 + reach(0, 1) }
}
