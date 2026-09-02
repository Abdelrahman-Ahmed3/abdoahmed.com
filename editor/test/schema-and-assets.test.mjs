import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { assetUrlSchema, imageSchema, siteContentSchema, slugSchema } from '../../src/data/content-schema.mjs';
import { resolveManagedAsset } from '../lib/assets.mjs';
import { makeRepositoryFixture, validSiteContent } from './helpers.mjs';

test('slug validation rejects traversal and unsafe route forms', () => {
	for (const slug of [
		'../outside',
		'%2e%2e',
		'two/slugs',
		'C:\\Windows\\system32',
		'C:/Windows/system32',
		'\\\\server\\share',
		'Uppercase',
		'-leading',
		'double--hyphen',
		'has space',
	]) {
		assert.equal(slugSchema.safeParse(slug).success, false, slug);
	}
	assert.equal(slugSchema.safeParse('safe-project-2').success, true);
});

test('site validation rejects malformed content with useful paths', () => {
	const invalid = structuredClone(validSiteContent);
	invalid.site.heroContext = [];
	invalid.site.email = 'not-an-email';
	const result = siteContentSchema.safeParse(invalid);
	assert.equal(result.success, false);
	assert.ok(result.error.issues.some((issue) => issue.path.join('.') === 'site.heroContext'));
	assert.ok(result.error.issues.some((issue) => issue.path.join('.') === 'site.email'));
});

test('stored asset URLs stay below /images and reject traversal', () => {
	assert.equal(assetUrlSchema.safeParse('/images/projects/screen-1.webp').success, true);
	for (const value of ['/uploads/file.png', '/images/../secret.png', '../images/file.png', '/images/project/a b.png']) {
		assert.equal(assetUrlSchema.safeParse(value).success, false, value);
	}
});

test('images can opt into a bounded corner radius', () => {
	assert.equal(imageSchema.safeParse({
		src: '/images/profile/photo.webp',
		alt: 'Profile photo',
		rounded: true,
		cornerRadius: 24,
	}).success, true);
	assert.equal(imageSchema.safeParse({
		src: '/images/profile/photo.webp',
		alt: 'Profile photo',
		rounded: true,
		cornerRadius: 97,
	}).success, false);
});

test('managed asset destinations use fixed project/profile allowlists', async (t) => {
	const root = await makeRepositoryFixture(t);
	const project = resolveManagedAsset(root, 'project', 'screen-1.webp');
	assert.equal(project.publicUrl, '/images/projects/screen-1.webp');
	assert.equal(project.filePath, path.join(root, 'public', 'images', 'projects', 'screen-1.webp'));
	assert.throws(() => resolveManagedAsset(root, 'project', '../outside.png'), /simple image filename/);
	assert.throws(() => resolveManagedAsset(root, 'other', 'safe.png'), /project and profile/);
});
