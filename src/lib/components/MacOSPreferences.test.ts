// @vitest-environment node
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import { getCatalogItem } from '$lib/macos-prefs-catalog';
import MacOSPreferencesDisplay from './MacOSPreferencesDisplay.svelte';
import MacOSPreferencesEditor from './MacOSPreferencesEditor.svelte';

const domain = 'com.apple.dock';
const key = 'minimize-to-application';
const label = 'Minimize windows into application icon';

describe('Dock window minimization', () => {
	it('offers the preference without adding it to new configs automatically', () => {
		expect(getCatalogItem(domain, key)).toMatchObject({ category: 'Dock', label, type: 'bool', defaultValue: 'true' });
		const { body } = render(MacOSPreferencesEditor, { props: { macosPrefs: [] } });
		expect(body).toContain(`aria-checked="false" aria-label="${label}"`);
	});

	it.each([
		['1', 'ON'],
		['0', 'OFF']
	])('recognizes the captured value %s as a Dock setting', (value, state) => {
		const pref = { domain, key, type: 'bool', value, desc: label };
		const editor = render(MacOSPreferencesEditor, { props: { macosPrefs: [pref] } });
		expect(editor.body).toContain(`aria-checked="true" aria-label="${label}"`);
		expect(editor.body).not.toContain('Custom');

		const { body } = render(MacOSPreferencesDisplay, {
			props: {
				prefCategoryNames: ['Dock'],
				prefsByCategory: { Dock: [{ pref, catalogItem: getCatalogItem(domain, key) }] }
			}
		});
		expect(body).toContain(label);
		expect(body).toContain(`>${state}</span>`);
	});
});
