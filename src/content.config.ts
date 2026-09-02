import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { createContentSchemas } from './data/content-schema-definitions.mjs';

const { projectCollectionSchema } = createContentSchemas(z);

const projects = defineCollection({
	loader: glob({ base: './src/content/projects', pattern: '**/*.{md,mdx}' }),
	schema: projectCollectionSchema,
});

export const collections = { projects };
