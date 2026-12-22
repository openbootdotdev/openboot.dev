import type { PackageMetadata } from './package-metadata';
import { PRESET_PACKAGES } from './presets';

// Build sets of cask and npm package names from presets (source of truth for installer type).
const caskNames = new Set<string>();
const npmNames = new Set<string>();
for (const preset of Object.values(PRESET_PACKAGES)) {
	for (const name of preset.cask) caskNames.add(name);
	for (const name of preset.npm ?? []) npmNames.add(name);
}

export function getInstaller(pkg: PackageMetadata): 'formula' | 'cask' | 'npm' {
	if (pkg.installer) return pkg.installer;
	if (npmNames.has(pkg.name)) return 'npm';
	if (caskNames.has(pkg.name) || pkg.type === 'gui') return 'cask';
	return 'formula';
}
