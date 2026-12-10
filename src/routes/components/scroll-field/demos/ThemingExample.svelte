<script lang="ts">
	import { ScrollField } from '#lib/index.js'

	let value = $state(7)
</script>

<ScrollField
	bind:value
	max={23}
	loop
	aria-label="Hour"
	--np-scroll-field-container-color="var(--np-color-secondary-container)"
	--np-scroll-field-selected-label-color="var(--np-color-on-secondary-container)"
	--np-scroll-field-unselected-label-color="var(--np-color-secondary)"
	--np-scroll-field-container-height="9rem"
/>
