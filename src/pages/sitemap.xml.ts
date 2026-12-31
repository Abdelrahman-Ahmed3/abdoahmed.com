import { getCollection } from 'astro:content';
import { site } from '../data/site';
import { createSitemap } from '../data/sitemap';

export async function GET() {
	const projects = await getCollection('projects', ({ data }) => !data.draft && data.caseStudy);
	const body = createSitemap(site.url, projects.map((project) => project.id));

	return new Response(body, {
		headers: { 'Content-Type': 'application/xml; charset=utf-8' },
	});
}
