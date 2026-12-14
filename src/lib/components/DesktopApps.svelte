<script lang="ts">
	import type { ConfigSnapshot } from '$lib/types';

	const { apps }: { apps: ConfigSnapshot['unmanaged_apps'] } = $props();

	// Older uploads and raw JSON edits can contain malformed entries.
	const names = $derived(
		Array.isArray(apps) ? apps.map((app) => (typeof app?.name === 'string' ? app.name.trim() : '')).filter(Boolean) : []
	);
</script>

{#if names.length}
	<section>
		<h3>Desktop Apps <span>{names.length}</span></h3>
		<p>Install these apps manually. OpenBoot couldn’t match them to Homebrew casks.</p>
		<ul>
			{#each names as name, i (i)}
				<li>{name}</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	section {
		margin-top: 24px;
	}

	h3 {
		margin: 0;
		font-size: 0.95rem;
		font-weight: 500;
	}

	span,
	p {
		color: var(--text-muted);
		font-weight: 400;
	}

	p {
		margin: 6px 0 12px;
		font-size: 0.8rem;
		line-height: 1.5;
	}

	ul {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	li {
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 6px 10px;
		font-size: 0.85rem;
		overflow-wrap: anywhere;
	}
</style>
