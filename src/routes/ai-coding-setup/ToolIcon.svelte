<script lang="ts">
	import type { Tool } from './setup';
	const { id }: { id: Tool['id'] } = $props();
</script>

<svg
	width="25"
	height="25"
	viewBox="0 0 24 24"
	fill="none"
	stroke="currentColor"
	stroke-width="1.8"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"
>
	{#if id === 'claude-code'}
		<g stroke="#e48660" stroke-width="2.2">
			{#each [0, 25, 51, 80, 105, 132, 156] as a (a)}
				<path transform="rotate({a} 12 12)" d="M2 12h20" />
			{/each}
		</g>
	{:else if id === 'codex'}
		<path d="M5 18a5 5 0 0 1-1-9.4A8 8 0 0 1 19.4 9a5 5 0 0 1-.4 9.6H5Z" />
		<path d="m8 10 2.5 2.5L8 15m5 0h3" />
	{:else if id === 'opencode'}
		<path fill="currentColor" fill-rule="evenodd" stroke="none" d="M3 2h18v20H3zM8 6v12h8V6z" />
		<path fill="currentColor" fill-opacity=".4" stroke="none" d="M9 10h6v7H9z" />
	{:else if id === 'antigravity-cli'}
		<path stroke="#649bfa" stroke-width="3" d="M2 17C9 16 7 5 12 5s3 11 10 12" />
		<path stroke="#ee826f" stroke-width="3" d="M12 5c3 0 3.5 4 5 7" />
		<path stroke="#f6bd41" stroke-width="3" d="M17 12c1 3 2 4.5 5 5" />
	{:else if id === 'ghostty'}
		<path stroke="#729cff" d="M4 11a8 8 0 0 1 16 0v9l-3.8-2-4.2 2.5L8 18l-4 2zM9 10v2m6-2v2" />
	{:else if id === 'visual-studio-code'}
		<path
			fill="#299be6"
			stroke="none"
			fill-rule="evenodd"
			d="M17 1 23 4v16l-6 3L7 14l-4 3-2-2 4-3-4-3 2-2 4 3zM17 8l-6 4 6 4z"
		/>
	{:else if id === 'grok-build-app'}
		<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10" />
		<path d="M3 7h18l-9 5z" fill="currentColor" />
	{:else if id === 'chatgpt'}
		{#each [0, 60, 120, 180, 240, 300] as a (a)}
			<path transform="rotate({a} 12 12)" stroke-width="1.4" d="M9 13V7l5-2.8a5.6 5.6 0 0 1 7 7" />
		{/each}
	{:else if id === 'gh'}
		<path
			d="M8 21v-3c-4 .8-4-2-5-2m13 5v-3.5c0-1.3-.5-2-1-2.5 4-.6 6-2.6 6-6a6 6 0 0 0-1.8-4c.3-1 .3-2-.1-3L15 4a13 13 0 0 0-6 0L5 2a5 5 0 0 0 0 3 6 6 0 0 0-2 4c0 3.4 2 5.4 6 6-.5.5-1 1.2-1 2.5"
		/>
	{:else if id === 'node'}
		<path stroke="#78af54" d="m12 2 9 5v10l-9 5-9-5V7zm-3 14V9l6 7V9" />
	{:else if id === 'uv'}
		<path stroke="#d17af5" stroke-width="2.6" d="M2 8v5a4 4 0 1 0 8 0V8m3 0 4 9 4-9" />
	{:else if id === 'ripgrep'}
		<circle cx="10" cy="10" r="7" stroke="#62bad7" /><path d="m15 15 6 6M7 10h6" stroke="#62bad7" />
	{:else if id === 'jq'}
		<path stroke="#66a7f6" d="M9 3c-6 0 0 9-6 9 6 0 0 9 6 9m6-18c6 0 0 9 6 9-6 0 0 9-6 9" />
	{:else if id === 'fzf'}
		<path stroke="#bb90ee" d="m3 7 5 5-5 5m9-10h9m-9 5h6m-6 5h3" />
	{:else if id === 'ollama'}
		<path d="M7 9C4 3 8-1 10 7h4c2-8 6-4 3 2 7 15-17 15-10 0ZM9 12h.1m5.9 0h.1M11 16h2" />
	{:else if id === 'supabase'}
		<path d="M13 2 3 14h8v8l10-12h-8z" fill="#42cb91" stroke="#42cb91" />
	{/if}
</svg>
