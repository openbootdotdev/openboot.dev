<script lang="ts">
	import { getHomebrewTap, isTapName, normalizePackages, resolvePackages } from '$lib/packages';
	interface SearchResult {
		name: string;
		desc: string;
		type: 'formula' | 'cask' | 'tap' | 'npm';
	}

	const {
		selectedPackages,
		essentialPackages = new Set<string>(),
		basePreset,
		togglePackage,
		toggleEssential = () => {},
		setEssentialBatch = () => {},
		onPresetChange
	}: {
		selectedPackages: Map<string, string>;
		essentialPackages?: ReadonlySet<string>;
		basePreset: string;
		togglePackage: (name: string, type: string, desc?: string) => void;
		toggleEssential?: (name: string, type: string) => void;
		setEssentialBatch?: (items: ReadonlyArray<{ name: string; type: string }>, essential: boolean) => void;
		onPresetChange: (preset: string) => void;
	} = $props();

	function pkgKey(name: string, type: string): string {
		return `${type}:${name}`;
	}

	const presets = ['minimal', 'developer', 'full', 'scratch'];

	/** Type → dot color, matching the package "DNA" language. */
	function dotColor(type: string): string {
		if (type === 'cask') return 'var(--amber)';
		if (type === 'npm') return '#7aa2e3';
		if (type === 'tap') return 'var(--text-muted)';
		return 'var(--accent)';
	}

	/** "cirruslabs/cli/tart" → "tart". Taps keep their full "owner/name" identity. */
	function displayName(name: string, type: string): string {
		if (type === 'tap') return name;
		if (name.includes('/')) return name.split('/').pop() as string;
		return name;
	}

	// Selected packages in insertion order.
	const selectedList = $derived(
		normalizePackages(
			Array.from(selectedPackages.entries()).map(([key, type]) => ({
				name: key.slice(type.length + 1),
				type
			}))
		)
	);
	const packageList = $derived(selectedList.filter((pkg) => pkg.type !== 'tap'));
	const taps = $derived(resolvePackages(selectedList).taps);

	type StatusFilter = 'all' | 'essential' | 'optional';
	type TypeFilter = 'all' | 'formula' | 'cask' | 'npm';

	let statusFilter = $state<StatusFilter>('all');
	let typeFilter = $state<TypeFilter>('all');

	const essentialCount = $derived(
		packageList.filter((pkg) => essentialPackages.has(pkgKey(pkg.name, pkg.type))).length
	);
	const optionalCount = $derived(packageList.length - essentialCount);

	const availableTypes = $derived(
		(
			[
				{ type: 'formula' as const, label: 'Formulae' },
				{ type: 'cask' as const, label: 'Casks' },
				{ type: 'npm' as const, label: 'NPM' }
			] as const
		)
			.map((entry) => ({
				...entry,
				count: packageList.filter((pkg) => pkg.type === entry.type).length
			}))
			.filter((entry) => entry.count > 0)
	);

	const effectiveTypeFilter = $derived<TypeFilter>(
		typeFilter !== 'all' && availableTypes.some((t) => t.type === typeFilter) ? typeFilter : 'all'
	);

	const filteredPackages = $derived(
		packageList.filter((pkg) => {
			if (effectiveTypeFilter !== 'all' && pkg.type !== effectiveTypeFilter) return false;
			const isEssential = essentialPackages.has(pkgKey(pkg.name, pkg.type));
			if (statusFilter === 'essential') return isEssential;
			if (statusFilter === 'optional') return !isEssential;
			return true;
		})
	);

	const visibleUnstarred = $derived(
		filteredPackages.filter((pkg) => !essentialPackages.has(pkgKey(pkg.name, pkg.type)))
	);
	const visibleStarred = $derived(filteredPackages.filter((pkg) => essentialPackages.has(pkgKey(pkg.name, pkg.type))));

	const batchScopeLabel = $derived.by(() => {
		if (effectiveTypeFilter === 'formula') return 'formulae';
		if (effectiveTypeFilter === 'cask') return 'casks';
		if (effectiveTypeFilter === 'npm') return 'npm';
		if (statusFilter === 'optional') return 'optional';
		if (statusFilter === 'essential') return 'essential';
		return 'all';
	});

	function resetFilters() {
		statusFilter = 'all';
		typeFilter = 'all';
	}
	let tapName = $state('');
	let tapError = $state('');

	function addTap() {
		const name = tapName.trim();
		if (!isTapName(name)) {
			tapError = 'Enter a Homebrew source as owner/repository.';
			return;
		}
		if (!selectedPackages.has(pkgKey(name, 'tap'))) togglePackage(name, 'tap');
		tapName = '';
		tapError = '';
	}

	let searchOpen = $state(false);
	let searchQuery = $state('');
	let searchResults = $state<SearchResult[]>([]);
	let searchLoading = $state(false);
	let searchInput = $state<HTMLInputElement | null>(null);
	let searchTimer: ReturnType<typeof setTimeout> | null = null;

	function isTapPackage(q: string): boolean {
		return getHomebrewTap(q) !== null && /^[a-z0-9_.+@/-]+$/i.test(q);
	}

	async function runSearch(query: string) {
		if (query.length < 2) {
			searchResults = [];
			return;
		}
		searchLoading = true;
		try {
			const [brewRes, npmRes] = await Promise.allSettled([
				fetch(`/api/homebrew/search?q=${encodeURIComponent(query)}`).then(
					(r) => r.json() as Promise<{ results?: SearchResult[] }>
				),
				fetch(`/api/npm/search?q=${encodeURIComponent(query)}`).then(
					(r) => r.json() as Promise<{ results?: Omit<SearchResult, 'type'>[] }>
				)
			]);
			const brew: SearchResult[] = brewRes.status === 'fulfilled' ? brewRes.value.results || [] : [];
			const npm: SearchResult[] =
				npmRes.status === 'fulfilled' ? (npmRes.value.results || []).map((r) => ({ ...r, type: 'npm' as const })) : [];
			searchResults = [...brew, ...npm];
			if (isTapPackage(query) && !searchResults.some((r) => r.name === query)) {
				searchResults.unshift(
					{ name: query, desc: 'Homebrew formula from a third-party source', type: 'formula' },
					{ name: query, desc: 'Homebrew cask from a third-party source', type: 'cask' }
				);
			}
		} catch {
			searchResults = [];
		} finally {
			searchLoading = false;
		}
	}

	function handleSearch(e: Event) {
		const value = (e.target as HTMLInputElement).value;
		searchQuery = value;
		if (searchTimer) clearTimeout(searchTimer);
		if (value.length < 2) {
			searchResults = [];
			return;
		}
		searchTimer = setTimeout(() => runSearch(value), 300);
	}

	async function openSearch() {
		searchOpen = true;
		await Promise.resolve();
		searchInput?.focus();
	}

	function closeSearch() {
		searchOpen = false;
		searchQuery = '';
		searchResults = [];
	}
