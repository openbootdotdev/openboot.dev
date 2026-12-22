import { describe, expect, it } from 'vitest';
import { GET } from './+server';

describe('GET /api/packages', () => {
	it('serves AI coding tools with cask installer and preserves existing installer mappings', async () => {
		const response = await GET({} as Parameters<typeof GET>[0]);
		expect(response.status).toBe(200);

		const body = (await response.json()) as {
			packages: Array<{
				name: string;
				desc: string;
				category: string;
				type: string;
				installer: string;
			}>;
		};

		const byName = new Map(body.packages.map((pkg) => [pkg.name, pkg]));

		for (const name of [
			'codex',
			'codex-app',
			'claude-code',
			'cmux',
			'antigravity',
			'grok-bot',
			'antigravity-cli',
			'grok-build-app',
			'chatgpt'
		]) {
			const pkg = byName.get(name);
			expect(pkg, `expected ${name} in /api/packages`).toBeDefined();
			expect(pkg?.installer).toBe('cask');
			expect(pkg?.desc.length).toBeGreaterThan(0);
		}

		expect(byName.get('opencode')?.installer).toBe('formula');
		expect(byName.get('supabase')?.installer).toBe('formula');
		expect(byName.get('curl')?.installer).toBe('formula');
		expect(byName.get('typescript')?.installer).toBe('npm');
	});
});
