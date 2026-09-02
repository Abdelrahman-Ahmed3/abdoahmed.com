import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';

export const validSiteContent = {
	site: {
		name: 'Test Person',
		title: 'Test portfolio',
		description: 'A test portfolio.',
		url: 'https://example.com',
		heroContext: ['Test introduction.'],
		location: '',
		heroImage: null,
		socialLinks: [],
		email: null,
	},
	education: [],
	certifications: [],
	skills: [],
};

export function validProject(fileSlug = 'test-project', overrides = {}) {
	return {
		fileSlug,
		data: {
			title: 'Test project',
			summary: 'A useful test project.',
			date: '2026-09-01',
			technologies: ['Node.js'],
			images: [],
			featured: false,
			caseStudy: true,
			order: 1,
			draft: false,
			...overrides,
		},
		body: '## Details\n\nReadable Markdown.\n',
	};
}

export async function makeRepositoryFixture(testContext) {
	const root = await mkdtemp(path.join(tmpdir(), 'portfolio-editor-test-'));
	await mkdir(path.join(root, 'src', 'content', 'projects'), { recursive: true });
	await mkdir(path.join(root, 'src', 'data'), { recursive: true });
	await mkdir(path.join(root, 'public', 'images', 'projects'), { recursive: true });
	await mkdir(path.join(root, 'public', 'images', 'profile'), { recursive: true });
	await writeFile(path.join(root, 'src', 'data', 'site.json'), `${JSON.stringify(validSiteContent, null, 2)}\n`);
	testContext.after(() => rm(root, { recursive: true, force: true }));
	return root;
}

export async function makeUiFixture(root) {
	const ui = path.join(root, 'editor-ui');
	await mkdir(ui, { recursive: true });
	await writeFile(path.join(ui, 'index.html'), '<meta name="editor-token" content="__EDITOR_TOKEN__">');
	await writeFile(path.join(ui, 'app.js'), 'export {};');
	await writeFile(path.join(ui, 'styles.css'), 'body {}');
	return ui;
}

export async function fileText(root, ...segments) {
	return readFile(path.join(root, ...segments), 'utf8');
}

