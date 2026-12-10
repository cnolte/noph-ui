<script lang="ts">
	import SegmentedButton from './SegmentedButton.svelte'

	let { onsubmit = () => {} }: { onsubmit?: () => void } = $props()
	const options = [{ label: 'Day' }, { label: 'Week' }, { label: 'Month' }]
</script>

<form
	onsubmit={(event) => {
		event.preventDefault()
		onsubmit()
	}}
>
	<SegmentedButton name="range" {options} aria-label="Range" />
</form>
