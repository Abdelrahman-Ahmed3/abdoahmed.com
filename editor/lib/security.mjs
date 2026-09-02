import { timingSafeEqual } from 'node:crypto';
import { EditorError } from './errors.mjs';

export function trustedOrigin(port) {
	return `http://127.0.0.1:${port}`;
}

export function validateHost(request, port) {
	const expected = `127.0.0.1:${port}`;
	if (request.headers.host !== expected) {
		throw new EditorError(403, 'UNTRUSTED_HOST', 'The Host header is not allowed.');
	}
}

export function validateRequestTarget(requestTarget) {
	if (typeof requestTarget !== 'string' || !requestTarget.startsWith('/') || requestTarget.startsWith('//')) {
		throw new EditorError(400, 'INVALID_REQUEST_TARGET', 'Only local origin-form request paths are accepted.');
	}
	const rawPath = requestTarget.split('?', 1)[0];
	if (
		rawPath.length > 2048 ||
		rawPath.includes('\\') ||
		/%[0-9a-f]{2}/i.test(rawPath) ||
		rawPath.split('/').some((segment) => segment === '.' || segment === '..')
	) {
		throw new EditorError(400, 'SUSPICIOUS_REQUEST_PATH', 'Encoded, absolute, or traversal-style request paths are not allowed.');
	}
}

function tokensMatch(received, expected) {
	if (typeof received !== 'string') return false;
	const left = Buffer.from(received);
	const right = Buffer.from(expected);
	return left.length === right.length && timingSafeEqual(left, right);
}

export function validateMutationRequest(request, port, token) {
	if (request.headers.origin !== trustedOrigin(port)) {
		throw new EditorError(403, 'UNTRUSTED_ORIGIN', 'Mutating requests must come from the local editor origin.');
	}
	if (!/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] ?? '')) {
		throw new EditorError(415, 'JSON_REQUIRED', 'Mutating requests require Content-Type: application/json.');
	}
	if (!tokensMatch(request.headers['x-editor-token'], token)) {
		throw new EditorError(403, 'INVALID_WRITE_TOKEN', 'The editor write token is missing or invalid. Reload the editor.');
	}
}
