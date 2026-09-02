import { z } from 'zod';
import { createContentSchemas } from './content-schema-definitions.mjs';

export const {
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
} = createContentSchemas(z);
