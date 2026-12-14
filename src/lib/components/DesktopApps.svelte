<script lang="ts">
	import type { ConfigSnapshot } from '$lib/types';

	type Apps = NonNullable<ConfigSnapshot['unmanaged_apps']>;
	const { apps, onChange }: { apps: ConfigSnapshot['unmanaged_apps']; onChange?: (apps: Apps) => void } = $props();

	let draft = $state('');
	// Keep original indices so hidden malformed entries don't shift removal targets.
	const entries = $derived(Array.isArray(apps) ? apps : []);
	const visible = $derived(
		entries
			.map((app, index) => ({ index, name: typeof app?.name === 'string' ? app.name.trim() : '' }))
			.filter(({ name }) => name)
	);
	const duplicate = $derived(visible.some(({ name }) => name.toLowerCase() === draft.trim().toLowerCase()));

	function addApp(event: SubmitEvent) {
		event.preventDefault();
		const name = draft.trim();
		if (!name || duplicate) return;
		onChange?.([...entries, { name }]);
		draft = '';
	}
</script>

{#if visible.length || onChange}
	<section>
		<h3>Desktop Apps <span>{visible.length}</span></h3>
		<p>Install these apps manually.</p>
		<ul>
			{#each visible as { name, index } (index)}
				<li class:editable={!!onChange}>
					{name}
					{#if onChange}
						<button
							type="button"
							aria-label="Remove {name}"
							onclick={() => onChange(entries.filter((_, i) => i !== index))}>×</button
						>
					{/if}
				</li>
			{/each}
		</ul>
		{#if onChange}
			<form onsubmit={addApp}>
				<input aria-label="Desktop app name" placeholder="App name" bind:value={draft} />
				<button type="submit" disabled={!draft.trim() || duplicate}>Add app</button>
			</form>
			{#if duplicate}<p role="status">This app is already listed.</p>{/if}
		{/if}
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

	.editable,
	form {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.editable {
		background: var(--bg-tertiary);
		border-color: var(--border-hover);
		font-size: 0.8rem;
	}

	button {
		font: inherit;
		cursor: pointer;
	}

	li button {
		border: none;
		background: none;
		color: var(--text-muted);
		padding: 0 0 0 2px;
		font-size: 0.95rem;
	}

	li button:hover {
		color: var(--danger);
	}

	form {
		margin-top: 12px;
		font-size: 0.8rem;
	}

	input,
	form button {
		font: inherit;
		padding: 8px 10px;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--bg-secondary);
		color: var(--text-primary);
	}

	input {
		flex: 1;
		min-width: 0;
		background: var(--bg-primary);
	}

	button:disabled {
		opacity: 0.5;
		cursor: default;
	}
</style>
