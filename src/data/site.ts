export interface SocialLink {
	label: string;
	href: string | null;
	external: boolean;
	icon?: string;
}

export interface HeroImage {
	src: string;
	alt: string;
	width?: number;
	height?: number;
}

export interface EducationEntry {
	institution: string;
	degree?: string;
	programme?: string;
	startDate?: string;
	endDate?: string;
	current?: boolean;
	location?: string;
	description?: string;
	institutionUrl?: string;
	logo?: HeroImage;
}

export interface CertificationEntry {
	name: string;
	issuer: string;
	issueDate?: string;
	expirationDate?: string;
	credentialUrl?: string;
	credentialId?: string;
	status: 'earned' | 'in-progress';
	description?: string;
}

export interface SkillEntry {
	name: string;
	category?: string;
	placeholder?: boolean;
}

export const site = {
	name: 'Abdelrahman Ahmed',
	title: 'Abdelrahman Ahmed — Software Portfolio',
	description: 'The personal software portfolio of Abdelrahman Ahmed, a Computer & Data Science student at Alexandria University.',
	url: 'https://abdoahmed.com',
	heroContext: [
		'Computer & Data Science student at Alexandria University, interested in software, intelligent systems, and building useful technical projects.',
	],
	location: 'Alexandria, Egypt',
	heroImage: null as HeroImage | null,
	socialLinks: [
		{
			label: 'GitHub',
			href: 'https://github.com/Abdelrahman-Ahmed3',
			external: true,
			icon: 'github',
		},
		{
			label: 'LinkedIn',
			href: 'https://www.linkedin.com/in/abdelrahman-ahmed-57b120300/',
			external: true,
			icon: 'linkedin',
		},
	] satisfies SocialLink[],
	email: null as string | null,
};

export const education: EducationEntry[] = [
	{
		institution: 'Alexandria University',
		programme: 'Computer & Data Science',
		startDate: '2025',
		current: true,
		location: 'Alexandria, Egypt',
		institutionUrl: 'https://fcds.alexu.edu.eg/index.php/en/',
		logo: {
			src: '/images/education/alexandria-university.png',
			alt: 'Alexandria University Faculty of Computers and Data Science logo',
			width: 978,
			height: 482,
		},
	},
];

export const certifications: CertificationEntry[] = [];

export const skills: SkillEntry[] = [
	{ name: 'Python' },
	{ name: 'Java' },
	{ name: 'discord.py' },
	{ name: 'Git' },
];
