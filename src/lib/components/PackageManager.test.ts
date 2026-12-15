// @vitest-environment node
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import PackageManager from './PackageManager.svelte';

function makeProps(packages: [string, string][], essentials: string[] = []) {
	return {
		selectedPackages: new Map(packages),
		essentialPackages: new Set(essentials),
		basePreset: 'developer',
		togglePackage: () => {},
		toggleEssential: () => {},
		setEssentialBatch: () => {},
		onPresetChange: () => {}
	};
}

describe('PackageManager', () => {
	it('renders star toggles, filter pills, and batch mark action for selected packages', () => {
		const { body } = render(PackageManager, {
			props: makeProps([
				['formula:git', 'formula'],
				['cask:visual-studio-code', 'cask'],
				['npm:typescript', 'npm']
			])
		});

		expect(body).toContain('Star essentials for Quick Setup');
		expect(body).toContain('aria-label="Mark git as essential"');
		expect(body).toContain('aria-label="Mark visual-studio-code as essential"');
		expect(body).toContain('aria-label="Mark typescript as essential"');
		expect(body).toContain('Mark all essential');
		expect(body).not.toContain('Clear essential');
		expect(body).toContain('Formulae');
		expect(body).toContain('Casks');
		expect(body).toContain('NPM');
	});

	it('shows essential count, active star state, and clear button when essentials exist', () => {
		const { body } = render(PackageManager, {
			props: makeProps(
				[
					['formula:git', 'formula'],
					['cask:visual-studio-code', 'cask']
				],
				['formula:git']
			)
		});

		expect(body).toContain('1 of 2 essential');
		expect(body).toContain('aria-label="Unmark git as essential"');
		expect(body).toContain('aria-label="Mark visual-studio-code as essential"');
		expect(body).toContain('Mark all essential');
		expect(body).toContain('Clear essential');
	});

	it('hides mark-all button when every package is already essential', () => {
		const { body } = render(PackageManager, {
			props: makeProps(
				[
					['formula:git', 'formula'],
					['formula:ripgrep', 'formula']
				],
				['formula:git', 'formula:ripgrep']
			)
		});

		expect(body).toContain('2 of 2 essential');
		expect(body).not.toContain('Mark all essential');
		expect(body).toContain('Clear essential');
		// Single package type hides redundant type filter pills
		expect(body).not.toContain('Filter packages by type');
	});

	it('hides filter and batch toolbar when no software packages are selected', () => {
		const { body } = render(PackageManager, {
			props: makeProps([['tap:oven-sh/bun', 'tap']])
		});

		expect(body).not.toContain('Filter packages by essential status');
		expect(body).not.toContain('Mark all essential');
		expect(body).toContain('No packages — pick a preset or add one below.');
	});
});
