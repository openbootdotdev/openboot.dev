import { json } from '@sveltejs/kit';
import { normalizePackages, resolvePackages, type PackageInput, type SnapshotPackages } from '$lib/packages';
import type { RequestHandler } from './$types';
import { getPackageDescription } from '$lib/package-metadata';
import { getUserIdAndName, getConfigCLIData, getValidToken } from '$lib/server/db';

export const GET: RequestHandler = async ({ platform, params, request }) => {
	const env = platform?.env;
	if (!env) {
		return json({ error: 'Platform env not available' }, { status: 500 });
	}

	const user = await getUserIdAndName(env.DB, params.username);

	if (!user) {
		return json({ error: 'User not found' }, { status: 404 });
	}

	const config = await getConfigCLIData(env.DB, user.id, params.slug);

	if (!config) {
		return json({ error: 'Config not found' }, { status: 404 });
	}

	if (config.visibility === 'private') {
		const authHeader = request.headers.get('authorization') || '';
		const token = authHeader.replace(/^Bearer\s+/i, '');
		if (!token) {
			return json({ error: 'Config is private' }, { status: 403 });
		}
		const tokenRow = await getValidToken(env.DB, token);
		if (!tokenRow || tokenRow.user_id !== user.id) {
			return json({ error: 'Config is private' }, { status: 403 });
		}
	}

	let snapshotPackages: SnapshotPackages | undefined;
	type MacOSPrefOut = { domain: string; key: string; type: string; value: string; desc: string; host?: string };
	let macosPrefs: MacOSPrefOut[] | null = null;

	if (config.snapshot) {
		try {
			const snapshot = JSON.parse(config.snapshot);
			snapshotPackages = snapshot.packages;
			if (Array.isArray(snapshot.macos_prefs) && snapshot.macos_prefs.length > 0) {
				const filtered = snapshot.macos_prefs
					.filter(
						(p: unknown): p is Record<string, unknown> =>
							typeof p === 'object' &&
							p !== null &&
							typeof (p as Record<string, unknown>).domain === 'string' &&
							typeof (p as Record<string, unknown>).key === 'string' &&
							typeof (p as Record<string, unknown>).value === 'string'
					)
					.map((p: Record<string, unknown>) => {
						const out: MacOSPrefOut = {
							domain: p.domain as string,
							key: p.key as string,
							type: typeof p.type === 'string' ? p.type : '',
							value: p.value as string,
							desc: typeof p.desc === 'string' ? p.desc : ''
						};
						// `host` selects the ByHost scope (defaults -currentHost). Mirrors Go `omitempty`:
						// only emit when non-empty so payloads stay clean for the common main-domain case.
						if (typeof p.host === 'string' && p.host !== '') out.host = p.host;
						return out;
					});
				if (filtered.length > 0) macosPrefs = filtered;
			}
		} catch (err) {
			console.error(`[config] failed to parse snapshot for ${params.username}/${params.slug}:`, err);
		}
	}

	const rawPackages: PackageInput[] = JSON.parse(config.packages || '[]');
	const groups = resolvePackages(normalizePackages(rawPackages, snapshotPackages));
	const withDescription = (pkg: { name: string; desc?: string; essential?: boolean }) => ({
		name: pkg.name,
		desc: pkg.desc || getPackageDescription(pkg.name),
		...(pkg.essential ? { essential: true } : {})
	});
	const formulae = groups.formulae.map(withDescription);
	const casks = groups.casks.map(withDescription);
	const npms = groups.npm.map(withDescription);
	const taps = groups.taps.map((tap) => tap.name);

	return json({
		username: user.username,
		slug: config.slug,
		name: config.name,
		preset: config.base_preset,
		packages: formulae,
		casks,
		taps,
		npm: npms,
		dotfiles_repo: config.dotfiles_repo || '',
		post_install: config.custom_script
			? config.custom_script
					.split('\n')
					.map((s: string) => s.trim())
					.filter((s: string) => s.length > 0)
			: [],
		macos_prefs: macosPrefs
	});
};
