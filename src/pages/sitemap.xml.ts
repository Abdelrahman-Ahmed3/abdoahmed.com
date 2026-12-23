import { getCollection } from 'astro:content';
import { site } from '../data/site';

export async function GET() {
	const projects = await getCollection('projects', ({ data }) => !data.draft && data.caseStudy);
	const paths = ['/', '/projects/', ...projects.map((project) => `/projects/${project.data.slug ?? project.id}/`)];
	const urls = paths
		.map((path) => `  <url><loc>${new URL(path, site.url).href}</loc></url>`)
		.join('\n');
	const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;

	return new Response(body, {
		headers: { 'Content-Type': 'application/xml; charset=utf-8' },
	});
}
