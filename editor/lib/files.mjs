import { open, rename, unlink } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

function siblingTemporaryPath(destination, suffix) {
	return path.join(
		path.dirname(destination),
		`.${path.basename(destination)}.${process.pid}.${randomUUID()}.${suffix}`,
	);
}

export async function atomicWriteFile(destination, content, options = {}) {
	const temporary = siblingTemporaryPath(destination, 'tmp');
	let handle;
	try {
		handle = await open(temporary, 'wx', 0o600);
		await handle.writeFile(content, 'utf8');
		await handle.sync();
		await handle.close();
		handle = undefined;

		if (options.validateTemporary) {
			await options.validateTemporary(temporary);
		}

		await rename(temporary, destination);
	} catch (error) {
		if (handle) await handle.close().catch(() => {});
		await unlink(temporary).catch(() => {});
		throw error;
	}
}

export async function atomicDeleteFile(destination) {
	const tombstone = siblingTemporaryPath(destination, 'delete');
	await rename(destination, tombstone);
	try {
		await unlink(tombstone);
	} catch (error) {
		await rename(tombstone, destination).catch(() => {});
		throw error;
	}
}

