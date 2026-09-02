import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { siteContentSchema } from '../../src/data/content-schema.mjs';
import { atomicWriteFile } from './files.mjs';
import { EditorError, validationError } from './errors.mjs';
import { assertManagedFile, repositoryPaths } from './paths.mjs';

const maximumSiteBytes = 1024 * 1024;

function parseSiteContent(source) {
	let json;
	try {
		json = JSON.parse(source);
	} catch {
		throw new EditorError(422, 'MALFORMED_SITE_DATA', 'src/data/site.json contains malformed JSON.');
	}
	const parsed = siteContentSchema.safeParse(json);
	if (!parsed.success) throw validationError(parsed, 'Site content is invalid.');
	return parsed.data;
}

export class SiteRepository {
	constructor(repositoryRoot) {
		const paths = repositoryPaths(repositoryRoot);
		this.repositoryRoot = paths.root;
		this.siteFile = paths.site;
		this.siteDirectory = path.dirname(this.siteFile);
	}

	async read() {
		const stats = await assertManagedFile(this.repositoryRoot, this.siteDirectory, this.siteFile);
		if (stats.size > maximumSiteBytes) throw new EditorError(413, 'SITE_DATA_TOO_LARGE', 'Site content is larger than 1 MB.');
		return parseSiteContent(await readFile(this.siteFile, 'utf8'));
	}

	async update(input) {
		await assertManagedFile(this.repositoryRoot, this.siteDirectory, this.siteFile);
		const parsed = siteContentSchema.safeParse(input);
		if (!parsed.success) throw validationError(parsed, 'Site content is invalid.');
		const source = `${JSON.stringify(parsed.data, null, 2)}\n`;
		await atomicWriteFile(this.siteFile, source, {
			validateTemporary: async (temporary) => parseSiteContent(await readFile(temporary, 'utf8')),
		});
		return this.read();
	}
}
