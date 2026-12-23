<script lang="ts">
	import { List, ListItem } from '#lib/index.js'
	import { Icon } from '#lib/icons/index.js'
</script>

<List style="width:300px;max-width:100%">
	<ListItem>Chrome</ListItem>
	<ListItem>Safari</ListItem>
	<ListItem supportingText="Firefox is the spiritual successor of Netscape Navigator.">
		Firefox
	</ListItem>
	<ListItem
		href="https://browserbench.org"
		target="_blank"
		supportingText="This will open a new tab"
	>
		Compare benchmarks
		{#snippet end()}
			<Icon>open_in_new</Icon>
		{/snippet}
	</ListItem>
</List>
