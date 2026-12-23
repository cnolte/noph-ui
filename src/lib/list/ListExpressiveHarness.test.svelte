<script lang="ts">
	import List from './List.svelte'
	import ListItem from './ListItem.svelte'
</script>

<!-- A custom property on a component puts a wrapper element around it. -->
<List style="width: 240px">
	<ListItem>First</ListItem>
	<ListItem --np-item-label-text-color="red">Themed</ListItem>
	<ListItem supportingText="Supporting text that is long enough to fill up two lines">
		Three lines
	</ListItem>
	<ListItem --np-item-label-text-color="red">Themed last</ListItem>
</List>
