import assert from 'node:assert/strict';
import test from 'node:test';
import { createSitemap } from '../src/data/sitemap.ts';

test('sitemap produces unique, sorted canonical URLs with trailing slashes', () => {
	const xml = createSitemap('https://abdoahmed.com', ['vidora', 'linguabot', 'vidora']);
	assert.deepEqual([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]), [
		'https://abdoahmed.com/',
		'https://abdoahmed.com/projects/',
		'https://abdoahmed.com/projects/linguabot/',
		'https://abdoahmed.com/projects/vidora/',
	]);
	assert.match(xml, /<urlset xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9">/);
});

test('sitemap escapes XML-sensitive URL characters', () => {
	const xml = createSitemap('https://abdoahmed.com', ['a&b']);
	assert.match(xml, /<loc>https:\/\/abdoahmed.com\/projects\/a&amp;b\/<\/loc>/);
});
