<script lang="ts">
	import TimePicker from './TimePicker.svelte'
	import type { InlineTimePickerMode, TimePickerProps } from './types.js'

	let {
		value = $bindable(),
		mode = $bindable<InlineTimePickerMode>('scroll'),
		...rest
	}: TimePickerProps = $props()

	let changes = $state(0)
</script>

<TimePicker bind:value bind:mode {...rest} onchange={() => (changes += 1)} />

<button type="button" onclick={() => (value = '09:15')}>Set to 9:15</button>

<output data-testid="bound-value">{value ?? 'undefined'}</output>
<output data-testid="bound-mode">{mode}</output>
<output data-testid="changes">{changes}</output>
