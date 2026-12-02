<script lang="ts">
	import '#lib/internal/focus-ring.css'
	import Badge from '#lib/badge/Badge.svelte'
	import { badgeDescription } from '#lib/badge/description.js'
	import Ripple from '#lib/ripple/Ripple.svelte'
	import { untrack } from 'svelte'
	import type { HTMLButtonAttributes } from 'svelte/elements'
	import { getNavigationBarContext } from './context.js'
	import type { NavigationBarItemProps } from './types.js'

	let {
		selected = false,
		icon,
		label,
		badge = false,
		badgeLabel,
		badgeAriaLabel,
		labelBehavior = 'always',
		orientation,
		element = $bindable(),
		...attributes
	}: NavigationBarItemProps = $props()

	const uid = $props.id()
	let badgeId = $derived(badge ? `${uid}-badge` : undefined)
	let describedBy = $derived(
		[attributes['aria-describedby'], badgeId].filter(Boolean).join(' ') || undefined,
	)

	const bar = getNavigationBarContext()
	// What was asked for. The layout follows it through the bar, which morphs all its items at once.
	let target = $derived(orientation ?? bar?.orientation ?? 'vertical')
	let layout = $state(untrack(() => target))
	$effect(() => {
		if (target === untrack(() => layout)) return
		const apply = () => {
			layout = target
		}
		if (bar) bar.morph(apply)
		else apply()
	})

	let isLink = $derived(attributes.href != null)
	let classes = $derived([
		'np-navigation-bar-item',
		'np-focus-ring',
		selected && 'np-navigation-bar-item-selected',
		labelBehavior === 'selected' && 'np-navigation-bar-item-label-selected',
		layout === 'horizontal' && 'np-navigation-bar-item-horizontal',
		attributes.class,
	])
</script>

