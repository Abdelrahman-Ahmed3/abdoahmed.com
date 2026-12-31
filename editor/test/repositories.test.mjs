import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { atomicWriteFile } from '../lib/files.mjs';
import { ProjectRepository } from '../lib/project-repository.mjs';
import { SiteRepository } from '../lib/site-repository.mjs';
import { fileText, makeRepositoryFixture, validProject, validSiteContent } from './helpers.mjs';

test('project CRUD writes readable Markdown and never accepts browser paths', async (t) => {
	const root = await makeRepositoryFixture(t);
	const repository = new ProjectRepository(root);
	const created = await repository.create(validProject());
	assert.equal(created.id, 'test-project');
	assert.equal(created.body, '## Details\n\nReadable Markdown.');

	const source = await fileText(root, 'src', 'content', 'projects', 'test-project.md');
	assert.match(source, /^---\ntitle: Test project\nsummary: A useful test project\./);
	assert.match(source, /\n---\n\n## Details\n/);
	await assert.rejects(() => repository.read('../site'), (error) => error.code === 'VALIDATION_ERROR');
	await assert.rejects(() => repository.read('two/slugs'), (error) => error.code === 'VALIDATION_ERROR');

	const updatedInput = validProject('test-project', {
		title: 'Updated project', pageTitle: 'A project for learners', seoDescription: 'A distinct search result description.', icon: 'languages', featured: true,
	});
	const updated = await repository.update('test-project', updatedInput);
	assert.equal(updated.data.title, 'Updated project');
	assert.equal(updated.data.featured, true);
	const saved = await repository.read('test-project');
	assert.equal(saved.data.pageTitle, updatedInput.data.pageTitle);
	assert.equal(saved.data.seoDescription, updatedInput.data.seoDescription);
	assert.equal(saved.data.icon, updatedInput.data.icon);

	await repository.delete('test-project');
	await assert.rejects(() => repository.read('test-project'), (error) => error.code === 'PROJECT_NOT_FOUND');
	assert.deepEqual(await readdir(path.join(root, 'src', 'content', 'projects')), []);
});

test('duplicate effective slugs and duplicate files are rejected without overwrite', async (t) => {
	const root = await makeRepositoryFixture(t);
	const repository = new ProjectRepository(root);
	await repository.create(validProject('first-project', { slug: 'shared-route' }));
	await assert.rejects(
		() => repository.create(validProject('second-project', { slug: 'shared-route' })),
		(error) => error.code === 'DUPLICATE_SLUG' && error.status === 409,
	);
	await assert.rejects(() => repository.create(validProject('first-project')), (error) => error.code === 'PROJECT_EXISTS');
	assert.equal((await repository.read('first-project')).data.slug, 'shared-route');
});

test('malformed frontmatter is rejected and invalid updates preserve the old file', async (t) => {
	const root = await makeRepositoryFixture(t);
	const repository = new ProjectRepository(root);
	await repository.create(validProject());
	const before = await fileText(root, 'src', 'content', 'projects', 'test-project.md');
	const invalid = validProject('test-project', { date: 'not-a-date' });
	await assert.rejects(() => repository.update('test-project', invalid), (error) => error.code === 'VALIDATION_ERROR');
	assert.equal(await fileText(root, 'src', 'content', 'projects', 'test-project.md'), before);

	await writeFile(path.join(root, 'src', 'content', 'projects', 'broken.md'), '---\ntitle: [unterminated\n---\nBody');
	await assert.rejects(() => repository.read('broken'), (error) => error.code === 'MALFORMED_FRONTMATTER');
});

test('atomic validation failure leaves the destination unchanged and removes its temporary file', async (t) => {
	const root = await makeRepositoryFixture(t);
	const destination = path.join(root, 'src', 'data', 'atomic.txt');
	await writeFile(destination, 'original');
	await assert.rejects(
		() => atomicWriteFile(destination, 'replacement', { validateTemporary: async () => { throw new Error('validation failed'); } }),
		/validation failed/,
	);
	assert.equal(await fileText(root, 'src', 'data', 'atomic.txt'), 'original');
	assert.deepEqual((await readdir(path.dirname(destination))).filter((name) => name.includes('.tmp')), []);
});

test('site updates validate before atomic replacement', async (t) => {
	const root = await makeRepositoryFixture(t);
	const repository = new SiteRepository(root);
	const before = await fileText(root, 'src', 'data', 'site.json');
	const invalid = structuredClone(validSiteContent);
	invalid.site.url = 'not-a-url';
	await assert.rejects(() => repository.update(invalid), (error) => error.code === 'VALIDATION_ERROR');
	assert.equal(await fileText(root, 'src', 'data', 'site.json'), before);

	const updated = structuredClone(validSiteContent);
	updated.site.location = 'Alexandria';
	assert.equal((await repository.update(updated)).site.location, 'Alexandria');
});

test('site updates preserve education and certification order', async (t) => {
	const root = await makeRepositoryFixture(t);
	const repository = new SiteRepository(root);
	const updated = structuredClone(validSiteContent);
	updated.education = [
		{ institution: 'Second university', programme: 'Second programme' },
		{ institution: 'First university', degree: 'First degree' },
	];
	updated.certifications = [
		{ name: 'Second certificate', issuer: 'Second issuer', status: 'earned' },
		{ name: 'First certificate', issuer: 'First issuer', status: 'in-progress' },
	];

	const saved = await repository.update(updated);
	assert.deepEqual(saved.education.map((entry) => entry.institution), ['Second university', 'First university']);
	assert.deepEqual(saved.certifications.map((entry) => entry.name), ['Second certificate', 'First certificate']);
});

test('managed content directories cannot escape through symlinks or junctions', async (t) => {
	const root = await makeRepositoryFixture(t);
	const outside = await mkdtemp(path.join(tmpdir(), 'portfolio-editor-outside-'));
	t.after(() => rm(outside, { recursive: true, force: true }));
	const projectsDirectory = path.join(root, 'src', 'content', 'projects');
	await rm(projectsDirectory, { recursive: true, force: true });
	try {
		await symlink(outside, projectsDirectory, process.platform === 'win32' ? 'junction' : 'dir');
	} catch (error) {
		if (error?.code === 'EPERM') {
			t.skip('This Windows environment does not permit creating a test junction.');
			return;
		}
		throw error;
	}
	const repository = new ProjectRepository(root);
	await assert.rejects(() => repository.list(), (error) => error.code === 'SYMLINK_NOT_ALLOWED');
});
