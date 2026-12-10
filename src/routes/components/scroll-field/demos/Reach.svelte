<script lang="ts">
	import { ScrollField } from '#lib/index.js'

	let day = $state(2)
	const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
</script>

<ScrollField
	bind:value={day}
	max={6}
	loop
	format={(index) => weekdays[index]}
	isValueEnabled={(index) => index < 5}
	aria-label="Delivery day"
/>
<ScrollField value={4} max={9} disabled aria-label="Turned off" />
<p class="readout">Day: <code>{weekdays[day]}</code></p>

<style>
	/* A fixed width keeps the demo from shifting when the value gets wider or narrower. */
	.readout {
		inline-size: 6rem;
	}
</style>
