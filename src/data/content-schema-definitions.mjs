/**
 * Build the same schemas with Astro's Zod export or the editor's direct Zod dependency.
 * @param {typeof import('zod').z} z
 */
export function createContentSchemas(z) {
	const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
	const datePattern = /^\d{4}-\d{2}-\d{2}$/;
	const assetPathPattern = /^\/images\/(?:[A-Za-z0-9][A-Za-z0-9._-]*\/)*[A-Za-z0-9][A-Za-z0-9._-]*$/;
	const optionalText = z.string().trim().min(1).optional();
	const optionalUrl = z.url().optional();
	const nullableUrl = z.url().nullable();

	const slugSchema = z.string().min(1).max(100)
		.regex(slugPattern, 'Use lowercase letters, numbers, and single hyphens only.');
	const assetUrlSchema = z.string()
		.regex(assetPathPattern, 'Use a safe relative URL below /images/.')
		.refine((value) => !value.split('/').some((segment) => segment === '.' || segment === '..'), {
			message: 'Asset paths cannot contain dot segments.',
		});
	const imageSchema = z.object({
		src: assetUrlSchema,
		alt: z.string().trim().min(1),
		width: z.number().int().positive().optional(),
		height: z.number().int().positive().optional(),
		caption: optionalText,
		rounded: z.boolean().optional(),
		cornerRadius: z.number().int().min(1).max(96).optional(),
	}).strict();
	const socialLinkSchema = z.object({
		label: z.string().trim().min(1),
		href: nullableUrl,
		external: z.boolean(),
		icon: optionalText,
	}).strict();
	const educationEntrySchema = z.object({
		institution: z.string().trim().min(1),
		degree: optionalText,
		programme: optionalText,
		cgpa: optionalText,
		startDate: optionalText,
		endDate: optionalText,
		current: z.boolean().optional(),
		location: optionalText,
		description: optionalText,
		institutionUrl: optionalUrl,
		logo: imageSchema.omit({ caption: true }).optional(),
	}).strict().refine((entry) => Boolean(entry.degree || entry.programme), {
		message: 'Add a degree or programme.',
		path: ['programme'],
	});
	const certificationEntrySchema = z.object({
		name: z.string().trim().min(1),
		issuer: z.string().trim().min(1),
		issueDate: optionalText,
		expirationDate: optionalText,
		credentialUrl: optionalUrl,
		credentialId: optionalText,
		status: z.enum(['earned', 'in-progress']),
		description: optionalText,
		icon: optionalText,
		logo: imageSchema.omit({ caption: true }).optional(),
	}).strict();
	const skillEntrySchema = z.object({
		name: z.string().trim().min(1),
		category: optionalText,
		placeholder: z.boolean().optional(),
		icon: optionalText,
	}).strict();
	const siteContentSchema = z.object({
		site: z.object({
			name: z.string().trim().min(1),
			title: z.string().trim().min(1),
			description: z.string().trim().min(1),
			url: z.url(),
			heroContext: z.array(z.string().trim().min(1)).min(1).max(3),
			location: z.string().trim(),
			heroImage: imageSchema.omit({ caption: true }).nullable(),
			socialLinks: z.array(socialLinkSchema),
			email: z.email().nullable(),
		}).strict(),
		education: z.array(educationEntrySchema),
		certifications: z.array(certificationEntrySchema),
		skills: z.array(skillEntrySchema),
	}).strict();
	const projectShape = {
		title: z.string().trim().min(1),
		pageTitle: optionalText,
		seoDescription: optionalText,
		slug: slugSchema.optional(),
		summary: z.string().trim().min(1),
		impact: optionalText,
		status: optionalText,
		technologies: z.array(z.string().trim().min(1)).default([]),
		repositoryUrl: optionalUrl,
		liveUrl: optionalUrl,
		images: z.array(imageSchema).default([]),
		featured: z.boolean().default(false),
		category: optionalText,
		caseStudy: z.boolean().default(false),
		order: z.number().int().min(0).default(999),
		draft: z.boolean().default(false),
		icon: optionalText,
	};
	const projectEditableDataSchema = z.object({
		...projectShape,
		date: z.string()
			.regex(datePattern, 'Use an ISO date in YYYY-MM-DD format.')
			.refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), 'Enter a real calendar date.'),
	}).strict();
	const projectCollectionSchema = z.object({ ...projectShape, date: z.coerce.date() });
	const projectWriteSchema = z.object({
		fileSlug: slugSchema,
		data: projectEditableDataSchema,
		body: z.string(),
	}).strict();

	return {
		slugPattern,
		slugSchema,
		assetUrlSchema,
		imageSchema,
		socialLinkSchema,
		educationEntrySchema,
		certificationEntrySchema,
		skillEntrySchema,
		siteContentSchema,
		projectEditableDataSchema,
		projectCollectionSchema,
		projectWriteSchema,
	};
}
