<script lang="ts">
	import { Divider, List, ListItem } from '#lib/index.js'
	import { Icon } from '#lib/icons/index.js'

	let page = $state('Account')
</script>

<List
	variant="baseline"
	selection="single"
	aria-label="Settings"
	style="width:300px;max-width:100%"
>
	<ListItem selected={page === 'Account'} onclick={() => (page = 'Account')}>
		Account
		{#snippet start()}<Icon>person</Icon>{/snippet}
	</ListItem>
	<ListItem selected={page === 'Language'} onclick={() => (page = 'Language')}>
		Language
		{#snippet start()}<Icon>language</Icon>{/snippet}
	</ListItem>
	<Divider />
	<ListItem selected={page === 'About'} onclick={() => (page = 'About')}>
		About
		{#snippet start()}<Icon>info</Icon>{/snippet}
	</ListItem>
</List>
