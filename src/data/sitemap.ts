function escapeXml(value: string) {
	return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

export function createSitemap(siteUrl: string, projectIds: readonly string[]) {
	const paths = ['/', '/projects/', ...projectIds.map((id) => `/projects/${id}/`).sort()];
	const urls = [...new Set(paths.map((path) => new URL(path, siteUrl).href))];
	const entries = urls.map((url) => `  <url><loc>${escapeXml(url)}</loc></url>`).join('\n');
	return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>`;
}
