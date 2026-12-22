import { describe, expect, it } from 'vitest';
import { buildCommand, groups, readSelection, selectTools, shareLink, starters } from './setup';

const origin = 'https://openboot.dev';

describe('AI coding setup', () => {
	it('starts with Essentials in a packages-only preview', () => {
		const selection = readSelection(null);
		expect(selection).toEqual(starters[0].ids);
		expect(buildCommand(selection, true)).toBe(
			`openboot install --packages-only --dry-run --from <(echo '{"casks":["claude-code","codex","ghostty"],"packages":["gh","node","uv","ripgrep","jq"]}')`
		);
	});

	it.each(starters)('round trips $name through a shared link', ({ ids }) => {
		const url = new URL(shareLink(origin, ids));
		expect(url.pathname).toBe('/ai-coding-setup');
		expect([...url.searchParams.keys()]).toEqual(['tools']);
		const restored = readSelection(url.searchParams.get('tools'));
		expect(restored.sort()).toEqual([...ids].sort());
		expect(buildCommand(restored, false)).toBe(buildCommand(ids, true).replace(' --dry-run', ''));
	});

	it('classifies every tool using the installer supported by the CLI', () => {
		const ids = groups.flatMap((group) => group.tools.map((tool) => tool.id));
		const command = buildCommand(ids, true);
		expect(JSON.parse(command.split("'")[1])).toEqual({
			casks: ['claude-code', 'codex', 'antigravity-cli', 'ghostty', 'visual-studio-code', 'grok-build-app', 'chatgpt'],
			packages: ['opencode', 'gh', 'node', 'uv', 'ripgrep', 'jq', 'fzf', 'ollama', 'supabase']
		});
		expect(ids.every((id) => /^[a-z0-9-]+$/.test(id))).toBe(true);
	});

	it('uses stable catalog order and filters out duplicate and untrusted names', () => {
		const ids = ['uv', 'gh', 'uv', '__proto__', "codex' ; echo bad", '$(whoami)', 'curl'];
		expect(readSelection(ids.join(','))).toEqual(['gh', 'uv']);
		expect(shareLink(origin, ids)).toBe(`${origin}/ai-coding-setup?tools=gh,uv`);
		expect(buildCommand(ids, false)).toBe(`openboot install --packages-only --from <(echo '{"packages":["gh","uv"]}')`);
	});

	it('does not fall back to a larger setup when links are empty or invalid', () => {
		for (const query of ['', 'unknown', ',,']) {
			const ids = readSelection(query);
			expect(selectTools(ids)).toEqual([]);
			expect(shareLink(origin, ids)).toBe('');
			expect(buildCommand(ids, false)).toBe('');
		}
	});
});
