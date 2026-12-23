<script lang="ts">
	import { List, ListItem } from '#lib/index.js'
	import { Icon } from '#lib/icons/index.js'
</script>

<List style="width:300px;max-width:100%">
	<ListItem>
		Account
		{#snippet start()}
			<Icon>person</Icon>
		{/snippet}
	</ListItem>
	<ListItem>
		Settings
		{#snippet start()}
			<Icon>settings</Icon>
		{/snippet}
	</ListItem>
	<ListItem>
		Sign out
		{#snippet start()}
			<Icon>logout</Icon>
		{/snippet}
	</ListItem>
</List>
