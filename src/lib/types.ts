import type { SnapshotPackages } from './packages';

export interface SnapshotMacOSPref {
	domain: string;
	key: string;
	value: string;
	type?: string;
	desc?: string;
	host?: string;
}

export interface ConfigSnapshot {
	packages?: SnapshotPackages;
	macos_prefs?: SnapshotMacOSPref[];
	shell?: {
		default?: string;
		oh_my_zsh?: boolean;
		theme?: string;
	};
	git?: Record<string, string>;
	dev_tools?: Array<string | { name?: string }>;
	[key: string]: unknown;
}
