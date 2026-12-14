import type { SnapshotPackages } from './packages';

export interface SnapshotMacOSPref {
	domain: string;
	key: string;
	value: string;
	type?: string;
	desc?: string;
	host?: string;
	unset?: boolean;
}

export interface ConfigSnapshot {
	packages?: SnapshotPackages;
	unmanaged_apps?: { name: string; bundle_id?: string }[] | null;
	macos_prefs?: SnapshotMacOSPref[] | null;
	shell?: {
		default?: string;
		oh_my_zsh?: boolean;
		theme?: string;
		plugins?: string[];
	};
	git?: Record<string, string>;
	dev_tools?: Array<string | { name?: string; version?: string }> | null;
	[key: string]: unknown;
}
