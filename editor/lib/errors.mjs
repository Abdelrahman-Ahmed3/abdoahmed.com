export class EditorError extends Error {
	constructor(status, code, message, details) {
		super(message);
		this.name = 'EditorError';
		this.status = status;
		this.code = code;
		this.details = details;
	}
}

export function validationError(result, message = 'The submitted content is invalid.') {
	return new EditorError(400, 'VALIDATION_ERROR', message, {
		issues: result.error.issues.map((issue) => ({
			path: issue.path.join('.'),
			message: issue.message,
		})),
	});
}

