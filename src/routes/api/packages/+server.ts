import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { PACKAGE_METADATA } from '$lib/package-metadata';
import { getInstaller } from '$lib/package-installer';

export const GET: RequestHandler = async () => {
	const packages = Object.values(PACKAGE_METADATA).map((pkg) => ({
		name: pkg.name,
		desc: pkg.description,
		category: pkg.category,
		type: pkg.type,
		installer: getInstaller(pkg)
	}));

	return json(
		{ packages },
		{
			headers: {
				'Cache-Control': 'public, max-age=3600, s-maxage=86400'
			}
		}
	);
};
