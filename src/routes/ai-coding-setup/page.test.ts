// @vitest-environment node
import { render } from 'svelte/server';
import { describe, expect, it, vi } from 'vitest';
import { page } from '$app/state';
import Setup from './+page.svelte';

vi.mock('$app/state', () => ({
	page: { url: new URL('https://openboot.dev/ai-coding-setup') }
}));

describe('AI coding setup page', () => {
	it('opens shared selections in preview mode even if a link requests install', () => {
		page.url.search = '?tools=gh,opencode,gh,unknown-tool&mode=install';
		const { body } = render(Setup);
		expect(body).toContain('2 tools');
		expect(body).toContain('--packages-only');
		expect(body).toContain('--dry-run');
		expect(body).not.toContain('unknown-tool');
	});

	it.each(['', '?tools=codex,chatgpt,gh,ripgrep', '?tools=codex', '?tools=chatgpt'])(
		'shows the Intel compatibility notice for %s',
		(search) => {
			page.url.search = search;
			const { body } = render(Setup);
			expect(body).toContain('On an Intel Mac?');
			expect(body).toMatch(/January 15,\s+2027/);
			expect(body).toContain('20001756-end-of-intel-mac-support-for-chatgpt-and-codex');
		}
	);

	it.each(['?tools=opencode,ollama,uv,jq', '?tools=', '?tools=unknown-tool'])(
		'hides the Intel compatibility notice for %s',
		(search) => {
			page.url.search = search;
			const { body } = render(Setup);
			expect(body).not.toContain('On an Intel Mac?');
		}
	);

	it('shows an empty state for links with no recognized tools', () => {
		page.url.search = '?tools=unknown-tool';
		const { body } = render(Setup);
		expect(body).toContain('Choose at least one tool');
		expect(body).not.toContain('--packages-only');
	});
});
