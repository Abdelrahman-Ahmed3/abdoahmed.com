import path from 'node:path';
import { lstat, realpath } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { EditorError } from './errors.mjs';

export const defaultRepositoryRoot = fileURLToPath(new URL('../../', import.meta.url));

export function repositoryPaths(repositoryRoot = defaultRepositoryRoot) {
	const root = path.resolve(repositoryRoot);
	return Object.freeze({
		root,
		projects: path.join(root, 'src', 'content', 'projects'),
		site: path.join(root, 'src', 'data', 'site.json'),
		projectImages: path.join(root, 'public', 'images', 'projects'),
		profileImages: path.join(root, 'public', 'images', 'profile'),
	});
}

export function assertPathInside(parent, candidate) {
	const relative = path.relative(path.resolve(parent), path.resolve(candidate));
	if (relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative))) {
		return path.resolve(candidate);
	}
	throw new EditorError(400, 'PATH_NOT_ALLOWED', 'The requested path is outside an allowed content directory.');
}

async function rejectSymlinkComponents(repositoryRoot, candidate) {
	const root = path.resolve(repositoryRoot);
	const target = assertPathInside(root, candidate);
	const relative = path.relative(root, target);
	let current = root;
	for (const segment of relative.split(path.sep).filter(Boolean)) {
		current = path.join(current, segment);
		const stats = await lstat(current);
		if (stats.isSymbolicLink()) {
			throw new EditorError(400, 'SYMLINK_NOT_ALLOWED', 'Managed content paths cannot contain symbolic links or junctions.');
		}
	}
}

export async function assertManagedDirectory(repositoryRoot, directory) {
	await rejectSymlinkComponents(repositoryRoot, directory);
	const stats = await lstat(directory);
	if (!stats.isDirectory()) {
		throw new EditorError(500, 'INVALID_CONTENT_DIRECTORY', 'A managed content directory is missing or invalid.');
	}
	const realRoot = await realpath(repositoryRoot);
	const realDirectory = await realpath(directory);
	assertPathInside(realRoot, realDirectory);
	return realDirectory;
}

export async function assertManagedFile(repositoryRoot, allowedDirectory, candidate) {
	const filePath = assertPathInside(allowedDirectory, candidate);
	const realDirectory = await assertManagedDirectory(repositoryRoot, allowedDirectory);
	const stats = await lstat(filePath);
	if (stats.isSymbolicLink()) {
		throw new EditorError(400, 'SYMLINK_NOT_ALLOWED', 'Managed content files cannot be symbolic links or junctions.');
	}
	if (!stats.isFile()) {
		throw new EditorError(422, 'INVALID_CONTENT_FILE', 'The managed content path is not a regular file.');
	}
	assertPathInside(realDirectory, await realpath(filePath));
	return stats;
}
