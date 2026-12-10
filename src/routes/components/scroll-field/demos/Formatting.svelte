<script lang="ts">
	import { ScrollField } from '#lib/index.js'

	let month = $state(2)
	let year = $state(2026)
	const months = new Intl.DateTimeFormat('en-US', { month: 'short' })
	const monthName = (index: number) => months.format(new Date(2026, index, 1))
</script>

<ScrollField bind:value={month} max={11} loop format={monthName} aria-label="Month" />
<ScrollField bind:value={year} min={2000} max={2050} aria-label="Year" />
<p class="readout">Month: <code>{month}</code>, year: <code>{year}</code></p>

<style>
	/* A fixed width keeps the demo from shifting when the value gets wider or narrower. */
	.readout {
		inline-size: 6rem;
	}
</style>
