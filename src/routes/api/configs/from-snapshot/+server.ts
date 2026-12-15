import { json } from '@sveltejs/kit';
import { normalizePackages, preserveEssentialFlags, type PackageInput, type SnapshotPackages } from '$lib/packages';
import type { RequestHandler } from './$types';
import { getCurrentUser, slugify, generateId } from '$lib/server/auth';
import { validatePackages } from '$lib/server/validation';
import { checkRateLimit, getRateLimitKey, RATE_LIMITS } from '$lib/server/rate-limit';
import {
	getConfig,
	getConfigId,
	getConfigById,
	countUserConfigs,
	updateConfigFromSnapshot,
	createConfigFromSnapshot
} from '$lib/server/db';

export const POST: RequestHandler = async ({ platform, cookies, request }) => {
	const env = platform?.env;
	if (!env) return json({ error: 'Platform env not available' }, { status: 500 });

	const user = await getCurrentUser(request, cookies, env.DB, env.JWT_SECRET);
	if (!user) return json({ error: 'Unauthorized' }, { status: 401 });

	const rl = checkRateLimit(getRateLimitKey('config-write', user.id), RATE_LIMITS.CONFIG_WRITE);
	if (!rl.allowed) {
		return json(
			{ error: 'Rate limit exceeded' },
			{ status: 429, headers: { 'Retry-After': String(Math.ceil(rl.retryAfter! / 1000)) } }
		);
	}

	const contentLength = parseInt(request.headers.get('content-length') ?? '0', 10);
	if (contentLength > 1_048_576) {
		return json({ error: 'Snapshot payload too large (max 1MB)' }, { status: 413 });
	}

	let body;
	try {
		body = await request.json();
	} catch {
		return json({ error: 'Invalid request body' }, { status: 400 });
	}

	const { name, description, snapshot, config_slug, visibility, message } = body;

	if (!name) return json({ error: 'Name is required' }, { status: 400 });
	if (typeof name !== 'string' || name.length > 100)
		return json({ error: 'Name must be a string of 100 characters or less' }, { status: 400 });
	if (description !== undefined && description !== '' && (typeof description !== 'string' || description.length > 500))
		return json({ error: 'Description must be a string of 500 characters or less' }, { status: 400 });
	if (!snapshot) return json({ error: 'Snapshot is required' }, { status: 400 });

	const validVisibilities = ['public', 'unlisted', 'private'];
	const validVisibility = validVisibilities.includes(visibility) ? visibility : null;

	// Post-parse size check as a fallback (Content-Length can be spoofed or absent).
	const snapshotSize = JSON.stringify(snapshot).length;
	if (snapshotSize > 1_048_576) {
		return json({ error: 'Snapshot payload too large (max 1MB)' }, { status: 413 });
	}

	const base_preset = snapshot.matched_preset || 'developer';

	// Validate snapshot.packages is the canonical structured format:
	// { formulae: string[], casks: string[], taps: string[], npm: string[], bun?: string[] }
	if (!snapshot.packages || typeof snapshot.packages !== 'object' || Array.isArray(snapshot.packages)) {
		return json(
			{ error: 'snapshot.packages must be an object with formulae, casks, taps, npm arrays' },
			{ status: 400 }
		);
	}

	// Build typed package objects from the full snapshot.
	// Read directly from snapshot.packages.* so every installed package
	// is preserved regardless of whether it appears in the catalog.
	const snapshotFormulae: string[] = snapshot.packages?.formulae || [];
	const snapshotCasks: string[] = snapshot.packages?.casks || [];
	const snapshotNpm: string[] = snapshot.packages?.npm || [];
	const snapshotBun: string[] = snapshot.packages?.bun || [];
	const snapshotTaps: string[] = snapshot.packages?.taps || [];

	// Bun globals come from the npm registry and install fine via `npm install -g`,
	// so we bucket them with npm in the typed `packages` array (the canonical
	// downstream schema only special-cases `npm` and `cask`). Bun provenance is
	// still preserved in the raw `snapshot.packages.bun` blob for future use.
	const npmSet = new Set(snapshotNpm);
	const bunAsNpm = snapshotBun.filter((name) => !npmSet.has(name));

	const rawPackages = [
		...snapshotFormulae.map((name) => ({ name, type: 'formula' })),
		...snapshotCasks.map((name) => ({ name, type: 'cask' })),
		...snapshotNpm.map((name) => ({ name, type: 'npm' })),
		...bunAsNpm.map((name) => ({ name, type: 'npm' })),
		...snapshotTaps.map((name) => ({ name, type: 'tap' }))
	];

	const pv = validatePackages(rawPackages);
	if (!pv.valid) return json({ error: pv.error }, { status: 400 });
	const packages = normalizePackages(rawPackages, snapshot.packages);

	if (config_slug) {
		const existing = await getConfig(env.DB, user.id, config_slug);

		if (!existing) {
			return json({ error: 'Config not found' }, { status: 404 });
		}

		let existingPackages: PackageInput[];
		let existingSnapshotPackages: SnapshotPackages | undefined;
		try {
			const parsed = JSON.parse(existing.packages || '[]');
			existingPackages = Array.isArray(parsed) ? parsed : [];
		} catch {
			existingPackages = [];
		}
		if (existing.snapshot) {
			try {
				existingSnapshotPackages = JSON.parse(existing.snapshot)?.packages;
			} catch {
				existingSnapshotPackages = undefined;
			}
		}

		const mergedPackages = preserveEssentialFlags(packages, existingPackages, existingSnapshotPackages);
		const cleanMessage = typeof message === 'string' && message.trim() ? message.trim().slice(0, 200) : null;

		await updateConfigFromSnapshot(
			env.DB,
			user.id,
			config_slug,
			JSON.stringify(snapshot),
			JSON.stringify(mergedPackages),
			// Old clients send an empty value. New clients also send the last known
			// value for older servers, but want concurrent dashboard edits preserved.
			body.preserve_visibility === true ? null : validVisibility,
			cleanMessage
		);

		const updated = await getConfig(env.DB, user.id, config_slug);

		let parsedSnapshot: unknown;
		let parsedPackages: unknown[];
		try {
			parsedSnapshot = JSON.parse((updated as { snapshot: string }).snapshot);
		} catch {
			parsedSnapshot = null;
		}
		try {
			parsedPackages = JSON.parse((updated as { packages: string }).packages);
		} catch {
			parsedPackages = [];
		}

		return json({
			...updated,
			snapshot: parsedSnapshot,
			packages: parsedPackages
		});
	}

	const count = await countUserConfigs(env.DB, user.id);

	if (count >= 20) {
		return json({ error: 'Maximum 20 configs per user' }, { status: 400 });
	}

	const slug = slugify(name);
	if (!slug) return json({ error: 'Invalid name' }, { status: 400 });

	let finalSlug = slug;
	let suffix = 2;
	const MAX_SLUG_ATTEMPTS = 100;
	while (suffix <= MAX_SLUG_ATTEMPTS + 1) {
		const existing = await getConfigId(env.DB, user.id, finalSlug);

		if (!existing) break;

		finalSlug = `${slug}-${suffix}`;
		suffix++;
	}
	if (suffix > MAX_SLUG_ATTEMPTS + 1) {
		return json({ error: 'Unable to generate unique slug' }, { status: 409 });
	}

	const id = generateId();

	try {
		await createConfigFromSnapshot(env.DB, {
			id,
			userId: user.id,
			slug: finalSlug,
			name,
			description: description || '',
			base_preset,
			packages: JSON.stringify(packages),
			snapshot: JSON.stringify(snapshot),
			visibility: validVisibility ?? 'unlisted'
		});
	} catch (e) {
		console.error('POST /api/configs/from-snapshot error:', e);
		return json({ error: 'Failed to create config from snapshot' }, { status: 500 });
	}

	const created = await getConfigById(env.DB, id);

	let createdSnapshot: unknown;
	let createdPackages: unknown[];
	try {
		createdSnapshot = JSON.parse((created as { snapshot: string }).snapshot);
	} catch {
		createdSnapshot = null;
	}
	try {
		createdPackages = JSON.parse((created as { packages: string }).packages);
	} catch {
		createdPackages = [];
	}

	return json(
		{
			...created,
			snapshot: createdSnapshot,
			packages: createdPackages
		},
		{ status: 201 }
	);
};

// The CLI sends PUT for updates — route to the same handler.
export const PUT: RequestHandler = POST;
