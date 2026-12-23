<script lang="ts">
	import { List, ListItem } from '#lib/index.js'
</script>

<List style="width:340px;max-width:100%">
	<ListItem>One line</ListItem>
	<ListItem supportingText="Supporting text">Two lines</ListItem>
	<ListItem
		supportingText="Supporting text that is long enough to wrap onto a second line of its own"
	>
		Three lines
	</ListItem>
</List>
