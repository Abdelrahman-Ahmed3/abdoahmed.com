import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { homeImages } from '../../data/home-images';

export function getStaticPaths() {
	return [...new Map(homeImages.map(image => [image.path, image])).values()].map(
		({ path, src, width }) => ({ params: { path }, props: { src, width } }),
	);
}

export const GET: APIRoute = async ({ props: { src, width } }) => {
	const bytes = await sharp(`public${src}`)
		.resize({ width, withoutEnlargement: true })
		.webp({ lossless: true })
		.toBuffer();
	return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': 'image/webp' } });
};
