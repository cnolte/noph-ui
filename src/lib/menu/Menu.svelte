<script lang="ts">
	import '#lib/internal/exit.css'
	import '#lib/internal/pop-in.css'
	import { exitAnimation } from '#lib/animation.js'
	import { arrowKeyNav, rovingTabindex, typeahead } from '#lib/keyboard-nav.js'
	import { popoverController, syncOpenEffect } from '#lib/popover.svelte.js'
	import { setMenuContext } from './context.js'
	import type { MenuProps } from './types.js'

	const MENU_ITEM_SELECTOR = '[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"]'
	const attach = rovingTabindex(MENU_ITEM_SELECTOR)
	const arrowHandler = arrowKeyNav(MENU_ITEM_SELECTOR)
	const typeaheadHandler = typeahead(
		MENU_ITEM_SELECTOR,
		(item) => (item.querySelector('.np-item-headline') ?? item).textContent ?? '',
	)

	let {
		children,
		element = $bindable(),
		open = $bindable(),
		style,
		popover = 'auto',
		role = 'menu',
		anchor,
		coverAnchor = true,
		variant = 'expressive',
		color = 'standard',
		ontoggle,
		...attributes
	}: MenuProps = $props()

	setMenuContext({
		get variant() {
			return variant
		},
		get color() {
			return color
		},
	})

	let contentHeight = $state(0)
	let innerHeight = $state(0)
	let containerHeight = $state(0)
	let fits = $state(false)

	const controller = popoverController(() => element)

	export const show = () => controller.show()
	export const close = () => controller.close()

	syncOpenEffect(
		() => element,
		() => open,
		show,
		close,
	)

	const calculateTransformOrigin = (anchorRect: DOMRect, menuRect: DOMRect) => {
		const pivot = (anchorStart: number, anchorEnd: number, menuStart: number, menuEnd: number) => {
			if (menuStart >= anchorEnd) return 0
			if (menuEnd <= anchorStart) return 1
			if (menuEnd === menuStart) return 0
			const intersectionCenter =
				(Math.max(anchorStart, menuStart) + Math.min(anchorEnd, menuEnd)) / 2
			return (intersectionCenter - menuStart) / (menuEnd - menuStart)
		}
		const x = pivot(anchorRect.left, anchorRect.right, menuRect.left, menuRect.right)
		const y = pivot(anchorRect.top, anchorRect.bottom, menuRect.top, menuRect.bottom)
		return `${x * 100}% ${y * 100}%`
	}

	const refreshValues = () => {
		if (element && anchor && open) {
			const anchorRect = anchor.getBoundingClientRect()
			const styles = getComputedStyle(element)
			const margin = (parseFloat(styles.marginTop) || 0) + (parseFloat(styles.marginBottom) || 0)
			const wanted = Math.max(contentHeight, element.scrollHeight)
			const room = Math.max(innerHeight - margin, 0)
			const below = Math.max(innerHeight - anchorRect.bottom - margin, 0)
			const above = Math.max(anchorRect.top - margin, 0)
			const overAnchor = coverAnchor && wanted > below && wanted > above && wanted <= room
			element.style.maxHeight = `${Math.floor(overAnchor ? room : Math.max(below, above))}px`
			element.style.transformOrigin = calculateTransformOrigin(
				anchorRect,
				element.getBoundingClientRect(),
			)
		}
	}
	$effect(refreshValues)

	// Scrolling clips the shadows of the groups, so a menu only scrolls when it has to.
	$effect(() => {
		void [contentHeight, containerHeight, innerHeight]
		fits = !!element && element.scrollHeight <= element.clientHeight + 1
	})
</script>

