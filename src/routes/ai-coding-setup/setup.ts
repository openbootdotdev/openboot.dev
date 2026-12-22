import { PACKAGE_METADATA } from '$lib/package-metadata';
import { getInstaller } from '$lib/package-installer';

export const groups = [
	{
		label: 'Coding agents',
		tools: [
			{ id: 'claude-code', name: 'Claude Code', detail: 'Anthropic' },
			{ id: 'codex', name: 'Codex CLI', detail: 'OpenAI' },
			{ id: 'opencode', name: 'OpenCode', detail: 'Multi-provider agent' },
			{ id: 'antigravity-cli', name: 'Antigravity CLI', detail: 'Google' }
		]
	},
	{
		label: 'Editors & apps',
		tools: [
			{ id: 'ghostty', name: 'Ghostty', detail: 'Terminal emulator' },
			{ id: 'visual-studio-code', name: 'VS Code', detail: 'Code editor' },
			{ id: 'grok-build-app', name: 'Grok Build', detail: 'Formerly Cursor' },
			{ id: 'chatgpt', name: 'ChatGPT', detail: 'Desktop app' }
		]
	},
	{
		label: 'Developer tools',
		tools: [
			{ id: 'gh', name: 'GitHub CLI', detail: 'Pull requests & issues' },
			{ id: 'node', name: 'Node.js', detail: 'JavaScript runtime' },
			{ id: 'uv', name: 'uv', detail: 'Python environments' },
			{ id: 'ripgrep', name: 'ripgrep', detail: 'Code search' },
			{ id: 'jq', name: 'jq', detail: 'JSON processor' },
			{ id: 'fzf', name: 'fzf', detail: 'Fuzzy finder' },
			{ id: 'ollama', name: 'Ollama', detail: 'Local model runner' },
			{ id: 'supabase', name: 'Supabase CLI', detail: 'Local development' }
		]
	}
] as const;

export type Tool = (typeof groups)[number]['tools'][number];
const catalog = groups.flatMap<Tool>((group) => group.tools);

export const starters: { name: string; ids: Tool['id'][] }[] = [
	{ name: 'Essentials', ids: ['claude-code', 'codex', 'ghostty', 'gh', 'node', 'uv', 'ripgrep', 'jq'] },
	{ name: 'Claude Code', ids: ['claude-code', 'gh', 'node', 'ripgrep'] },
	{ name: 'Codex', ids: ['codex', 'chatgpt', 'gh', 'ripgrep'] },
	{ name: 'Local AI', ids: ['opencode', 'ollama', 'uv', 'jq'] },
	{ name: 'Web apps', ids: ['claude-code', 'grok-build-app', 'node', 'gh', 'supabase'] }
];

// Only catalog entries reach the shell. Ignore duplicates and never interpolate query text.
export function selectTools(ids: readonly string[]) {
	return catalog.filter((tool) => ids.includes(tool.id));
}

export function readSelection(value: string | null) {
	return selectTools(value === null ? starters[0].ids : value.split(',')).map((tool) => tool.id);
}

export function shareLink(origin: string, ids: readonly string[]) {
	const names = selectTools(ids).map((tool) => tool.id);
	return names.length ? `${origin}/ai-coding-setup?tools=${names.join(',')}` : '';
}

export function buildCommand(ids: readonly string[], preview: boolean) {
	const tools = selectTools(ids);
	if (!tools.length) return '';
	const config: Record<string, string[]> = {};
	for (const { id } of tools) {
		const installer = getInstaller(PACKAGE_METADATA[id]);
		const key = installer === 'formula' ? 'packages' : installer === 'cask' ? 'casks' : 'npm';
		(config[key] ??= []).push(id);
	}
	// Process substitution keeps stdin attached to the wizard in zsh and bash.
	return `openboot install --packages-only${preview ? ' --dry-run' : ''} --from <(echo '${JSON.stringify(config)}')`;
}
