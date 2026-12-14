// @vitest-environment node
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import DesktopApps from './DesktopApps.svelte';

describe('Desktop Apps', () => {
	it('shows manual apps by name, escaping user content and omitting metadata', () => {
		const apps = [{ name: 'Example <App>', bundle_id: 'org.example.app' }, { name: '微信' }, { name: ' ' }];
		const { body } = render(DesktopApps, { props: { apps } });
		expect(body).toContain('Desktop Apps');
		expect(body).toContain('Install these apps manually');
		expect(body).toContain('Example &lt;App');
		expect(body).toContain('微信');
		expect(body).not.toContain('org.example.app');
		expect(body.match(/<li\b/g)).toHaveLength(2);
	});

	it.each([undefined, null, [], [{ name: ' ' }]])('hides the section for %j', (apps) => {
		const { body } = render(DesktopApps, { props: { apps } });
		expect(body).not.toContain('Desktop Apps');
	});
});
