<script lang="ts">
	import { resolve } from '$app/paths'
	import Code from '../../Code.svelte'
	import DemoContainer from '../../DemoContainer.svelte'
	import Formatting from './demos/Formatting.svelte'
	import FormattingSource from './demos/Formatting.svelte?raw'
	import Looping from './demos/Looping.svelte'
	import LoopingSource from './demos/Looping.svelte?raw'
	import Reach from './demos/Reach.svelte'
	import ReachSource from './demos/Reach.svelte?raw'
	import ThemingExample from './demos/ThemingExample.svelte'
	import ThemingExampleSource from './demos/ThemingExample.svelte?raw'
	import Usage from './demos/Usage.svelte'
	import UsageSource from './demos/Usage.svelte?raw'
</script>

<svelte:head>
	<title>Scroll fields - Material 3 Expressive scroll field for Svelte - Noph UI</title>
	<meta
		name="description"
		content="The Material 3 Expressive scroll field for Svelte: a list of values to swipe, scroll or step through, with the chosen one in the middle, looping, formatting and values out of reach."
	/>
</svelte:head>

<h1>Scroll fields</h1>
<p>
	A scroll field holds a list of values in a column. The chosen value sits large in the middle, and
	its neighbours show above and below. People swipe or scroll through it, drag it with a mouse,
	click a neighbour or step through it with the keyboard. The
	<a class="link" href={resolve('/components/time-picker')}>time picker</a> uses two of them for the hour
	and the minute.
</p>

<h2 id="usage">Usage<a href="#usage" aria-hidden="true" tabindex="-1">#</a></h2>
<p>
	<code>min</code>, <code>max</code> and <code>step</code> set the values, and <code>value</code> is
	bindable. The field settles on a value once the scrolling stops, and reports each value it passes
	through <code>onchange</code>. Give it a name with <code>aria-label</code>.
</p>
<DemoContainer>
	<Usage />
</DemoContainer>
<Code value={UsageSource} />

<h2 id="looping">Looping<a href="#looping" aria-hidden="true" tabindex="-1">#</a></h2>
<p>
	<code>loop</code> runs on from the last value to the first and the other way round, the way minutes
	go from 55 back to 00. Without it the list stops at both ends.
</p>
<DemoContainer>
	<Looping />
</DemoContainer>
<Code value={LoopingSource} />

<h2 id="formatting">Formatting<a href="#formatting" aria-hidden="true" tabindex="-1">#</a></h2>
<p>
	<code>format</code> turns a value into the text shown, such as a padded number or a month name. The
	value stays a number. Screen readers read the formatted text.
</p>
<p>
	The width follows the longest text, with a least width from the spec: 100dp for up to two
	characters, 120dp for three and 186dp for more. <code>size</code> sets it by hand to
	<code>'s'</code>, <code>'m'</code> or <code>'l'</code>.
</p>
<DemoContainer>
	<Formatting />
</DemoContainer>
<Code value={FormattingSource} />

<h2 id="values-out-of-reach">
	Values out of reach<a href="#values-out-of-reach" aria-hidden="true" tabindex="-1">#</a>
</h2>
<p>
	<code>isValueEnabled</code> takes a value out of reach when it returns <code>false</code>. The
	value stays in the list, greyed out, and the field never rests on it. A scroll that ends there
	moves on to the nearest value in reach, and the arrow keys skip it. <code>disabled</code> turns the
	whole field off.
</p>
<DemoContainer>
	<Reach />
</DemoContainer>
<Code value={ReachSource} />

<h2 id="theming">Theming<a href="#theming" aria-hidden="true" tabindex="-1">#</a></h2>
<p>The defaults come from the scroll field tokens of the spec.</p>
<table>
	<thead>
		<tr>
			<th>Property</th>
			<th>Default</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>--np-scroll-field-container-color</code></td>
			<td><code>--np-color-surface-container-lowest</code></td>
		</tr>
		<tr>
			<td><code>--np-scroll-field-container-shape</code></td>
			<td><code>--np-shape-corner-large</code></td>
		</tr>
		<tr>
			<td><code>--np-scroll-field-container-height</code></td>
			<td><code>12.5rem</code> (200dp)</td>
		</tr>
		<tr>
			<td><code>--np-scroll-field-min-height</code></td>
			<td><code>7.5rem</code> (120dp)</td>
		</tr>
		<tr>
			<td><code>--np-scroll-field-items-gap</code></td>
			<td>
				<code>1rem</code> (16dp) between the digits of two values, 24dp in an inline time picker
			</td>
		</tr>
		<tr>
			<td><code>--np-scroll-field-row-height</code></td>
			<td>
				From the centre of one value to the next, 52dp with the default gap. Set it to override the
				gap.
			</td>
		</tr>
		<tr>
			<td><code>--np-scroll-field-selected-label-color</code></td>
			<td><code>--np-color-on-surface</code></td>
		</tr>
		<tr>
			<td><code>--np-scroll-field-selected-label-size</code></td>
			<td><code>3.5625rem</code></td>
		</tr>
		<tr>
			<td><code>--np-scroll-field-selected-label-line-height</code></td>
			<td><code>4rem</code></td>
		</tr>
		<tr>
			<td><code>--np-scroll-field-unselected-label-color</code></td>
			<td><code>--np-color-outline</code></td>
		</tr>
		<tr>
			<td><code>--np-scroll-field-unselected-label-scale</code></td>
			<td><code>0.79</code>, display medium next to display large</td>
		</tr>
	</tbody>
