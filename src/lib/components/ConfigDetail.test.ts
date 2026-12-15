// @vitest-environment node
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import ConfigDetail from './ConfigDetail.svelte';

const baseUser = { username: 'alex', avatar_url: null };

function makeConfig(packages: { name: string; type: string; essential?: boolean }[]) {
	return {
		id: 'cfg_1',
		slug: 'dev-setup',
		name: 'Dev Setup',
		description: 'Daily driver',
		base_preset: 'developer',
		visibility: 'public',
		packages
	};
}

describe('ConfigDetail essential display', () => {
	it('keeps the existing layout without stars or filters when no packages are essential', () => {
		const { body } = render(ConfigDetail, {
			props: {
				configUser: baseUser,
				config: makeConfig([
					{ name: 'git', type: 'formula' },
					{ name: 'visual-studio-code', type: 'cask' },
					{ name: 'typescript', type: 'npm' }
				]),
				packageDescriptions: { git: 'Version control' }
			}
		});

		expect(body).toContain('git');
		expect(body).toContain('visual-studio-code');
		expect(body).not.toContain('Filter packages');
		expect(body).not.toContain('Essential package');
		expect(body).not.toContain('aria-label="Essential"');
	});

	it('shows star badges, meta summary, and All/Essential filter when essential packages exist', () => {
		const { body } = render(ConfigDetail, {
			props: {
				configUser: baseUser,
				config: makeConfig([
					{ name: 'git', type: 'formula', essential: true },
					{ name: 'ripgrep', type: 'formula' },
					{ name: 'visual-studio-code', type: 'cask', essential: true },
					{ name: 'typescript', type: 'npm', essential: true }
				]),
				packageDescriptions: { git: 'Version control' }
			}
		});

		expect(body).toContain('Filter packages');
		expect(body).toContain('3 of 4');
		expect(body.match(/aria-label="Essential"/g)).toHaveLength(3);
	});
});
