<script lang="ts">
	import { Button, TimePickerDialog } from '#lib/index.js'
	import type { TimePickerMode } from '#lib/types.js'

	let value = $state<string | undefined>('07:00')
	let open = $state(false)
	let mode = $state<TimePickerMode>('dial')
</script>

<Button variant="outlined" onclick={() => ((mode = 'dial'), (open = true))}>Dial</Button>
<Button variant="outlined" onclick={() => ((mode = 'scroll'), (open = true))}>Scroll</Button>
<Button variant="outlined" onclick={() => ((mode = 'input'), (open = true))}>Input</Button>
<TimePickerDialog bind:value bind:open bind:mode hour12 />
<p>Value: <code>{value ?? 'undefined'}</code></p>
<p>Mode: <code>{mode}</code></p>
