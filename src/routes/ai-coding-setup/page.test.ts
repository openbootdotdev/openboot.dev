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

	it('shows an empty state for links with no recognized tools', () => {
		page.url.search = '?tools=unknown-tool';
		const { body } = render(Setup);
		expect(body).toContain('Choose at least one tool');
		expect(body).not.toContain('--packages-only');
	});
});
