import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
	loader: glob({ base: './src/content/projects', pattern: '**/*.{md,mdx}' }),
	schema: z.object({
		title: z.string(),
		slug: z.string().optional(),
		summary: z.string(),
		date: z.coerce.date(),
		status: z.string().optional(),
		technologies: z.array(z.string()).default([]),
		repositoryUrl: z.url().optional(),
		liveUrl: z.url().optional(),
		images: z
			.array(
				z.object({
					src: z.string(),
					alt: z.string(),
					caption: z.string().optional(),
				}),
			)
			.default([]),
		featured: z.boolean().default(false),
		category: z.string().optional(),
		caseStudy: z.boolean().default(false),
		order: z.number().int().default(999),
		draft: z.boolean().default(false),
	}),
});

export const collections = { projects };
