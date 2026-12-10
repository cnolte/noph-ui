<script lang="ts">
	import { ScrollField } from '#lib/index.js'

	let value = $state(3)
</script>

<ScrollField bind:value min={1} max={10} aria-label="Guests" />
<p class="readout">Value: <code>{value}</code></p>

<style>
	/* A fixed width keeps the demo from shifting when the value gets wider or narrower. */
	.readout {
		inline-size: 6rem;
	}
</style>
