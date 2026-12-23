<script lang="ts">
	import { Button, Dialog, TextField } from '#lib/index.js'

	let open = $state(false)
	let discardOpen = $state(false)
	let name = $state('')
	let location = $state('')

	const close = () => {
		discardOpen = false
		open = false
		name = ''
		location = ''
	}
</script>

<Button onclick={() => (open = true)}>New event</Button>
<Dialog
	variant="full-screen"
	headline="New event"
	bind:open
	oncancel={(event) => {
		if (!name && !location) return
		event.preventDefault()
		discardOpen = true
	}}
	closedby="closerequest"
>
	{#snippet actions()}
		<Button variant="text" onclick={close}>Save</Button>
	{/snippet}
	<div style="display:grid;gap:1rem">
		<TextField label="Event name" bind:value={name} />
		<TextField label="Location" bind:value={location} />
	</div>
</Dialog>
<Dialog
	headline="Discard changes?"
	supportingText="The event is not saved yet."
	bind:open={discardOpen}
>
	{#snippet actions()}
		<Button variant="text" onclick={() => (discardOpen = false)}>Keep editing</Button>
		<Button variant="text" onclick={close}>Discard</Button>
	{/snippet}
</Dialog>
