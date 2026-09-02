import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { createEditorServer } from '../lib/http-app.mjs';
import { makeRepositoryFixture, makeUiFixture, validProject } from './helpers.mjs';

async function startTestServer(t) {
	const root = await makeRepositoryFixture(t);
	const uiRoot = await makeUiFixture(root);
	const token = 'test-write-token';
	const errors = [];
	const instance = createEditorServer({ repositoryRoot: root, uiRoot, token, onError: (error) => errors.push(error) });
	instance.server.listen(0, '127.0.0.1');
	await once(instance.server, 'listening');
	t.after(() => new Promise((resolve) => instance.server.close(resolve)));
	const port = instance.server.address().port;
	return { ...instance, root, port, origin: `http://127.0.0.1:${port}`, errors };
}

function requestWithHost(port, host) {
	return new Promise((resolve, reject) => {
		const request = http.request({ hostname: '127.0.0.1', port, path: '/api/projects', headers: { Host: host } }, (response) => {
			const chunks = [];
			response.on('data', (chunk) => chunks.push(chunk));
			response.on('end', () => resolve({ status: response.statusCode, body: Buffer.concat(chunks).toString('utf8') }));
		});
		request.on('error', reject);
		request.end();
	});
}

function rawRequest(port, options = {}) {
	return new Promise((resolve, reject) => {
		const request = http.request({
			hostname: '127.0.0.1',
			port,
			path: options.path ?? '/api/projects',
			method: options.method ?? 'GET',
			headers: options.headers,
		}, (response) => {
			const chunks = [];
			response.on('data', (chunk) => chunks.push(chunk));
			response.on('end', () => resolve({
				status: response.statusCode,
				headers: response.headers,
				body: Buffer.concat(chunks).toString('utf8'),
			}));
		});
		request.on('error', reject);
		if (options.body) request.write(options.body);
		request.end();
	});
}

test('Host validation rejects DNS-rebinding style requests', async (t) => {
	const { port, server } = await startTestServer(t);
	assert.equal(server.address().address, '127.0.0.1');
	const response = await requestWithHost(port, 'attacker.example');
	assert.equal(response.status, 403);
	assert.match(response.body, /UNTRUSTED_HOST/);
});

test('encoded traversal and proxy-style absolute request targets fail before routing', async (t) => {
	const { port } = await startTestServer(t);
	for (const path of ['/api/projects/%2e%2e/site', '/api/projects/%5c%5cserver%5cshare', 'http://attacker.example/api/projects']) {
		const response = await rawRequest(port, { path });
		assert.equal(response.status, 400, path);
		assert.match(response.body, /(?:SUSPICIOUS_REQUEST_PATH|INVALID_REQUEST_TARGET)/, path);
	}
});

test('editor HTML receives a per-run token without permissive CORS', async (t) => {
	const { origin, token } = await startTestServer(t);
	const response = await fetch(origin);
	assert.equal(response.status, 200);
	assert.match(await response.text(), new RegExp(token));
	assert.equal(response.headers.get('access-control-allow-origin'), null);
	assert.match(response.headers.get('content-security-policy'), /connect-src 'self'/);
});

test('write requests require trusted Origin, JSON, and the per-run token', async (t) => {
	const { origin, token } = await startTestServer(t);
	const body = JSON.stringify(validProject());
	const baseHeaders = { 'Content-Type': 'application/json', 'X-Editor-Token': token };

	let response = await fetch(`${origin}/api/projects`, { method: 'POST', headers: baseHeaders, body });
	assert.equal(response.status, 403);
	assert.equal((await response.json()).error.code, 'UNTRUSTED_ORIGIN');

	response = await fetch(`${origin}/api/projects`, {
		method: 'POST', headers: { ...baseHeaders, Origin: 'https://attacker.example' }, body,
	});
	assert.equal(response.status, 403);

	response = await fetch(`${origin}/api/projects`, {
		method: 'POST', headers: { Origin: origin, 'Content-Type': 'text/plain', 'X-Editor-Token': token }, body,
	});
	assert.equal(response.status, 415);
	assert.equal((await response.json()).error.code, 'JSON_REQUIRED');

	response = await fetch(`${origin}/api/projects`, {
		method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Editor-Token': 'wrong' }, body,
	});
	assert.equal(response.status, 403);
	assert.equal((await response.json()).error.code, 'INVALID_WRITE_TOKEN');

	response = await fetch(`${origin}/api/projects`, { method: 'POST', headers: { ...baseHeaders, Origin: origin }, body });
	assert.equal(response.status, 201);
	assert.equal((await response.json()).project.id, 'test-project');
	assert.equal(response.headers.get('access-control-allow-origin'), null);
});

test('unsupported mutation methods still require Origin, JSON, and the write token', async (t) => {
	const { origin, token } = await startTestServer(t);
	let response = await fetch(`${origin}/api/projects/test-project`, { method: 'PATCH', body: '{}' });
	assert.equal(response.status, 403);
	assert.equal((await response.json()).error.code, 'UNTRUSTED_ORIGIN');

	response = await fetch(`${origin}/api/projects/test-project`, {
		method: 'PATCH',
		headers: { Origin: origin, 'Content-Type': 'application/json', 'X-Editor-Token': token },
		body: '{}',
	});
	assert.equal(response.status, 405);
});

test('request bodies have a conservative hard limit and no generic filesystem API exists', async (t) => {
	const { origin, port, token } = await startTestServer(t);
	const headers = {
		Origin: origin,
		'Content-Type': 'application/json',
		'X-Editor-Token': token,
	};
	const oversized = await fetch(`${origin}/api/projects`, {
		method: 'POST',
		headers,
		body: JSON.stringify({ padding: 'x'.repeat(1024 * 1024) }),
	});
	assert.equal(oversized.status, 413);
	assert.equal((await oversized.json()).error.code, 'BODY_TOO_LARGE');

	for (const path of ['/api/readFile?path=../../secret', '/api/writeFile', '/api/deleteFile']) {
		const response = await rawRequest(port, { path });
		assert.notEqual(response.status, 200, path);
	}
});

test('delete is explicit and protected like every other mutation', async (t) => {
	const { origin, token } = await startTestServer(t);
	const headers = { Origin: origin, 'Content-Type': 'application/json', 'X-Editor-Token': token };
	await fetch(`${origin}/api/projects`, { method: 'POST', headers, body: JSON.stringify(validProject()) });

	let response = await fetch(`${origin}/api/projects/test-project`, { method: 'DELETE', headers, body: '{"path":"../outside"}' });
	assert.equal(response.status, 400);
	response = await fetch(`${origin}/api/projects/test-project`, { method: 'GET' });
	assert.equal(response.status, 200);

	response = await fetch(`${origin}/api/projects/test-project`, { method: 'DELETE', headers, body: '{}' });
	assert.equal(response.status, 200);
	response = await fetch(`${origin}/api/projects/test-project`, { method: 'GET' });
	assert.equal(response.status, 404);
});
