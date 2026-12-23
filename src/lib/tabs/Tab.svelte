<script lang="ts">
	import '#lib/internal/focus-ring.css'
	import Badge from '#lib/badge/Badge.svelte'
	import { badgeDescription } from '#lib/badge/description.js'
	import Ripple from '#lib/ripple/Ripple.svelte'
	import { getTabsContext } from './context.js'
	import type { TabProps } from './types.js'

	let {
		children,
		inlineIcon = false,
		icon,
		onclick,
		onkeydown,
		value,
		href,
		badge = false,
		badgeLabel,
		badgeAriaLabel,
		controls,
		element = $bindable(),
		...attributes
	}: TabProps = $props()

	const tabsContext = getTabsContext()

	const uid = $props.id()
	let badgeId = $derived(badge ? `${uid}-badge` : undefined)
	let describedBy = $derived(
		[attributes['aria-describedby'], badgeId].filter(Boolean).join(' ') || undefined,
	)

	// The indicator follows a step behind the value, from this effect. Moved in the same update as
	// the value, Chromium snaps it to the new tab instead of sliding it there.
	$effect(() => {
		if (tabsContext.value === value) {
			tabsContext.indicatorValue = value
			if (element) tabsContext.reveal(element)
		}
	})
</script>

{#snippet content()}
	<div class="np-tab-content">
		<div
			class={[
				'np-tab-label',
				!inlineIcon && tabsContext.variant === 'primary' && children && icon && 'np-tab-no-inline',
			]}
		>
			{#if icon}
				{#if badge && tabsContext.variant === 'primary' && !inlineIcon}
					<div class="np-tab-icon-badge">
						<Badge label={badgeLabel} />
						{@render icon?.()}
					</div>
				{:else}
					{@render icon?.()}
				{/if}
			{/if}
			{#if badge && (!icon || tabsContext.variant === 'secondary' || inlineIcon)}
				<div style="--np-badge-position:static;">
					<span class="np-tab-label-badge">{@render children?.()}</span><Badge label={badgeLabel} />
				</div>
			{:else}
				{@render children?.()}
			{/if}
			{#if tabsContext.variant === 'primary'}
				<div
					class={['np-indicator', tabsContext.indicatorValue === value && 'np-indicator-anchor']}
				></div>
			{/if}
		</div>
		{#if tabsContext.variant === 'secondary'}
			<div
				class={['np-indicator', tabsContext.indicatorValue === value && 'np-indicator-anchor']}
			></div>
		{/if}
	</div>
	<div class="focus-area"></div>
	<Ripple />
	{#if badgeId}
		<span id={badgeId} hidden>{badgeDescription(badgeLabel, badgeAriaLabel)}</span>
	{/if}
{/snippet}

{#if href}
	<a
		{...attributes}
		bind:this={element}
		role="tab"
		aria-selected={tabsContext.value === value}
		aria-controls={controls}
		aria-describedby={describedBy}
		tabindex={tabsContext.value === value ? 0 : -1}
		{href}
		class={[
			'np-tab',
			tabsContext.value === value && 'np-tab-content-active',
			tabsContext.variant === 'primary' ? 'primary' : 'secondary',
			attributes.class,
		]}
		onclick={(event) => {
			tabsContext.value = value
			onclick?.(event)
		}}
		onkeydown={(event) => {
			// Space activates a tab like Enter, where a link would scroll the page.
			if (event.key === ' ') {
				event.preventDefault()
				event.currentTarget.click()
			}
			onkeydown?.(event)
		}}
	>
		{@render content()}
	</a>
{:else}
	<button
		{...attributes}
		bind:this={element}
		role="tab"
		aria-selected={tabsContext.value === value}
		aria-controls={controls}
		aria-describedby={describedBy}
		tabindex={tabsContext.value === value ? 0 : -1}
		class={[
			'np-tab',
			tabsContext.value === value && 'np-tab-content-active',
			tabsContext.variant === 'primary' ? 'primary' : 'secondary',
			attributes.class,
		]}
		onclick={(event) => {
			tabsContext.value = value
			onclick?.(event)
		}}
		{onkeydown}
	>
		{@render content()}
	</button>
{/if}

<style>
	.np-tab {
		flex: 1;
		font: inherit;
		background-color: transparent;
		border-width: 0;
		-webkit-tap-highlight-color: transparent;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		text-decoration: none;
		position: relative;
		cursor: pointer;
		padding: 0 1rem;
		color: var(--np-color-on-surface-variant);
		height: 3rem;
		transition: color var(--np-motion-expressive-fast-effects);
	}
	.np-tab:is(:focus-visible, :active) {
		color: var(--np-color-on-surface);
	}
	@media (hover: hover) {
		.np-tab:hover {
			color: var(--np-color-on-surface);
		}
	}
	.np-tab-content-active {
		--_focus-bottom: 4px;
		transition: color var(--np-motion-expressive-default-effects);
	}
	.np-tab-content-active.primary {
		color: var(--np-color-primary);
	}
	.np-tab-content-active.secondary {
		color: var(--np-color-on-surface);
	}
	.np-tab-content {
		height: 100%;
	}
	.np-tab-label {
		display: flex;
		align-items: center;
		height: 100%;
		width: 100%;
		position: relative;
		font-size: 0.875rem;
		line-height: 1.25rem;
		font-weight: 500;
		gap: 0.5rem;
		text-wrap: nowrap;
		min-width: calc(1.5rem + 2 * var(--_indicator-gap, 2px));
	}
	.np-tab-label-badge {
		margin-inline-end: 4px;
	}
	.np-tab-icon-badge {
		height: 1.5rem;
		width: 1.5rem;
		position: relative;
	}

	.np-tab-no-inline {
		flex-direction: column;
		gap: 2px;
		justify-content: center;
	}
	.np-tab:has(.np-tab-no-inline) {
		height: 4rem;
	}

	.np-indicator {
		position: absolute;
		bottom: 0;
		inset-inline: var(--_indicator-gap, 2px);
		height: var(--_indicator-height, 3px);
	}

	@supports not (anchor-name: --np-tab-indicator) {
		.np-tab-content-active .np-indicator {
			background-color: var(--np-color-primary);
			border-start-start-radius: var(--np-tabs-indicator-radius, var(--np-shape-corner-full));
			border-start-end-radius: var(--np-tabs-indicator-radius, var(--np-shape-corner-full));
		}
	}

	.focus-area {
		position: absolute;
		top: 0;
		inset-inline: 0;
		bottom: var(--_focus-bottom, 0);
		border-radius: var(--np-shape-corner-medium);
		pointer-events: none;
	}
	.np-tab:focus-visible {
		outline: none;
	}

	.np-tab:focus-visible .focus-area {
		outline-style: solid;
		outline-color: var(--np-color-secondary);
		outline-width: 3px;
		outline-offset: -3px;
	}

	@media (prefers-reduced-motion: no-preference) {
		.np-tab:focus-visible .focus-area {
			animation: focusAnimationInset var(--np-motion-expressive-slow-effects) forwards;
		}
	}
</style>
