<script lang="ts">
	import ChipSet from '#lib/chip/ChipSet.svelte'
	import InputChip from '#lib/chip/InputChip.svelte'
	import TextField from './TextField.svelte'
	import type { TextFieldProps } from './types.js'

	let {
		variant,
		label = 'Emails',
		chips = ['Ada', 'Grace'],
		setStyle,
	}: {
		variant?: TextFieldProps['variant']
		label?: string
		chips?: string[]
		setStyle?: string
	} = $props()
</script>

<TextField {variant} {label} populated={chips.length > 0} style="width: 340px">
	<ChipSet style={setStyle}>
		{#each chips as chip (chip)}
			<InputChip value={chip} />
		{/each}
	</ChipSet>
</TextField>