</script>

<div class="card">
	<div class="field-label">Base preset</div>
	<div class="presets">
		{#each presets as p (p)}
			<button class="preset" class:active={basePreset === p} onclick={() => onPresetChange(p)}>{p}</button>
		{/each}
	</div>

	<div class="pkg-header">
		<div class="field-label field-label-inline">Packages</div>
		{#if packageList.length > 0}
			<span class="pkg-hint">
				{#if essentialCount > 0}
					<span class="pkg-hint-star">★</span> {essentialCount} of {packageList.length} essential
				{:else}
					Star essentials for Quick Setup
				{/if}
			</span>
		{/if}
	</div>

	{#if packageList.length > 0}
		<div class="pkg-toolbar">
			<div class="filter-group" role="group" aria-label="Filter packages by essential status">
				<button
					type="button"
					class="filter-pill"
					class:active={statusFilter === 'all'}
					aria-pressed={statusFilter === 'all'}
					onclick={() => (statusFilter = 'all')}
				>
					All <span class="pill-count">{packageList.length}</span>
				</button>
				<button
					type="button"
					class="filter-pill"
					class:active={statusFilter === 'essential'}
					aria-pressed={statusFilter === 'essential'}
					onclick={() => (statusFilter = 'essential')}
				>
					<span class="pill-star" aria-hidden="true">★</span> Essential
					<span class="pill-count">{essentialCount}</span>
				</button>
				<button
					type="button"
					class="filter-pill"
					class:active={statusFilter === 'optional'}
					aria-pressed={statusFilter === 'optional'}
					onclick={() => (statusFilter = 'optional')}
				>
					Optional <span class="pill-count">{optionalCount}</span>
				</button>
			</div>

			{#if availableTypes.length > 1}
				<div class="filter-group" role="group" aria-label="Filter packages by type">
					{#each availableTypes as item (item.type)}
						<button
							type="button"
							class="filter-pill"
							class:active={effectiveTypeFilter === item.type}
							aria-pressed={effectiveTypeFilter === item.type}
							onclick={() => (typeFilter = effectiveTypeFilter === item.type ? 'all' : item.type)}
						>
							<span class="chip-dot" style="background:{dotColor(item.type)};"></span>
							{item.label}
							<span class="pill-count">{item.count}</span>
						</button>
					{/each}
				</div>
			{/if}

			{#if visibleUnstarred.length > 0 || visibleStarred.length > 0}
				<div class="batch-actions">
					{#if visibleUnstarred.length > 0}
						<button type="button" class="batch-btn" onclick={() => setEssentialBatch(visibleUnstarred, true)}>
							<span class="batch-star" aria-hidden="true">★</span>
							{batchScopeLabel === 'all' ? 'Mark all essential' : `Mark ${batchScopeLabel} essential`}
						</button>
					{/if}
					{#if visibleStarred.length > 0}
						<button type="button" class="batch-btn subtle" onclick={() => setEssentialBatch(visibleStarred, false)}>
							{batchScopeLabel === 'all' || batchScopeLabel === 'essential'
								? 'Clear essential'
								: `Clear ${batchScopeLabel}`}
						</button>
					{/if}
				</div>
			{/if}
		</div>
	{/if}

	<div class="chips">
		{#each filteredPackages as pk (pk.type + ':' + pk.name)}
			{@const isEssential = essentialPackages.has(pkgKey(pk.name, pk.type))}
			<span class="chip" class:essential={isEssential}>
				<button
					type="button"
					class="chip-star"
					class:active={isEssential}
					aria-pressed={isEssential}
					aria-label={isEssential ? `Unmark ${pk.name} as essential` : `Mark ${pk.name} as essential`}
					title={isEssential
						? 'Essential (Quick Setup) — click to make optional'
						: 'Optional — click to mark as essential'}
					onclick={() => toggleEssential(pk.name, pk.type)}
				>
					<svg
						width="12"
						height="12"
						viewBox="0 0 24 24"
						fill={isEssential ? 'currentColor' : 'none'}
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
						><polygon
							points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
						/></svg
					>
				</button>
				<span class="chip-dot" style="background:{dotColor(pk.type)};"></span>{displayName(pk.name, pk.type)}
				<button
					type="button"
					class="chip-x"
					aria-label="Remove {pk.name}"
					onclick={() => togglePackage(pk.name, pk.type)}>×</button
				>
			</span>
		{/each}
		{#if packageList.length === 0}
			<span class="chips-empty">No packages — pick a preset or add one below.</span>
		{:else if filteredPackages.length === 0}
			<span class="chips-empty">
				{#if statusFilter === 'essential'}
					No essential packages yet — star packages for Quick Setup.
				{:else}
					No packages match this filter.
				{/if}
				<button type="button" class="chips-reset" onclick={resetFilters}>Show all</button>
			</span>
		{/if}
	</div>

	{#if !searchOpen}
		<button class="add-pkg" onclick={openSearch}>
			<svg
				width="14"
				height="14"
				viewBox="0 0 24 24"
				fill="none"
				stroke="var(--text-muted)"
				stroke-width="2"
				stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg
			>
			<span>Search Homebrew &amp; npm to add a package…</span>
		</button>
	{:else}
		<div class="search">
			<div class="search-bar">
				<svg
					class="search-icon"
					width="15"
					height="15"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></svg
				>
				<input
					bind:this={searchInput}
					class="search-input"
					value={searchQuery}
					oninput={handleSearch}
					onkeydown={(e) => e.key === 'Escape' && closeSearch()}
					placeholder="Search Homebrew & npm…"
				/>
				<button class="search-close" aria-label="Close search" onclick={closeSearch}>×</button>
			</div>
			{#if searchLoading}
				<div class="search-status">Searching…</div>
			{:else if searchQuery.length >= 2 && searchResults.length === 0}
				<div class="search-status">No results for "{searchQuery}"</div>
			{:else if searchResults.length > 0}
				<div class="results">
					{#each searchResults as result (result.type + ':' + result.name)}
						{@const on = selectedPackages.has(pkgKey(result.name, result.type))}
						<button class="result" class:on onclick={() => togglePackage(result.name, result.type, result.desc)}>
							<span class="result-dot" style="background:{dotColor(result.type)};"></span>
							<span class="result-name">{result.name}</span>
							{#if result.desc}<span class="result-desc">{result.desc}</span>{/if}
							<span class="result-mark">{on ? '✓' : '+'}</span>
						</button>
					{/each}
				</div>
			{/if}
		</div>
	{/if}
	<details class="tap-sources">
		<summary>Homebrew taps <span>{taps.length}</span></summary>
		<p class="tap-hint">
			Sources are added automatically for selected packages. Keep a source independently to retain it after removing its
			packages.
		</p>
		{#each taps as tap (tap.name)}
			<div class="tap-source">
				<div>
					<span class="tap-name">{tap.name}</span>
					{#if tap.requiredBy.length > 0}
						<p class="tap-hint" title={tap.requiredBy.join(', ')}>
							Required by {tap.requiredBy.map((name) => displayName(name, 'formula')).join(', ')}
						</p>
					{/if}
				</div>
				<label class="tap-keep">
					<input
						type="checkbox"
						checked={tap.explicit}
						aria-label="Keep {tap.name} independently"
						onchange={() => togglePackage(tap.name, 'tap')}
					/>
					Keep independently
				</label>
			</div>
		{/each}
		<form
			class="tap-add"
			onsubmit={(event) => {
				event.preventDefault();
				addTap();
			}}
		>
			<input aria-label="Homebrew tap" placeholder="owner/repository" bind:value={tapName} />
			<button type="submit">Add source</button>
		</form>
		{#if tapError}<p class="tap-error" role="alert">{tapError}</p>{/if}
	</details>
</div>

<style>
	.tap-sources {
		margin-top: 22px;
		border-top: 1px solid var(--border);
		padding-top: 16px;
	}
	.tap-sources summary {
		cursor: pointer;
		font-size: 0.8rem;
		color: var(--text-secondary);
	}
	.tap-sources summary span {
		color: var(--text-muted);
		margin-left: 6px;
	}
	.tap-hint {
		color: var(--text-muted);
		font-size: 0.72rem;
		line-height: 1.6;
		margin: 8px 0;
	}
	.tap-source {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		padding: 10px 0;
		border-bottom: 1px solid var(--border);
		flex-wrap: wrap;
	}
	.tap-name {
		font-size: 0.8rem;
		overflow-wrap: anywhere;
	}
	.tap-keep {
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: 0.7rem;
		color: var(--text-secondary);
	}
	.tap-add {
		display: flex;
		gap: 8px;
		margin-top: 12px;
		flex-wrap: wrap;
	}
	.tap-add input {
		flex: 1;
		min-width: 120px;
		padding: 8px 10px;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--bg-primary);
		color: var(--text-primary);
		font: inherit;
		font-size: 0.78rem;
	}
	.tap-add button {
		padding: 8px 10px;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--bg-secondary);
		color: var(--text-secondary);
		font: inherit;
		font-size: 0.75rem;
		cursor: pointer;
	}
	.tap-error {
		color: var(--danger, #c44);
		font-size: 0.75rem;
	}

	.card {
		background: var(--bg-secondary);
		border: 1px solid var(--border);
		border-radius: 14px;
		padding: 22px;
	}

	.field-label {
		font-size: 0.74rem;
		color: var(--text-secondary);
		margin-bottom: 11px;
	}

	.pkg-header {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
		flex-wrap: wrap;
		margin-top: 22px;
		margin-bottom: 10px;
	}

	.field-label-inline {
		margin-bottom: 0;
	}

	.pkg-hint {
		font-size: 0.72rem;
		color: var(--text-muted);
	}

	.pkg-hint-star {
		color: var(--amber);
	}

	.pkg-toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		margin-bottom: 12px;
	}

	.filter-group {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px;
	}

	.filter-pill {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		padding: 4px 9px;
		background: var(--bg-tertiary);
		border: 1px solid var(--border);
		border-radius: 6px;
		font-family: inherit;
		font-size: 0.72rem;
		color: var(--text-secondary);
		cursor: pointer;
		transition:
			border-color 0.15s ease,
			color 0.15s ease,
			background 0.15s ease;
	}

	.filter-pill:hover {
		border-color: var(--border-hover);
		color: var(--text-primary);
	}

	.filter-pill.active {
		background: var(--bg-hover);
		border-color: var(--accent);
		color: var(--text-primary);
	}

	.pill-star {
		color: var(--amber);
		font-size: 0.7rem;
		line-height: 1;
	}

	.pill-count {
		color: var(--text-muted);
		font-variant-numeric: tabular-nums;
	}

	.batch-actions {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		margin-left: auto;
		flex-wrap: wrap;
	}

	.batch-btn {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		padding: 4px 9px;
		background: none;
		border: 1px solid var(--border-hover);
		border-radius: 6px;
		font-family: inherit;
		font-size: 0.72rem;
		color: var(--text-secondary);
		cursor: pointer;
		transition:
			border-color 0.15s ease,
			color 0.15s ease,
			background 0.15s ease;
	}

	.batch-btn:hover {
		border-color: var(--amber);
		color: var(--text-primary);
		background: color-mix(in srgb, var(--amber) 8%, transparent);
	}

	.batch-btn.subtle:hover {
		border-color: var(--border-hover);
		background: var(--bg-tertiary);
	}

	.batch-star {
		color: var(--amber);
		font-size: 0.7rem;
		line-height: 1;
	}

	.presets {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
	}

	.preset {
		padding: 9px 16px;
		border-radius: 8px;
		font-family: inherit;
		font-size: 0.82rem;
		cursor: pointer;
		background: var(--bg-secondary);
		color: var(--text-secondary);
		border: 1px solid var(--border-hover);
		text-transform: capitalize;
		transition: all 0.15s ease;
	}

	.preset:hover {
		color: var(--text-primary);
	}

	.preset.active {
		background: var(--accent);
		color: var(--bg-primary);
		border-color: var(--accent);
	}

	.chips {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
		margin-bottom: 14px;
	}

	.chip {
		display: inline-flex;
		align-items: center;
		gap: 7px;
		padding: 7px 10px 7px 9px;
		background: var(--bg-tertiary);
		border: 1px solid var(--border-hover);
		border-radius: 8px;
		font-size: 0.8rem;
		color: var(--text-primary);
		transition:
			border-color 0.15s ease,
			background 0.15s ease;
	}

	.chip.essential {
		border-color: color-mix(in srgb, var(--amber) 45%, var(--border-hover));
		background: color-mix(in srgb, var(--amber) 8%, var(--bg-tertiary));
	}

	.chip-star {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: none;
		border: none;
		padding: 0;
		color: var(--text-muted);
		cursor: pointer;
		line-height: 1;
		opacity: 0.65;
		transition:
			color 0.15s ease,
			opacity 0.15s ease,
			transform 0.15s ease;
	}

	.chip-star:hover {
		color: var(--amber);
		opacity: 1;
		transform: scale(1.1);
	}

	.chip-star.active {
		color: var(--amber);
		opacity: 1;
	}

	.chip-dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		flex-shrink: 0;
	}

	.chip-x {
		background: none;
		border: none;
		padding: 0 0 0 2px;
		color: var(--text-muted);
		cursor: pointer;
		font-family: inherit;
		font-size: 0.95rem;
		line-height: 1;
		transition: color 0.15s ease;
	}

	.chip-x:hover {
		color: var(--danger);
	}

	.chips-empty {
		font-size: 0.8rem;
		color: var(--text-muted);
	}

	.chips-reset {
		background: none;
		border: none;
		padding: 0;
		margin-left: 6px;
		color: var(--accent);
		font-family: inherit;
		font-size: inherit;
		cursor: pointer;
		text-decoration: underline;
		text-underline-offset: 2px;
	}

	.add-pkg {
		width: 100%;
		display: flex;
		align-items: center;
		gap: 8px;
		background: var(--bg-tertiary);
		border: 1px dashed var(--border-hover);
		border-radius: 8px;
		padding: 10px 12px;
		font-family: inherit;
		cursor: pointer;
		text-align: left;
		transition:
			border-color 0.15s ease,
			background 0.15s ease;
	}

	.add-pkg:hover {
		border-color: var(--accent);
		background: var(--bg-hover);
	}

	.add-pkg span {
		font-size: 0.82rem;
		color: var(--text-muted);
	}

	/* search */
	.search {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.search-bar {
		display: flex;
		align-items: center;
		gap: 9px;
		padding: 0 12px;
		background: var(--bg-tertiary);
		border: 1px solid var(--accent);
		border-radius: 8px;
	}

	.search-icon {
		color: var(--text-muted);
		flex-shrink: 0;
	}

	.search-input {
		flex: 1;
		padding: 10px 0;
		background: none;
		border: none;
		outline: none;
		font-family: inherit;
		font-size: 0.84rem;
		color: var(--text-primary);
	}

	.search-input::placeholder {
		color: var(--text-muted);
	}

	.search-close {
		background: none;
		border: none;
		color: var(--text-muted);
		cursor: pointer;
		font-size: 1.1rem;
		line-height: 1;
		padding: 0 2px;
		transition: color 0.15s ease;
	}

	.search-close:hover {
		color: var(--text-primary);
	}

	.search-status {
		font-size: 0.8rem;
		color: var(--text-muted);
		padding: 8px 2px;
	}

	.results {
		display: flex;
		flex-direction: column;
		gap: 2px;
		max-height: 280px;
		overflow-y: auto;
	}

	.result {
		display: flex;
		align-items: center;
		gap: 9px;
		width: 100%;
		padding: 9px 11px;
		background: var(--bg-tertiary);
		border: 1px solid var(--border);
		border-radius: 8px;
		font-family: inherit;
		text-align: left;
		cursor: pointer;
		transition: border-color 0.15s ease;
	}

	.result:hover {
		border-color: var(--border-hover);
	}

	.result.on {
		border-color: var(--accent);
	}

	.result-dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		flex-shrink: 0;
	}

	.result-name {
		font-size: 0.82rem;
		color: var(--text-primary);
		flex-shrink: 0;
	}

	.result-desc {
		font-size: 0.74rem;
		color: var(--text-muted);
		min-width: 0;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.result-mark {
		margin-left: auto;
		flex-shrink: 0;
		font-size: 0.85rem;
		color: var(--accent);
	}
</style>