</table>

<h3 id="example">Example<a href="#example" aria-hidden="true" tabindex="-1">#</a></h3>
<DemoContainer>
	<ThemingExample />
</DemoContainer>
<Code value={ThemingExampleSource} />

<h2 id="motion">Motion<a href="#motion" aria-hidden="true" tabindex="-1">#</a></h2>
<p>
	Swiping and the fling after a swipe come from the browser, with scroll snapping to rest on a
	value. The field follows the mouse wheel and the touchpad itself and glides to the nearest value
	once they stop. A notch too small to reach the next value still moves one. A key press or a click
	scrolls smoothly to the new value. Neighbours grow into the chosen value as they reach the middle,
	with <code> --np-motion-expressive-fast-spatial </code>. Under
	<code>prefers-reduced-motion: reduce</code> the field jumps to the new value.
</p>

<h2 id="accessibility">
	Accessibility<a href="#accessibility" aria-hidden="true" tabindex="-1">#</a>
</h2>
<p>
	The field is a <code>role="spinbutton"</code> with <code>aria-valuenow</code>,
	<code>aria-valuemin</code>, <code>aria-valuemax</code> and the shown text as
	<code>aria-valuetext</code>. It is one tab stop. Give it a name with <code>aria-label</code> or
	<code>aria-labelledby</code>.
</p>
<table>
	<thead>
		<tr>
			<th>Key</th>
			<th>Moves</th>
		</tr>
	</thead>
	<tbody>
		<tr><td><kbd>↓</kbd></td><td>To the value below</td></tr>
		<tr><td><kbd>↑</kbd></td><td>To the value above</td></tr>
		<tr><td><kbd>PgDn</kbd> <kbd>PgUp</kbd></td><td>Five values at a time</td></tr>
		<tr><td><kbd>Home</kbd> <kbd>End</kbd></td><td>To the first or last value</td></tr>
	</tbody>
</table>
<p>
	The focus ring is 3dp in Secondary, 2dp outside the field. Under
	<code>forced-colors: active</code> the field gets a border and values out of reach use
	<code>GrayText</code>.
</p>

<h2 id="api">API<a href="#api" aria-hidden="true" tabindex="-1">#</a></h2>
<table>
	<thead>
		<tr>
			<th>Attribute</th>
			<th>Type</th>
			<th>Default</th>
			<th>Description</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>min</code> / <code>max</code></td>
			<td><code>number</code></td>
			<td><code>0</code> / required</td>
			<td>The first and the last value.</td>
		</tr>
		<tr>
			<td><code>step</code></td>
			<td><code>number</code></td>
			<td><code>1</code></td>
			<td>The distance between two neighbouring values.</td>
		</tr>
		<tr>
			<td><code>loop</code></td>
			<td><code>boolean</code></td>
			<td><code>false</code></td>
			<td>Runs on from the last value to the first and back.</td>
		</tr>
		<tr>
			<td><code>size</code></td>
			<td><code>'s' | 'm' | 'l'</code></td>
			<td>from the longest text</td>
			<td>Least width: 100, 120 or 186dp.</td>
		</tr>
		<tr>
			<td><code>format</code></td>
			<td><code>(value: number) =&gt; string</code></td>
			<td>the number</td>
			<td>The text shown for a value.</td>
		</tr>
		<tr>
			<td><code>isValueEnabled</code></td>
			<td><code>(value: number) =&gt; boolean</code></td>
			<td>—</td>
			<td>Return <code>false</code> to take a value out of reach.</td>
		</tr>
		<tr>
			<td><code>disabled</code></td>
			<td><code>boolean</code></td>
			<td><code>false</code></td>
			<td>Turns the field off.</td>
		</tr>
		<tr>
			<td><code>name</code> / <code>form</code></td>
			<td><code>string</code></td>
			<td>—</td>
			<td>Submits the value with a form through a hidden input.</td>
		</tr>
		<tr>
			<td><code>onchange</code></td>
			<td><code>(value: number) =&gt; void</code></td>
			<td>—</td>
			<td>Fires for every value the field moves to.</td>
		</tr>
	</tbody>
</table>

<h3 id="bindables">Bindables<a href="#bindables" aria-hidden="true" tabindex="-1">#</a></h3>
<table>
	<thead>
		<tr>
			<th>Attribute</th>
			<th>Type</th>
			<th>Description</th>
		</tr>
	</thead>
	<tbody>
		<tr>
			<td><code>value</code></td>
			<td><code>number | undefined</code></td>
			<td>The value in the middle of the field.</td>
		</tr>
		<tr>
			<td><code>element</code></td>
			<td><code>HTMLDivElement</code></td>
			<td>The root element of the field.</td>
		</tr>
	</tbody>
</table>