<svelte:window bind:innerHeight onresize={refreshValues} />
<div
	{...attributes}
	{role}
	bind:this={element}
	bind:clientHeight={containerHeight}
	{@attach exitAnimation}
	ontoggle={(event) => {
		let { newState } = event
		open = newState === 'open'
		if (open && role === 'menu') {
			element?.querySelector<HTMLElement>(MENU_ITEM_SELECTOR)?.focus()
		}
		ontoggle?.(event)
	}}
	{popover}
	class={[
		'np-menu-container',
		'np-pop-in',
		!coverAnchor && 'np-menu-no-cover',
		fits && 'np-menu-fits',
		variant === 'expressive' && 'np-menu-expressive',
		variant === 'expressive' && color === 'vibrant' && 'np-menu-vibrant',
		attributes.class,
	]}
	{style}
	onkeydown={(event) => {
		attributes.onkeydown?.(event)
		if (!event.defaultPrevented) arrowHandler(event)
		if (!event.defaultPrevented) typeaheadHandler(event)
		// Links only follow Enter, a menu item follows Space as well.
		const item = event.target
		if (
			!event.defaultPrevented &&
			event.key === ' ' &&
			item instanceof HTMLAnchorElement &&
			item.matches(MENU_ITEM_SELECTOR)
		) {
			event.preventDefault()
			item.click()
		}
	}}
>
	<div {@attach attach} bind:clientHeight={contentHeight} class="np-menu" role="none">
		{@render children?.()}
	</div>
</div>

