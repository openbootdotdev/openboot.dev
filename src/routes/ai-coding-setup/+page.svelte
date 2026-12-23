<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import ToolIcon from './ToolIcon.svelte';
	import { buildCommand, groups, readSelection, shareLink, starters, type Tool } from './setup';

	// A jump to #command changes page.url but must preserve edits to a shared setup.
	const sharedTools = $derived(page.url.searchParams.get('tools'));
	let ids = $derived(readSelection(sharedTools));
	let preview = $state(true);
	const command = $derived(buildCommand(ids, preview));
	// Let the terminal wrap between flags and package names without splitting a name.
	const commandParts = $derived(command.split(/(?<= |,|\[)/));
	const link = $derived(shareLink(page.url.origin, ids));
	let copied = $state('');
	let fallback = $state('');
	let timer: ReturnType<typeof setTimeout>;

	function select(next: Tool['id'][]) {
		ids = next;
		copied = fallback = '';
	}

	async function copy(value: string) {
		if (!value) return;
		clearTimeout(timer);
		copied = fallback = '';
		try {
			await navigator.clipboard.writeText(value);
			copied = value;
			timer = setTimeout(() => (copied = ''), 2000);
		} catch {
			fallback = value;
		}
	}
</script>

<svelte:head>
	<title>AI Coding Setup for Mac · OpenBoot</title>
	<meta
		name="description"
		content="Choose Claude Code, Codex CLI, OpenCode and developer tools for macOS. Preview a packages-only install and share your selection without an OpenBoot account."
	/>
	<link rel="canonical" href="https://openboot.dev/ai-coding-setup" />
	<meta property="og:title" content="AI Coding Setup for Mac · OpenBoot" />
	<meta property="og:description" content="Build and share a Mac setup for your favorite AI coding tools." />
	<meta property="og:image" content="https://openboot.dev/og-image.png" />
	<meta property="og:url" content="https://openboot.dev/ai-coding-setup" />
</svelte:head>

<main class="ai-setup">
	<header class="hero">
		<div>
			<h1>AI Coding <span>Setup</span></h1>
			<p>Set up your Mac with one command.<br />Keep your Git, shell and macOS settings.</p>
		</div>
		<svg class="circuit" viewBox="0 0 360 138" aria-hidden="true" fill="none" stroke="currentColor">
			{#each [1, -1] as side (side)}
				<g transform="translate(180 69) scale({side} 1)">
					{#each [-1, 1] as dir (dir)}
						<g transform="scale(1 {dir})">
							<path opacity=".5" d="M32 8h49l18 18h29M32 18h36l30 30h53M32 28h19l20 20M8 32v26M19 32v8l18 18" />
							<circle cx="128" cy="26" r="2.5" /><circle cx="71" cy="48" r="2.5" />
							<circle cx="37" cy="58" r="2" fill="currentColor" />
						</g>
					{/each}
					<path d="M32 0h111" opacity=".6" /><circle cx="144" cy="0" r="3" fill="currentColor" />
				</g>
			{/each}
			<rect x="147" y="36" width="66" height="66" rx="12" fill="var(--bg-secondary)" />
			<rect x="153" y="42" width="54" height="54" rx="8" fill="var(--accent-glow)" opacity=".75" />
			<path d="m166 60 10 9-10 9m15 0h13" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
		</svg>
	</header>

	<div class="starters" role="group" aria-label="Starting setups">
		{#each starters as starter (starter.name)}
			<button
				aria-pressed={starter.ids.length === ids.length && starter.ids.every((id) => ids.includes(id))}
				onclick={() => select(starter.ids)}>{starter.name}</button
			>
		{/each}
		<button class="clear" disabled={!ids.length} onclick={() => select([])}>Clear all</button>
	</div>

	<div class="workspace">
		<div class="picker">
			{#each groups as group (group.label)}
				<fieldset>
					<legend>{group.label}</legend>
					<div class="choices">
						{#each group.tools as tool (tool.id)}
							{@const checked = ids.includes(tool.id)}
							<label class:checked>
								<ToolIcon id={tool.id} />
								<span class="tool"><strong>{tool.name}</strong><small>{tool.detail}</small></span>
								<input
									type="checkbox"
									{checked}
									aria-label={tool.name}
									onchange={() => select(checked ? ids.filter((id) => id !== tool.id) : [...ids, tool.id])}
								/>
							</label>
						{/each}
					</div>
				</fieldset>
			{/each}
			<a class="jump" href="#command">{ids.length} selected <span>View command ↓</span></a>
		</div>

		<aside id="command" aria-label="Your setup">
			<div class="panel">
				<div class="heading">
					<h2>Your setup</h2>
					<span aria-live="polite">{ids.length} {ids.length === 1 ? 'tool' : 'tools'}</span>
				</div>
				<div class="modes" role="group" aria-label="Command mode">
					{#each [true, false] as mode (String(mode))}
						<button
							aria-pressed={preview === mode}
							onclick={() => {
								preview = mode;
								copied = fallback = '';
							}}
						>
							{mode ? 'Preview' : 'Install'}
						</button>
					{/each}
				</div>
				<div class="terminal">
					{#if command}
						<span class="prompt" aria-hidden="true">$</span>
						<code
							>{#each commandParts as part, index (index)}<span>{part}</span>{/each}</code
						>
					{:else}
						<p>Choose at least one tool to generate a command.</p>
					{/if}
				</div>
				<p class="hint">
					{preview
						? 'Preview the plan without installing packages.'
						: 'Review your picks in Terminal before installing.'}
				</p>
				{#if ids.includes('codex') || ids.includes('chatgpt')}
					<p class="hint">
						On an Intel Mac? OpenAI is ending official support for Codex CLI and the ChatGPT desktop app on January 15,
						2027. Existing installations are not scheduled to be disabled.
						<a href="https://help.openai.com/en/articles/20001756-end-of-intel-mac-support-for-chatgpt-and-codex"
							>Learn more</a
						>.
					</p>
				{/if}
				<button class="primary" disabled={!command} onclick={() => copy(command)}>
					<svg viewBox="0 0 24 24" aria-hidden="true"
						><rect x="8" y="8" width="13" height="13" rx="2" /><path
							d="M15 5V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h1"
						/></svg
					>
					{command && copied === command ? 'Copied!' : 'Copy command'}
				</button>
				<button class="share" disabled={!link} onclick={() => copy(link)}>
					<svg viewBox="0 0 24 24" aria-hidden="true"
						><path d="M10 13a5 5 0 0 0 7 .5l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7-.5l-3 3a5 5 0 0 0 7 7l2-2" /></svg
					>
					{link && copied === link ? 'Link copied!' : 'Copy setup link'}
				</button>
				{#if fallback}
					<label class="fallback"
						>Clipboard unavailable. Copy manually.
						<input readonly value={fallback} onfocus={(event) => event.currentTarget.select()} />
					</label>
				{/if}
			</div>
			<div class="help">
				<h3>New to OpenBoot?</h3>
				<p>Install the CLI with Homebrew, then paste your command into zsh or bash.</p>
				<code>brew install openbootdotdev/tap/openboot</code>
				<a href={resolve('/docs/[slug]', { slug: 'quick-start' })}>Quick start guide →</a>
			</div>
		</aside>
	</div>

	<footer>
		<p>Shared links contain only your tool selection. No OpenBoot account required.</p>
		<p>Sign in to individual tools or download local models after installation.</p>
		<a href="https://github.com/openbootdotdev/openboot">Star OpenBoot on GitHub ↗</a>
	</footer>
</main>

<style>
	/* Keep the command panel sticky without changing the layout of other routes. */
	:global(body):has(.ai-setup) {
		overflow-x: clip;
	}

	main {
		max-width: 1160px;
		padding: 56px 36px 40px;
		margin: auto;
	}
	.hero {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 24px;
		padding: 44px 0 32px;
		background: radial-gradient(ellipse at 81% 50%, var(--accent-glow), transparent 34%);
	}
	h1 {
		font-size: clamp(2rem, 4vw, 3rem);
		font-weight: 500;
		letter-spacing: -0.055em;
		line-height: 1.16;
		margin-bottom: 14px;
	}
	h1 span,
	a,
	.prompt,
	.circuit {
		color: var(--accent);
	}
	p {
		color: var(--text-secondary);
		font-size: 0.9rem;
		line-height: 1.7;
	}
	.circuit {
		width: 38%;
		max-height: 145px;
		background-image: radial-gradient(var(--border-hover) 1px, transparent 1px);
		background-size: 13px 13px;
		background-position: center;
		mask-image: linear-gradient(90deg, transparent, #000 22% 78%, transparent);
	}
	button,
	input {
		font: inherit;
		color: inherit;
		cursor: pointer;
	}
	button {
		border: 1px solid transparent;
		background: none;
		border-radius: 7px;
		transition:
			background 0.15s,
			border-color 0.15s,
			color 0.15s;
	}
	button:disabled {
		opacity: 0.45;
		cursor: default;
	}
	button:focus-visible,
	label:focus-within,
	a:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: 3px;
	}
	.starters {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		padding-bottom: 24px;
		margin-bottom: 26px;
		border-bottom: 1px solid var(--border);
	}
	.starters button {
		padding: 8px 15px;
		border-color: var(--border-hover);
		background: var(--bg-secondary);
		font-size: 0.81rem;
		color: var(--text-secondary);
	}
	.starters .clear {
		margin-left: auto;
		background: none;
		border-color: transparent;
		padding-right: 2px;
	}
	.starters button:hover:enabled,
	.share:hover:enabled,
	.modes button:hover {
		color: var(--text-primary);
		background: var(--bg-hover);
	}
	.starters button[aria-pressed='true'] {
		color: var(--accent);
		border-color: var(--accent-deep);
		background: var(--accent-glow);
	}
	.workspace {
		display: grid;
		grid-template-columns: minmax(0, 1.65fr) minmax(340px, 1fr);
		gap: 38px;
		align-items: start;
	}
	fieldset {
		border: 0;
		min-width: 0;
		margin-bottom: 28px;
	}
	legend {
		display: flex;
		align-items: center;
		gap: 10px;
		margin-bottom: 13px;
		font-weight: 500;
		font-size: 0.96rem;
		letter-spacing: -0.025em;
	}
	legend::before {
		content: '>';
		color: var(--accent);
	}
	.choices {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
	}
	.choices label {
		padding: 15px;
		display: flex;
		align-items: center;
		gap: 14px;
		border: 1px solid var(--border-hover);
		background: var(--bg-secondary);
		border-radius: 10px;
		cursor: pointer;
		transition:
			background 0.15s,
			border-color 0.15s;
	}
	.choices label.checked {
		background: color-mix(in srgb, var(--accent) 6%, var(--bg-secondary));
		border-color: color-mix(in srgb, var(--accent) 42%, var(--border));
	}
	.choices label:hover {
		border-color: var(--accent);
		background: var(--accent-glow);
	}
	.tool {
		display: grid;
		gap: 2px;
		min-width: 0;
	}
	strong {
		font-weight: 500;
		font-size: 0.9rem;
		letter-spacing: -0.035em;
	}
	small {
		color: var(--text-secondary);
		font-size: 0.73rem;
	}
	.choices input {
		appearance: none;
		flex: none;
		width: 18px;
		height: 18px;
		margin-left: auto;
		border-radius: 5px;
		border: 1px solid color-mix(in srgb, var(--text-muted) 65%, transparent);
		outline: 0;
		display: grid;
		place-items: center;
	}
	.choices input:checked {
		background: var(--accent);
		border-color: var(--accent);
	}
	.choices input:checked::before {
		content: '';
		width: 4px;
		height: 9px;
		border: solid var(--bg-primary);
		border-width: 0 2px 2px 0;
		transform: translateY(-1px) rotate(45deg);
	}
	aside {
		position: sticky;
		top: 80px;
		scroll-margin-top: 76px;
		min-width: 0;
	}
	.panel {
		background: var(--bg-secondary);
		border: 1px solid var(--border-hover);
		border-radius: 14px;
		box-shadow: 0 18px 44px -30px var(--shadow);
		padding: 22px;
	}
	.heading,
	.primary,
	.share,
	.jump {
		display: flex;
		align-items: center;
		gap: 9px;
	}
	.heading {
		justify-content: space-between;
		margin-bottom: 20px;
	}
	h2 {
		font-size: 1.12rem;
		font-weight: 500;
		letter-spacing: -0.03em;
	}
	.heading span {
		color: var(--accent);
		font-size: 0.8rem;
	}
	.modes {
		display: flex;
		gap: 3px;
		background: var(--bg-primary);
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 3px;
	}
	.modes button {
		flex: 1;
		color: var(--text-secondary);
		padding: 6px;
		font-size: 0.81rem;
	}
	.modes button[aria-pressed='true'] {
		background: var(--bg-hover);
		color: var(--text-primary);
		border-color: var(--border-hover);
		border-radius: 5px;
	}
	.terminal {
		margin: 14px 0 10px;
		padding: 16px;
		min-height: 146px;
		border: 1px solid var(--border);
		background: var(--bg-primary);
		border-radius: 9px;
		font-size: 0.8rem;
		line-height: 1.8;
		overflow-wrap: anywhere;
	}
	.prompt {
		margin-right: 0.6em;
		user-select: none;
	}
	.terminal code span {
		display: inline-block;
		white-space: pre;
	}
	.terminal code,
	.help code {
		user-select: all;
	}
	.hint,
	.help p,
	footer p,
	.fallback {
		font-size: 0.77rem;
		line-height: 1.65;
		color: var(--text-secondary);
	}
	.hint {
		margin-bottom: 18px;
	}
	.primary,
	.share {
		justify-content: center;
		width: 100%;
		padding: 11px;
		font-size: 0.85rem;
		font-weight: 500;
	}
	.primary {
		color: var(--bg-primary);
		background: var(--accent);
	}
	.primary:hover:enabled {
		background: var(--accent-hover);
	}
	.share {
		border-color: var(--border-hover);
		margin-top: 10px;
	}
	button svg {
		width: 16px;
		height: 16px;
		fill: none;
		stroke: currentColor;
		stroke-width: 1.7;
		stroke-linecap: round;
	}
	.fallback {
		display: block;
		margin-top: 12px;
	}
	.fallback input {
		display: block;
		width: 100%;
		background: var(--bg-primary);
		border: 1px solid var(--border);
		padding: 7px;
		cursor: text;
	}
	.help {
		margin: 22px 4px;
	}
	h3 {
		font-size: 0.86rem;
		font-weight: 500;
		margin-bottom: 6px;
	}
	.help code {
		display: block;
		font-size: 0.76rem;
		overflow-wrap: anywhere;
		margin: 10px 0 5px;
	}
	.help a,
	footer a {
		font-size: 0.78rem;
	}
	.help a:hover,
	footer a:hover {
		text-decoration: underline;
	}
	footer a {
		display: inline-block;
		margin-top: 10px;
	}
	footer {
		border-top: 1px solid var(--border);
		padding-top: 20px;
	}
	.jump {
		display: none;
	}
	@media (max-width: 1020px) {
		.workspace {
			gap: 20px;
			grid-template-columns: minmax(0, 1fr) 322px;
		}
		.choices label {
			padding: 12px;
			gap: 9px;
		}
		.panel {
			padding: 16px;
		}
	}
	@media (max-width: 880px) {
		main {
			padding: 56px 20px 36px;
		}
		.hero {
			padding: 36px 0 24px;
		}
		.circuit {
			width: 29%;
		}
		.workspace {
			display: block;
		}
		aside {
			position: static;
		}
		.jump {
			display: flex;
			position: sticky;
			bottom: 0;
			margin: 0 -20px 22px;
			background: var(--bg-secondary);
			padding: 16px 20px calc(16px + env(safe-area-inset-bottom));
			border-top: 1px solid var(--border-hover);
			justify-content: space-between;
			font-size: 0.85rem;
			color: var(--text-primary);
			z-index: 2;
		}
		.jump span {
			color: var(--accent);
		}
		.terminal {
			min-height: 100px;
		}
	}
	@media (max-width: 640px) {
		:global(body):has(.ai-setup) :global(.header-container) {
			padding: 0 20px;
		}
		:global(body):has(.ai-setup) :global(.header-right) {
			gap: 10px;
		}
		:global(body):has(.ai-setup) :global(.header-nav) {
			display: none;
		}
		.hero {
			background: none;
		}
		.hero p {
			font-size: 0.83rem;
		}
		.circuit {
			display: none;
		}
		.starters {
			gap: 6px;
			padding-bottom: 20px;
			margin-bottom: 20px;
		}
		.starters button {
			padding: 8px 10px;
			font-size: 0.76rem;
		}
		.starters .clear {
			margin-left: 0;
		}
		.choices {
			gap: 8px;
		}
		.choices label {
			display: grid;
			grid-template-columns: 1fr auto;
			gap: 8px;
			align-content: start;
		}
		.tool {
			grid-column: 1/-1;
			grid-row: 2;
		}
		strong {
			font-size: 0.82rem;
		}
		small {
			font-size: 0.69rem;
		}
	}
	@media (max-width: 380px) {
		:global(body):has(.ai-setup) :global(.header-container) {
			padding: 0 10px;
		}
		:global(body):has(.ai-setup) :global(.header-right) {
			gap: 6px;
		}
		.choices label {
			padding: 10px;
		}
		.tool {
			overflow-wrap: anywhere;
		}
	}
</style>
