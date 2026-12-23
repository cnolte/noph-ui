<script lang="ts">
	import NativeSelect from './NativeSelect.svelte'
	import Option from './Option.svelte'
	import type { NativeSelectProps } from './types.js'

	let { menuVariant }: { menuVariant?: NativeSelectProps['menuVariant'] } = $props()
</script>

<NativeSelect label="Fruit" value="banana" {menuVariant}>
	<Option value="apple">Apple</Option>
	<Option value="banana">Banana</Option>
	<Option value="cherry">Cherry</Option>
</NativeSelect>
