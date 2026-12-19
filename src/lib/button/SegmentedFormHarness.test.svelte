<script lang="ts">
	import SegmentedButton from './SegmentedButton.svelte'

	let {
		onsubmit = () => {},
		group = $bindable(),
	}: { onsubmit?: () => void; group?: string | number | (string | number)[] | null } = $props()
	const options = [{ label: 'Day' }, { label: 'Week' }, { label: 'Month' }]
</script>

<form
	onsubmit={(event) => {
		event.preventDefault()
		onsubmit()
	}}
>
	<SegmentedButton name="range" {options} aria-label="Range" bind:group />
</form>
<output data-testid="group">{JSON.stringify(group ?? 'undefined')}</output>
