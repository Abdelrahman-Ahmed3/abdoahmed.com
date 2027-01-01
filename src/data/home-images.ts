import { certifications, education, site } from './site';

type Image = { src: string; width?: number };

// Keep the full-size source available for zoom and high-density displays.
function variants(image: Image, widths: number[]) {
	const { src, width } = image;
	if (!width || !/\.(png|jpe?g|webp)$/i.test(src)) return [];
	return widths.filter(w => w < width).map(w => ({
		src, width: w, path: `${w}${src}.webp`,
	}));
}

export const homeImages = [
	...(site.heroImage ? variants(site.heroImage, [80, 160, 240, 288]) : []),
	...education.flatMap(({ logo }) => logo ? variants(logo, [272, 352, 544, 704]) : []),
	...certifications.flatMap(({ logo }) => logo ? variants(logo, [128, 192, 256, 352]) : []),
];

export function imageSources(image: Image) {
	const sources = homeImages.filter(({ src }) => src === image.src);
	if (!sources.length) return undefined;
	return [
		...sources.map(({ path, width }) => `/resized/${path} ${width}w`),
		`${image.src} ${image.width}w`,
	].join(', ');
}