<style>
	/* A menu can sit inside another one, such as that of a Select. So the rules for the content only
	   reach the menu's own: through child selectors, through classes the items take from the menu's
	   context, and through private properties that every menu sets anew. */
	.np-menu {
		--_divider-margin: 0.5rem;
		overflow-y: auto;
		overflow-x: hidden;
		flex: 1;
		padding: var(--_menu-padding, 0.5rem 0);
	}
	/* Baseline menu items: 48dp high with 12dp at the sides, in action menus and listboxes alike. */
	.np-menu-container:is([role='menu'], [role='listbox']) > .np-menu {
		--np-item-container-height: var(--np-menu-item-container-height, 3rem);
		--np-item-padding-inline: var(--np-menu-item-padding-inline, 0.75rem);
		--np-item-gap: var(--np-menu-item-gap, 0.75rem);
	}
	/* Select and AutoComplete match their field instead. */
	.np-menu-container[role='menu'][popover] {
		min-width: var(--np-menu-min-width, 7rem);
		max-width: var(--np-menu-max-width, 17.5rem);
	}
	:global(.np-menu .np-divider) {
		margin-block: var(--_divider-margin);
	}
	/* A divider sets two groups apart, unless each is a surface of its own as below. Custom
	   properties on a component put a wrapper element around it, here and in the rules below. */
	.np-menu
		> :global(:is(.np-menu-group, svelte-css-wrapper:has(> .np-menu-group)) + .np-menu-group),
	.np-menu
		> :global(
			:is(.np-menu-group, svelte-css-wrapper:has(> .np-menu-group))
				+ svelte-css-wrapper
				> .np-menu-group
		) {
		border-block-start: 1px solid var(--np-color-outline-variant);
		margin-block-start: var(--_divider-margin);
		padding-block-start: var(--_divider-margin);
	}

	/* Expressive: a 16dp container with items inset by 4dp. Items are 4dp, 12dp at the ends of the
	   menu or of a group, and 12dp all round when selected. Standard colors are surface based,
	   vibrant ones tertiary based. */
	.np-menu-container {
		--_group-label-color: var(--np-color-on-surface-variant);
	}
	.np-menu-expressive {
		--_container: var(--np-menu-container-color, var(--np-color-surface-container-low));
		--_on-container: var(--np-color-on-surface);
		--_inset: var(--np-menu-inset, 0.25rem);
	}
	.np-menu-container.np-menu-vibrant {
		--_container: var(--np-menu-container-color, var(--np-color-tertiary-container));
		--_on-container: var(--np-color-on-tertiary-container);
		--_group-label-color: var(--np-color-on-tertiary-container);
	}
	.np-menu-container.np-menu-expressive[popover] {
		color: var(--np-menu-text-color, var(--_on-container));
		background-color: var(--_container);
		border-radius: var(--np-menu-container-shape, var(--np-shape-corner-large));
	}
	/* The attribute outranks the baseline sizes above, which are set by role. */
	.np-menu-container.np-menu-expressive[popover] > .np-menu {
		--np-item-container-height: var(--np-menu-item-container-height, 2.75rem);
		--np-item-padding-inline: var(--np-menu-item-padding-inline, 1rem);
		--np-item-gap: var(--np-menu-item-gap, 0.75rem);
		--_divider-margin: var(--_inset);
		display: flex;
		flex-direction: column;
		padding: var(--_inset);
	}
	.np-menu-container.np-menu-expressive :global(.np-item.np-menu-expressive-item) {
		--_icon-size: 1.25rem;
		--_radius: var(--np-menu-item-shape, var(--np-shape-corner-extra-small));
		--_start: var(--_radius);
		--_finish: var(--_radius);
		--_selected: var(--np-color-tertiary-container);
		--_on-selected: var(--np-color-on-tertiary-container);
		border-start-start-radius: var(--_start);
		border-start-end-radius: var(--_start);
		border-end-start-radius: var(--_finish);
		border-end-end-radius: var(--_finish);
		padding-block: 0.5rem;
	}
	.np-menu-container.np-menu-expressive :global(.np-item.np-menu-vibrant-item) {
		--_selected: var(--np-color-tertiary);
		--_on-selected: var(--np-color-on-tertiary);
		--_item-color: var(--np-color-on-tertiary-container);
		--_item-variant-color: var(--np-color-on-tertiary-container);
	}
	/* The options of a Select sit in the menu directly. */
	.np-menu-container.np-menu-expressive
		> .np-menu
		> :global(.np-item.np-menu-expressive-item:where(:first-child)),
	.np-menu-container.np-menu-expressive
		:global(
			.np-menu-item:where(:first-child:not(svelte-css-wrapper:not(:first-child) > *))
				> .np-item.np-menu-expressive-item
		) {
		--_start: var(--np-menu-item-end-shape, var(--np-shape-corner-medium));
	}
	.np-menu-container.np-menu-expressive
		> .np-menu
		> :global(.np-item.np-menu-expressive-item:where(:last-child)),
	.np-menu-container.np-menu-expressive
		:global(
			.np-menu-item:where(:last-child:not(svelte-css-wrapper:not(:last-child) > *))
				> .np-item.np-menu-expressive-item
		) {
		--_finish: var(--np-menu-item-end-shape, var(--np-shape-corner-medium));
	}
	.np-menu-container.np-menu-expressive :global(.np-item.np-menu-expressive-item.selected) {
		--_radius: var(--np-menu-item-selected-shape, var(--np-shape-corner-medium));
		--_start: var(--_radius);
		--_finish: var(--_radius);
		--_label: var(
			--np-menu-item-selected-label-text-color,
			var(--np-item-selected-label-text-color, var(--_on-selected))
		);
		--_item-variant-color: var(--_label);
		background-color: var(
			--np-menu-item-selected-container-color,
			var(--np-item-selected-container-color, var(--_selected))
		);
		color: var(--_label);
	}
	.np-menu-container.np-menu-expressive :global(.np-item.np-menu-vibrant-item.disabled) {
		color: color-mix(in srgb, var(--np-color-on-tertiary-container) 38%, transparent);
	}
	/* Label large for the label and trailing text, body small for the supporting text. */
	.np-menu-expressive :global(.np-menu-expressive-item :is(.np-item-headline, .np-item-end-text)) {
		font-size: 0.875rem;
		line-height: 1.25rem;
		font-weight: 500;
		letter-spacing: 0;
	}
	.np-menu-expressive :global(.np-menu-expressive-item .np-item-supporting-text) {
		font-size: 0.75rem;
		line-height: 1rem;
		letter-spacing: 0.00625rem;
	}

	/* A menu of nothing but groups: each is a surface of its own, 2dp apart, with 8dp corners where
	   they meet, and the menu behind them has none. Next to loose items the groups stay on the
	   surface of the menu, which those need. Each group casts its own shadow and the menu none, except
	   while it scrolls, as that would cut the shadows of the groups off. */
	.np-menu-container.np-menu-expressive[popover]:has(
			> .np-menu > :global(.np-menu-group),
			> .np-menu > :global(svelte-css-wrapper > .np-menu-group)
		):not(
			:has(
				> .np-menu > :global(:not(.np-menu-group, svelte-css-wrapper)),
				> .np-menu > :global(svelte-css-wrapper > :not(.np-menu-group))
			)
		) {
		--_end: var(--np-menu-container-shape, var(--np-shape-corner-large));
		background-color: transparent;

		> .np-menu {
			gap: var(--np-menu-group-gap, 2px);
			padding: 0;
		}
		> .np-menu > :global(.np-menu-group),
		> .np-menu > :global(svelte-css-wrapper > .np-menu-group) {
			margin: 0;
			border: none;
			padding: var(--_inset);
			border-radius: var(--np-menu-group-shape, var(--np-shape-corner-small));
			background-color: var(--_container);
		}
		> .np-menu > :global(.np-menu-group:first-child),
		> .np-menu > :global(svelte-css-wrapper:first-child > .np-menu-group) {
			border-start-start-radius: var(--_end);
			border-start-end-radius: var(--_end);
		}
		> .np-menu > :global(.np-menu-group:last-child),
		> .np-menu > :global(svelte-css-wrapper:last-child > .np-menu-group) {
			border-end-start-radius: var(--_end);
			border-end-end-radius: var(--_end);
		}

		&.np-menu-fits {
			overflow: visible;
			box-shadow: none;

			> .np-menu {
				overflow: visible;
				isolation: isolate;
			}
			> .np-menu > :global(.np-menu-group),
			> .np-menu > :global(svelte-css-wrapper > .np-menu-group) {
				position: relative;
			}
			/* Behind all groups, so that none casts its shadow onto the one before it. */
			> .np-menu > :global(.np-menu-group)::before,
			> .np-menu > :global(svelte-css-wrapper > .np-menu-group)::before {
				content: '';
				position: absolute;
				inset: 0;
				z-index: -1;
				border-radius: inherit;
				box-shadow: var(--np-menu-elevation, var(--np-elevation-2));
				pointer-events: none;
			}
		}
	}

	.np-menu-container[popover] {
		color: var(--np-menu-text-color, var(--np-color-on-surface));
		background-color: var(--np-menu-container-color, var(--np-color-surface-container));
		border: none;
		border-radius: var(--np-menu-container-shape, var(--np-shape-corner-extra-small));
		padding: 0;
		box-shadow: var(--np-menu-elevation, var(--np-elevation-2));
		margin: var(--np-menu-margin, 2px);
		scrollbar-color: var(--np-color-on-surface-variant) transparent;
		scrollbar-width: thin;
		justify-self: var(--np-menu-justify-self, anchor-center);
		position-area: var(--np-menu-position-area, bottom);
		transform-origin: var(--np-menu-transform-origin, top center);
		position-try-fallbacks:
			flip-block,
			flip-inline,
			flip-block flip-inline,
			--np-menu-over-anchor,
			--np-menu-over-anchor flip-inline;
	}

	.np-menu-container.np-menu-no-cover[popover] {
		position-try-fallbacks:
			flip-block,
			flip-inline,
			flip-block flip-inline;
	}

	@position-try --np-menu-over-anchor {
		position-area: var(--np-menu-over-anchor-position-area, span-all);
		align-self: center;
	}

	@media (prefers-reduced-motion: no-preference) {
		/* Closes with a fade and a slight shrink towards the anchor, on the default effects curve,
		   which is gentler at the start than the fast one. It opens through np-pop-in, from its
		   keyframes, which run again on every opening where @starting-style does not in Safari.
		   NativeSelect's list closes the same way. */
		.np-menu-container[popover] {
			--_exit: var(--np-motion-expressive-default-effects);
			opacity: 0;
			scale: 0.95;
			transition:
				opacity var(--_exit),
				scale var(--_exit),
				display var(--_exit) allow-discrete,
				overlay var(--_exit) allow-discrete;
		}
		.np-menu-container:popover-open {
			opacity: 1;
			scale: 1;
		}
		.np-menu-container.np-menu-expressive :global(.np-item.np-menu-expressive-item) {
			transition:
				border-radius var(--np-motion-expressive-fast-spatial),
				background-color var(--np-motion-expressive-fast-effects);
		}
	}
</style>
