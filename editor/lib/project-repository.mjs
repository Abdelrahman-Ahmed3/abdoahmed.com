import { lstat, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import YAML from 'yaml';
import { projectWriteSchema, slugSchema } from '../../src/data/content-schema.mjs';
import { atomicDeleteFile, atomicWriteFile } from './files.mjs';
import { EditorError, validationError } from './errors.mjs';
import { assertManagedDirectory, assertManagedFile, assertPathInside, repositoryPaths } from './paths.mjs';

const maximumProjectBytes = 2 * 1024 * 1024;
const frontmatterPattern = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)([\s\S]*)$/;

function projectFilePath(projectsDirectory, id) {
	const parsed = slugSchema.safeParse(id);
	if (!parsed.success) throw validationError(parsed, 'The project identifier is invalid.');
	return assertPathInside(projectsDirectory, path.join(projectsDirectory, `${parsed.data}.md`));
}

function orderedFrontmatter(data) {
	return {
		title: data.title,
		...(data.pageTitle ? { pageTitle: data.pageTitle } : {}),
		...(data.seoDescription ? { seoDescription: data.seoDescription } : {}),
		...(data.slug ? { slug: data.slug } : {}),
		summary: data.summary,
		...(data.impact ? { impact: data.impact } : {}),
		date: data.date,
		...(data.status ? { status: data.status } : {}),
		technologies: data.technologies,
		...(data.repositoryUrl ? { repositoryUrl: data.repositoryUrl } : {}),
		...(data.liveUrl ? { liveUrl: data.liveUrl } : {}),
		...(data.images.length ? { images: data.images } : {}),
		featured: data.featured,
		...(data.category ? { category: data.category } : {}),
		caseStudy: data.caseStudy,
		order: data.order,
		...(data.icon ? { icon: data.icon } : {}),
		draft: data.draft,
	};
}

export function parseProjectMarkdown(source, id = 'project') {
	if (Buffer.byteLength(source, 'utf8') > maximumProjectBytes) {
		throw new EditorError(413, 'PROJECT_TOO_LARGE', `Project ${id} is larger than 2 MB.`);
	}
	const match = source.match(frontmatterPattern);
	if (!match) {
		throw new EditorError(422, 'MALFORMED_FRONTMATTER', `Project ${id} must start with valid YAML frontmatter.`);
	}

	const document = YAML.parseDocument(match[1], { prettyErrors: true, uniqueKeys: true });
	if (document.errors.length) {
		throw new EditorError(422, 'MALFORMED_FRONTMATTER', `Project ${id} has malformed YAML frontmatter.`, {
			issues: document.errors.map((error) => ({ path: 'frontmatter', message: error.message })),
		});
	}
	const parsed = projectWriteSchema.shape.data.safeParse(document.toJS({ maxAliasCount: 0 }));
	if (!parsed.success) throw validationError(parsed, `Project ${id} has invalid frontmatter.`);
	return { data: parsed.data, body: match[2].replace(/^\r?\n/, '').replace(/\s+$/, '') };
}

export function serializeProjectMarkdown(project) {
	const parsed = projectWriteSchema.safeParse(project);
	if (!parsed.success) throw validationError(parsed);
	const frontmatter = YAML.stringify(orderedFrontmatter(parsed.data.data), { lineWidth: 0 }).trimEnd();
	const body = parsed.data.body.trimEnd();
	return `---\n${frontmatter}\n---\n${body ? `\n${body}\n` : ''}`;
}

async function exists(filePath) {
	try {
		const stats = await lstat(filePath);
		if (stats.isSymbolicLink()) {
			throw new EditorError(400, 'SYMLINK_NOT_ALLOWED', 'Managed content files cannot be symbolic links or junctions.');
		}
		return true;
	} catch (error) {
		if (error?.code === 'ENOENT') return false;
		throw error;
	}
}

export class ProjectRepository {
	constructor(repositoryRoot) {
		const paths = repositoryPaths(repositoryRoot);
		this.repositoryRoot = paths.root;
		this.projectsDirectory = paths.projects;
	}

