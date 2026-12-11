<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Component as SvelteComponent } from 'svelte';
	import type { DocMeta, DocGroup } from '../docs-data';

	interface PageData {
		groups: DocGroup[];
		allDocs: DocMeta[];
		component: SvelteComponent;
		meta: { title: string; description: string; group: string; order: number };
		slug: string;
	}

	const { data }: { data: PageData } = $props();

	const allDocs = $derived(data.allDocs ?? []);
	const slug = $derived(data.slug);
	const meta = $derived(data.meta);
	const Component = $derived(data.component);
	const title = $derived(`${meta?.title ?? 'Docs'} — OpenBoot Docs`);
	const description = $derived(
		meta?.description || 'Documentation for OpenBoot — the open-source macOS development environment setup tool.'
	);
	const canonical = $derived(`https://openboot.dev/docs/${slug}`);
	// Script text does not decode HTML entities. Use JSON escapes for characters Svelte escapes in text.
	const structuredData = $derived(
		JSON.stringify({
			'@context': 'https://schema.org',
			'@type': 'TechArticle',
			headline: title,
			description,
			url: canonical,
			isPartOf: {
				'@type': 'CreativeWork',
				name: 'OpenBoot Documentation',
				url: 'https://openboot.dev/docs'
			},
			publisher: {
				'@type': 'Organization',
				name: 'OpenBoot',
				url: 'https://openboot.dev'
			}
		})
			.replaceAll('&', '\\u0026')
			.replaceAll('<', '\\u003c')
	);

	const currentIndex = $derived(allDocs.findIndex((d) => d.slug === slug));
	const prev = $derived(currentIndex > 0 ? allDocs[currentIndex - 1] : null);
	const next = $derived(currentIndex < allDocs.length - 1 ? allDocs[currentIndex + 1] : null);
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={canonical} />
	<meta property="og:type" content="article" />
	<link rel="canonical" href={canonical} />
	<svelte:element this={'script'} type="application/ld+json">{structuredData}</svelte:element>
</svelte:head>

<p class="docs-breadcrumb">
	<span class="accent">&gt;</span> docs{#if meta?.group}
		/ {meta.group.toLowerCase()}{/if}
</p>

<article class="prose">
	{#key slug}
		<Component />
	{/key}
</article>

<nav class="docs-nav-footer">
	{#if prev}
		<a class="nav-btn nav-prev" href={resolve('/docs/[slug]', { slug: prev.slug })}>
			<span class="nav-label">← Previous</span>
			<span class="nav-title">{prev.title}</span>
		</a>
	{:else}
		<span class="nav-spacer"></span>
	{/if}
	{#if next}
		<a class="nav-btn nav-next" href={resolve('/docs/[slug]', { slug: next.slug })}>
			<span class="nav-label">Next →</span>
			<span class="nav-title">{next.title}</span>
		</a>
	{:else}
		<span class="nav-spacer"></span>
	{/if}
</nav>

<style>
	.docs-breadcrumb {
		font-size: 0.8rem;
		color: var(--text-muted);
		margin-bottom: 16px;
	}

	.docs-breadcrumb .accent {
		color: var(--accent);
	}

	.docs-nav-footer {
		display: flex;
		justify-content: space-between;
		margin-top: 48px;
		padding-top: 24px;
		border-top: 1px solid var(--border);
		gap: 16px;
	}

	.nav-btn {
		flex: 1;
		display: block;
		padding: 16px 18px;
		border: 1px solid var(--border);
		border-radius: 10px;
		transition:
			border-color 0.2s,
			background 0.2s;
		text-decoration: none;
		color: inherit;
	}

	.nav-btn:hover {
		border-color: var(--border-hover);
		background: var(--bg-tertiary);
		text-decoration: none;
	}

	.nav-next {
		text-align: right;
	}

	.nav-label {
		display: block;
		font-size: 0.72rem;
		color: var(--text-muted);
	}

	.nav-title {
		display: block;
		font-size: 0.9rem;
		margin-top: 4px;
	}

	.nav-prev .nav-title {
		color: var(--text-primary);
	}
	.nav-next .nav-title {
		color: var(--accent);
	}

	.nav-spacer {
		flex: 1;
	}

	@media (max-width: 600px) {
		.docs-nav-footer {
			flex-direction: column;
		}
	}
</style>
