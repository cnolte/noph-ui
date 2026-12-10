<script lang="ts">
	import { TimePicker } from '#lib/index.js'

	let value = $state<string | undefined>('09:30')
</script>

<TimePicker bind:value hour12 aria-label="Pickup time" />
<p>Value: <code>{value ?? 'undefined'}</code></p>