{#snippet content()}
	<span class="np-navigation-bar-item-indicator" data-np-morph="box">
		<Ripple forElement={element} />
	</span>
	<span class="np-navigation-bar-item-icon" data-np-morph="move">
		{@render icon()}
		{#if badge}
			<span class="np-navigation-bar-item-badge">
				<Badge label={badgeLabel} />
			</span>
		{/if}
	</span>
	<span class="np-navigation-bar-item-label" data-np-morph="move">{label}</span>
	{#if badgeId}
		<span id={badgeId} hidden>{badgeDescription(badgeLabel, badgeAriaLabel)}</span>
	{/if}
	<span class="np-touch"></span>
{/snippet}

{#if isLink}
	<a
		{...attributes}
		bind:this={element}
		href={attributes.href}
		aria-describedby={describedBy}
		class={classes}
		data-np-morph="move"
		aria-current={selected ? 'page' : undefined}
		tabindex={selected ? 0 : -1}
	>
		{@render content()}
	</a>
{:else}
	<button
		{...attributes as HTMLButtonAttributes}
		bind:this={element}
		aria-describedby={describedBy}
		class={classes}
		data-np-morph="move"
		aria-current={selected ? 'page' : undefined}
		tabindex={selected ? 0 : -1}
	>
		{@render content()}
	</button>
{/if}

<style>
	/* Vertical: the indicator around the icon, the label below. Horizontal: icon and label side by
	   side inside the indicator. The indicator keeps its start edge in place in both layouts, so its
	   size can animate while the bar morphs. */
	.np-navigation-bar-item {
		position: relative;
		flex: 1;
		min-width: 0;
		cursor: pointer;
		font: inherit;
		border-width: 0;
		padding-block: 0;
		padding-inline: 0.375rem;
		background: none;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		grid-template-rows: 2rem auto;
		row-gap: 0.25rem;
		align-content: start;
		color: var(--np-color-on-surface);
		text-decoration: none;
		-webkit-tap-highlight-color: transparent;
	}

	/* Centred by a start margin of half the item and a fixed shift back, not by alignment, so it
	   grows and shrinks from its start edge. A percentage margin counts as nothing when the item
	   measures its own width, so the indicator's full width still counts. */
	.np-navigation-bar-item-indicator {
		grid-area: 1 / 1;
		justify-self: start;
		align-self: start;
		position: relative;
		z-index: 0;
		width: 3.5rem;
		height: 2rem;
		margin-inline-start: 50%;
		inset-inline-start: -1.75rem;
		border-radius: var(--np-shape-corner-full);
	}
	.np-navigation-bar-item-indicator::before {
		content: '';
		position: absolute;
		inset: 0;
		opacity: 0;
		transform: scaleX(0.32);
		background-color: var(
			--np-navigation-bar-item-active-indicator-color,
			var(--np-color-secondary-container)
		);
		border-radius: inherit;
		z-index: -1;
	}
	.np-navigation-bar-item-selected .np-navigation-bar-item-indicator::before {
		opacity: 1;
		transform: scaleX(1);
	}

	.np-navigation-bar-item-icon {
		grid-area: 1 / 1;
		justify-self: center;
		align-self: center;
		position: relative;
		z-index: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 1.5rem;
		height: 1.5rem;
		color: var(--np-color-on-surface-variant);
	}

	.np-navigation-bar-item-selected .np-navigation-bar-item-icon {
		color: var(--np-color-on-secondary-container);
		--np-icon-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24;
	}

	.np-navigation-bar-item-label {
		grid-area: 2 / 1;
		justify-self: center;
		position: relative;
		z-index: 1;
		font-size: 0.75rem;
		line-height: 1rem;
		letter-spacing: 0.031rem;
		font-weight: var(--np-navigation-bar-item-font-weight, 500);
		color: var(--np-color-on-surface-variant);
		max-width: 100%;
		text-align: center;
		overflow-wrap: anywhere;
	}
	.np-navigation-bar-item-selected .np-navigation-bar-item-label {
		font-weight: var(--np-navigation-bar-item-selected-font-weight, 500);
		color: var(--np-color-secondary);
	}

	.np-navigation-bar-item-label-selected .np-navigation-bar-item-label {
		visibility: hidden;
	}
	.np-navigation-bar-item-label-selected.np-navigation-bar-item-selected
		.np-navigation-bar-item-label {
		visibility: visible;
	}

	.np-navigation-bar-item-horizontal {
		flex: 0 0 auto;
		grid-template-columns: auto auto;
		grid-template-rows: 2.5rem;
		padding: 0;
		/* Shapes the focus ring. */
		border-radius: var(--np-shape-corner-full);
		align-self: center;
	}
	.np-navigation-bar-item-horizontal .np-navigation-bar-item-indicator {
		grid-area: 1 / 1 / 2 / 3;
		justify-self: stretch;
		width: auto;
		height: 2.5rem;
		margin-inline-start: 0;
		inset-inline-start: 0;
	}
	.np-navigation-bar-item-horizontal .np-navigation-bar-item-icon {
		grid-area: 1 / 1;
		justify-self: start;
		margin-inline-start: 1rem;
	}
	.np-navigation-bar-item-horizontal .np-navigation-bar-item-label {
		grid-area: 1 / 2;
		justify-self: start;
		align-self: center;
		margin-inline: 0.25rem 1rem;
	}

	.np-navigation-bar-item-badge {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	/* Centred with left and translate, so it stays centred on an item narrower than itself. */
	.np-touch {
		position: absolute;
		inset-block-start: 0;
		left: 50%;
		translate: -50% 0;
		height: 3.5rem;
		width: 4rem;
	}
	.np-navigation-bar-item-horizontal .np-touch {
		inset-inline: 0;
		inset-block-start: 50%;
		translate: 0 -50%;
		width: 100%;
		height: max(3rem, 100%);
	}

	.np-navigation-bar-item:focus-visible {
		border-radius: 1rem;
	}

	@media (prefers-reduced-motion: no-preference) {
		.np-navigation-bar-item-indicator::before {
			transition:
				transform var(--np-motion-expressive-default-spatial),
				opacity var(--np-motion-expressive-fast-effects);
		}
		.np-navigation-bar-item-label {
			transition: color var(--np-motion-expressive-default-effects);
		}
	}
</style>
