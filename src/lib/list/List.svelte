<script lang="ts">
	import { arrowKeyNav, rovingTabindex } from '#lib/keyboard-nav.js'
	import { setListContext } from './context.js'
	import type { ListProps } from './types.js'

	let {
		element = $bindable(),
		selection,
		variant = 'expressive',
		segmented = false,
		children,
		...attributes
	}: ListProps = $props()

	let expressive = $derived(variant === 'expressive')

	setListContext({
		get selection() {
			return selection
		},
		get variant() {
			return variant
		},
	})

	// The actions in a list share one tab stop, on the selected item or else the first. ↓ and → move
	// to the next action, ↑ and ← back, wrapping at the ends.
	const ACTIONS = "a[href], button, input:not([type='hidden']), select, textarea"
	const roving = rovingTabindex(ACTIONS, {
		current: "[aria-selected='true'], [aria-current]:not([aria-current='false']), .selected",
		currentAttrs: ['aria-selected', 'aria-current', 'class'],
	})
	const arrows = arrowKeyNav(ACTIONS, 'both')
</script>

<ul
	bind:this={element}
	role={selection ? 'listbox' : undefined}
	aria-multiselectable={selection === 'multiple' ? 'true' : undefined}
	{...attributes}
	class={[
		expressive && 'np-list-expressive',
		expressive && segmented && 'np-list-segmented',
		attributes.class,
	]}
	{@attach roving}
	onkeydown={(event) => {
		attributes.onkeydown?.(event)
		if (event.defaultPrevented) return
		arrows(event)
		// Every action follows Space and Enter, links included.
		const target = event.target
		if (event.key === ' ' && target instanceof HTMLAnchorElement && target.matches(ACTIONS)) {
			event.preventDefault()
			target.click()
		}
	}}
>
	{#if children}
		{@render children()}
	{/if}
</ul>

<style>
	ul {
		list-style-type: none;
		padding: 0;
		margin: 0;
	}

	/* Expressive: a 16dp container with 4dp items, whose outer corners follow the container. An
	   item rounds off to 12dp on hover, and to 16dp on focus, on press and when selected. */
	.np-list-expressive {
		--_outer: var(--np-list-container-shape, var(--np-shape-corner-large));
		display: flex;
		flex-direction: column;
		border-radius: var(--_outer);
		background-color: var(
			--np-list-container-color,
			var(--_list-container-color, var(--np-color-surface))
		);
	}
	/* The items are found by class: custom properties on a ListItem put a wrapper element around it,
	   which is also why :first-child and :last-child have to look at the wrapper. */
	.np-list-expressive :global(.np-list-item-expressive) {
		display: flex;
	}
	.np-list-expressive :global(.np-list-item-expressive > .np-item) {
		--_radius: var(--np-list-item-shape, var(--np-shape-corner-extra-small));
		--_start: var(--_radius);
		--_end: var(--_radius);
		border-start-start-radius: var(--_start);
		border-start-end-radius: var(--_start);
		border-end-start-radius: var(--_end);
		border-end-end-radius: var(--_end);
		padding-block: var(--np-list-item-padding-block, 0.625rem);
		gap: var(--np-item-gap, 0.75rem);
	}
	/* 12px around text with supporting text, so three lines come to 88px. */
	.np-list-expressive :global(.np-list-item-expressive > .np-item:has(.np-item-supporting-text)) {
		padding-block: var(--np-list-item-padding-block, 0.75rem);
	}
	.np-list-expressive :global(.np-list-item-expressive > .np-item:not(.selected)) {
		background-color: var(--np-item-container-color, transparent);
	}
	.np-list-expressive :global(.np-list-item-expressive > .np-item:where(:not(.disabled):hover)) {
		--_radius: var(--np-list-item-hover-shape, var(--np-shape-corner-medium));
	}
	.np-list-expressive
		:global(
			.np-list-item-expressive:where(:first-child:not(svelte-css-wrapper:not(:first-child) > *))
				> .np-item
		) {
		--_start: var(--_outer);
	}
	.np-list-expressive
		:global(
			.np-list-item-expressive:where(:last-child:not(svelte-css-wrapper:not(:last-child) > *))
				> .np-item
		) {
		--_end: var(--_outer);
	}
	.np-list-expressive
		:global(.np-list-item-expressive > .np-item:is(:focus-visible, :active, .selected)) {
		--_radius: var(--np-list-item-active-shape, var(--np-shape-corner-large));
		--_start: var(--_radius);
		--_end: var(--_radius);
	}
	.np-list-expressive :global(.np-list-item-expressive > .np-item.selected) {
		--_item-variant-color: var(
			--np-item-selected-label-text-color,
			var(--np-color-on-secondary-container)
		);
	}

	/* Segmented: every item has a container of its own, 2dp apart. */
	.np-list-segmented {
		gap: var(--np-list-segmented-gap, 2px);
		background-color: transparent;
	}
	.np-list-segmented :global(.np-list-item-expressive > .np-item:not(.selected)) {
		background-color: var(--np-item-container-color, var(--np-color-surface));
	}

	@media (prefers-reduced-motion: no-preference) {
		.np-list-expressive :global(.np-list-item-expressive > .np-item) {
			transition:
				border-radius var(--np-motion-expressive-fast-spatial),
				background-color var(--np-motion-expressive-fast-effects);
		}
	}
</style>
