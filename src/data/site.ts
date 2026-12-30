import { z } from 'zod';
import contentJson from './site.json';
import {
	certificationEntrySchema,
	educationEntrySchema,
	siteContentSchema,
	skillEntrySchema,
	socialLinkSchema,
} from './content-schema.mjs';

export type SocialLink = z.infer<typeof socialLinkSchema>;
export type EducationEntry = z.infer<typeof educationEntrySchema>;
export type CertificationEntry = z.infer<typeof certificationEntrySchema>;
export type SkillEntry = z.infer<typeof skillEntrySchema>;

const content = siteContentSchema.parse(contentJson);

export const site = content.site;
export const education = content.education;
export const certifications = content.certifications;
export const skills = content.skills;

export const author = {
	'@type': 'Person',
	'@id': new URL('/#person', site.url).href,
	name: site.name,
	url: new URL('/', site.url).href,
};
