import { randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { EditorError } from './errors.mjs';
import { defaultRepositoryRoot } from './paths.mjs';
import { ProjectRepository } from './project-repository.mjs';
import { SiteRepository } from './site-repository.mjs';
import { trustedOrigin, validateHost, validateMutationRequest, validateRequestTarget } from './security.mjs';

const defaultUiRoot = fileURLToPath(new URL('../ui/', import.meta.url));
const maximumBodyBytes = 1024 * 1024;
const mutationMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const staticFiles = new Map([
	['/', { file: 'index.html', type: 'text/html; charset=utf-8' }],
	['/index.html', { file: 'index.html', type: 'text/html; charset=utf-8' }],
	['/app.js', { file: 'app.js', type: 'text/javascript; charset=utf-8' }],
	['/styles.css', { file: 'styles.css', type: 'text/css; charset=utf-8' }],
]);

function securityHeaders(type) {
	return {
		'Cache-Control': 'no-store',
		'Content-Type': type,
		'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
		'Cross-Origin-Resource-Policy': 'same-origin',
		'Referrer-Policy': 'no-referrer',
		'X-Content-Type-Options': 'nosniff',
	};
}

function sendJson(response, status, value) {
	response.writeHead(status, securityHeaders('application/json; charset=utf-8'));
	response.end(JSON.stringify(value));
}

function sendError(response, error, onError) {
	if (error instanceof EditorError) {
		sendJson(response, error.status, {
			error: { code: error.code, message: error.message, ...(error.details ?? {}) },
		});
		return;
	}
	onError(error);
	sendJson(response, 500, { error: { code: 'INTERNAL_ERROR', message: 'The local editor encountered an unexpected error.' } });
}

async function readJson(request) {
	const contentLength = request.headers['content-length'];
	if (contentLength !== undefined && !/^\d+$/.test(contentLength)) {
		throw new EditorError(400, 'INVALID_CONTENT_LENGTH', 'Content-Length must be a non-negative decimal integer.');
	}
	if (contentLength !== undefined && request.headers['transfer-encoding'] !== undefined) {
		throw new EditorError(400, 'AMBIGUOUS_BODY_LENGTH', 'Requests cannot combine Content-Length with Transfer-Encoding.');
	}
	const declaredLength = Number(contentLength ?? 0);
	if (declaredLength > maximumBodyBytes) throw new EditorError(413, 'BODY_TOO_LARGE', 'Request bodies are limited to 1 MB.');
	const chunks = [];
	let length = 0;
	for await (const chunk of request) {
		length += chunk.length;
		if (length > maximumBodyBytes) throw new EditorError(413, 'BODY_TOO_LARGE', 'Request bodies are limited to 1 MB.');
		chunks.push(chunk);
	}
	try {
		return JSON.parse(Buffer.concat(chunks).toString('utf8'));
	} catch {
		throw new EditorError(400, 'INVALID_JSON', 'The request body must contain valid JSON.');
	}
}

function currentPort(server) {
	const address = server.address();
	if (!address || typeof address === 'string') throw new Error('The editor server is not listening on a TCP port.');
	return address.port;
}

export function createEditorServer(options = {}) {
	const repositoryRoot = options.repositoryRoot ?? defaultRepositoryRoot;
	const uiRoot = options.uiRoot ?? defaultUiRoot;
	const token = options.token ?? randomBytes(32).toString('base64url');
	const onError = options.onError ?? ((error) => console.error(error));
	const projects = new ProjectRepository(repositoryRoot);
	const site = new SiteRepository(repositoryRoot);

	const server = createServer(async (request, response) => {
		try {
			const port = currentPort(server);
			validateHost(request, port);
			const requestTarget = request.url ?? '/';
			validateRequestTarget(requestTarget);
			const url = new URL(requestTarget, trustedOrigin(port));
			if (mutationMethods.has(request.method ?? '')) validateMutationRequest(request, port, token);

			if (request.method === 'GET' && staticFiles.has(url.pathname)) {
				const asset = staticFiles.get(url.pathname);
				let body = await readFile(new URL(asset.file, `file:///${uiRoot.replaceAll('\\', '/')}/`), 'utf8');
				if (asset.file === 'index.html') body = body.replaceAll('__EDITOR_TOKEN__', token);
				response.writeHead(200, securityHeaders(asset.type));
				response.end(body);
				return;
			}

			if (!url.pathname.startsWith('/api/')) {
				throw new EditorError(404, 'NOT_FOUND', 'The requested editor resource was not found.');
			}

			if (request.method === 'GET' && url.pathname === '/api/projects') {
				sendJson(response, 200, { projects: await projects.list() });
				return;
			}
			if (request.method === 'POST' && url.pathname === '/api/projects') {
				sendJson(response, 201, { project: await projects.create(await readJson(request)) });
				return;
			}
			if (request.method === 'GET' && url.pathname === '/api/site') {
				sendJson(response, 200, { content: await site.read() });
				return;
			}
			if (request.method === 'PUT' && url.pathname === '/api/site') {
				sendJson(response, 200, { content: await site.update(await readJson(request)) });
				return;
			}

			const projectMatch = url.pathname.match(/^\/api\/projects\/([^/]+)$/);
			if (projectMatch) {
				let id;
				try {
					id = decodeURIComponent(projectMatch[1]);
				} catch {
					throw new EditorError(400, 'INVALID_PROJECT_ID', 'The encoded project identifier is invalid.');
				}
				if (request.method === 'GET') {
					sendJson(response, 200, { project: await projects.read(id) });
					return;
				}
				if (request.method === 'PUT') {
					sendJson(response, 200, { project: await projects.update(id, await readJson(request)) });
					return;
				}
				if (request.method === 'DELETE') {
					const body = await readJson(request);
					if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length) {
						throw new EditorError(400, 'INVALID_DELETE_BODY', 'Delete requests require an empty JSON object.');
					}
					await projects.delete(id);
					sendJson(response, 200, { deleted: true, id });
					return;
				}
			}

			throw new EditorError(405, 'METHOD_NOT_ALLOWED', 'That method is not supported by the local editor API.');
		} catch (error) {
			sendError(response, error, onError);
		}
	});
	server.requestTimeout = 10_000;
	server.headersTimeout = 5_000;
	server.keepAliveTimeout = 5_000;
	server.maxHeadersCount = 50;
	server.maxRequestsPerSocket = 100;

	return { server, token };
}
