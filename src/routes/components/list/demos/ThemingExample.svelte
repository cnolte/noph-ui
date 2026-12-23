<script lang="ts">
	import { List, ListItem } from '#lib/index.js'
	import { Icon } from '#lib/icons/index.js'
</script>

<List
	style="width:300px;max-width:100%;--np-list-container-shape:1.5rem;--np-list-container-color:var(--np-color-surface-container-lowest)"
>
	<ListItem
		--np-item-container-height="3rem"
		--np-item-label-text-color="var(--np-color-tertiary)"
		--np-item-leading-icon-color="var(--np-color-tertiary)"
	>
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
</List>
