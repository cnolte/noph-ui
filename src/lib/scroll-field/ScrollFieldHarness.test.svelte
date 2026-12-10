<script lang="ts">
	import ScrollField from './ScrollField.svelte'
	import type { ScrollFieldProps } from './types.js'

	let { value = $bindable(), ...rest }: ScrollFieldProps = $props()

	let changes = $state(0)
</script>

<ScrollField
	aria-label="Hour"
	style="height: 7.5rem"
	{...rest}
	bind:value
	onchange={() => (changes += 1)}
/>

<output data-testid="bound-value">{value ?? ''}</output>
<output data-testid="changes">{changes}</output>
<button type="button" data-testid="set-ten" onclick={() => (value = 10)}>set 10</button>
