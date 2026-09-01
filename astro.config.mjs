// @ts-check
import { defineConfig } from 'astro/config';

// Static output is Astro's default. The site URL is used for canonical metadata.
export default defineConfig({
	site: 'https://abdoahmed.com',
	trailingSlash: 'always',
});
