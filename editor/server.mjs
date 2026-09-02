import { createEditorServer } from './lib/http-app.mjs';

const host = '127.0.0.1';
const configuredPort = process.env.PORTFOLIO_EDITOR_PORT ?? '4322';
const port = Number(configuredPort);

if (!Number.isInteger(port) || port < 1024 || port > 65535) {
	console.error('PORTFOLIO_EDITOR_PORT must be an integer from 1024 through 65535.');
	process.exitCode = 1;
} else {
	const { server } = createEditorServer();
	server.on('error', (error) => {
		console.error(`Unable to start the local editor: ${error.message}`);
		process.exitCode = 1;
	});
	server.listen(port, host, () => {
		console.log(`Local portfolio editor: http://${host}:${port}`);
		console.log('This service is bound to 127.0.0.1 and is not part of the production Astro build.');
	});

	const stop = () => server.close(() => process.exit(0));
	process.once('SIGINT', stop);
	process.once('SIGTERM', stop);
}