	async list() {
		await assertManagedDirectory(this.repositoryRoot, this.projectsDirectory);
		const entries = await readdir(this.projectsDirectory, { withFileTypes: true });
		const projects = [];
		for (const entry of entries) {
			if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
			const id = entry.name.slice(0, -3);
			const project = await this.read(id);
			projects.push(project);
		}
		return projects.sort((left, right) => left.data.order - right.data.order || right.data.date.localeCompare(left.data.date));
	}

	async read(id) {
		const filePath = projectFilePath(this.projectsDirectory, id);
		let source;
		try {
			const stats = await assertManagedFile(this.repositoryRoot, this.projectsDirectory, filePath);
			if (stats.size > maximumProjectBytes) {
				throw new EditorError(413, 'PROJECT_TOO_LARGE', `Project ${id} is larger than 2 MB.`);
			}
			source = await readFile(filePath, 'utf8');
		} catch (error) {
			if (error?.code === 'ENOENT') throw new EditorError(404, 'PROJECT_NOT_FOUND', `Project ${id} was not found.`);
			throw error;
		}
		const parsed = parseProjectMarkdown(source, id);
		return { id, fileSlug: id, effectiveSlug: parsed.data.slug ?? id, ...parsed };
	}

	async create(input) {
		const parsed = projectWriteSchema.safeParse(input);
		if (!parsed.success) throw validationError(parsed);
		const destination = projectFilePath(this.projectsDirectory, parsed.data.fileSlug);
		await assertManagedDirectory(this.repositoryRoot, this.projectsDirectory);
		if (await exists(destination)) {
			throw new EditorError(409, 'PROJECT_EXISTS', 'A project file with that identifier already exists.');
		}
		await this.#assertUniqueEffectiveSlug(parsed.data, null);
		const source = serializeProjectMarkdown(parsed.data);
		await atomicWriteFile(destination, source, {
			validateTemporary: async (temporary) => parseProjectMarkdown(await readFile(temporary, 'utf8'), parsed.data.fileSlug),
		});
		return this.read(parsed.data.fileSlug);
	}

	async update(id, input) {
		const destination = projectFilePath(this.projectsDirectory, id);
		try {
			await assertManagedFile(this.repositoryRoot, this.projectsDirectory, destination);
		} catch (error) {
			if (error?.code === 'ENOENT') throw new EditorError(404, 'PROJECT_NOT_FOUND', `Project ${id} was not found.`);
			throw error;
		}
		const parsed = projectWriteSchema.safeParse(input);
		if (!parsed.success) throw validationError(parsed);
		if (parsed.data.fileSlug !== id) {
			throw new EditorError(400, 'PROJECT_RENAME_NOT_ALLOWED', 'The file identifier cannot be changed during an update.');
		}
		await this.#assertUniqueEffectiveSlug(parsed.data, id);
		const source = serializeProjectMarkdown(parsed.data);
		await atomicWriteFile(destination, source, {
			validateTemporary: async (temporary) => parseProjectMarkdown(await readFile(temporary, 'utf8'), id),
		});
		return this.read(id);
	}

	async delete(id) {
		const destination = projectFilePath(this.projectsDirectory, id);
		try {
			await assertManagedFile(this.repositoryRoot, this.projectsDirectory, destination);
		} catch (error) {
			if (error?.code === 'ENOENT') throw new EditorError(404, 'PROJECT_NOT_FOUND', `Project ${id} was not found.`);
			throw error;
		}
		await atomicDeleteFile(destination);
	}

	async #assertUniqueEffectiveSlug(candidate, excludedId) {
		const desired = candidate.data.slug ?? candidate.fileSlug;
		for (const project of await this.list()) {
			if (project.id !== excludedId && project.effectiveSlug === desired) {
				throw new EditorError(409, 'DUPLICATE_SLUG', `The route slug “${desired}” is already used by ${project.id}.`);
			}
		}
	}
}
