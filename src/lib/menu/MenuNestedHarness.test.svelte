<script lang="ts">
	import SplitButton from '#lib/button/SplitButton.svelte'
	import Select from '#lib/select/Select.svelte'
	import Menu from './Menu.svelte'
	import MenuGroup from './MenuGroup.svelte'
	import MenuItem from './MenuItem.svelte'

	const options = ['a', 'b'].map((value) => ({ value, label: value }))
</script>

<Menu class="outer" popover="manual" color="vibrant">
	<Select label="Baseline" {options} value="a" menuVariant="baseline" />
	<SplitButton label="Save">
		{#snippet menu()}
			<MenuGroup label="Copies"><MenuItem>Save a copy</MenuItem></MenuGroup>
			<MenuGroup><MenuItem disabled>Export</MenuItem></MenuGroup>
		{/snippet}
	</SplitButton>
</Menu>
