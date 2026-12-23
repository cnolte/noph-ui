<script lang="ts">
	import type { MenuGroupProps } from './types.js'

	let { label, element = $bindable(), children, ...attributes }: MenuGroupProps = $props()

	const uid = $props.id()
</script>

<div
	{...attributes}
	bind:this={element}
	role="group"
	aria-labelledby={label ? `${uid}-label` : attributes['aria-labelledby']}
	class={['np-menu-group', attributes.class]}
>
	{#if label}
		<div id="{uid}-label" class="np-menu-group-label" aria-hidden="true">{label}</div>
	{/if}
	{@render children?.()}
</div>

<style>
	.np-menu-group {
		display: flex;
		flex-direction: column;
	}
	.np-menu-group-label {
		display: flex;
		align-items: center;
		min-height: 2rem;
		padding-inline: var(--np-item-padding-inline, 0.75rem);
		color: var(
			--np-menu-group-label-color,
			var(--_group-label-color, var(--np-color-on-surface-variant))
		);
		font-size: 0.75rem;
		line-height: 1rem;
		font-weight: 500;
		letter-spacing: 0.031rem;
		user-select: none;
	}
</style>
