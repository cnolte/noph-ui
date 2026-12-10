<script lang="ts">
	import { ScrollField } from '#lib/index.js'

	let minute = $state(30)
	const pad = (value: number) => `${value}`.padStart(2, '0')
</script>

<ScrollField bind:value={minute} max={55} step={5} loop format={pad} aria-label="Minute" />
<p class="readout">Minute: <code>{minute}</code></p>

<style>
	/* A fixed width keeps the demo from shifting when the value gets wider or narrower. */
	.readout {
		inline-size: 6rem;
	}
</style>
