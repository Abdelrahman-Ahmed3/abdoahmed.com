import path from 'node:path';
import { access } from 'node:fs/promises';
import { EditorError } from './errors.mjs';
import { assertPathInside, repositoryPaths } from './paths.mjs';

const safeImageFilename = /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}\.(?:avif|gif|jpe?g|png|webp)$/i;

export function resolveManagedAsset(repositoryRoot, kind, filename) {
	if (!safeImageFilename.test(filename) || path.basename(filename) !== filename) {
		throw new EditorError(
			400,
			'INVALID_ASSET_NAME',
			'Use a simple image filename containing letters, numbers, hyphens, or underscores.',
		);
	}

	const paths = repositoryPaths(repositoryRoot);
	const destinations = {
		project: { directory: paths.projectImages, publicPrefix: '/images/projects/' },
		profile: { directory: paths.profileImages, publicPrefix: '/images/profile/' },
	};
	const destination = destinations[kind];
	if (!destination) {
		throw new EditorError(400, 'INVALID_ASSET_KIND', 'Only project and profile image destinations are allowed.');
	}

	return {
		filePath: assertPathInside(destination.directory, path.join(destination.directory, filename)),
		publicUrl: `${destination.publicPrefix}${filename}`,
	};
}

export async function assertAssetDoesNotExist(asset) {
	try {
		await access(asset.filePath);
	} catch (error) {
		if (error?.code === 'ENOENT') return;
		throw error;
	}
	throw new EditorError(409, 'ASSET_EXISTS', 'An asset with that filename already exists.');
}

