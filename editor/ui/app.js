const writeToken = document.querySelector('meta[name="editor-token"]').content;
const message = document.querySelector('#message');
const projectForm = document.querySelector('#project-form');
const siteForm = document.querySelector('#site-form');
const projectList = document.querySelector('#project-list');
let projects = [];
let currentProjectId = null;
const orderableRowIds = new Set(['education', 'certifications']);

const rowDefinitions = {
	'project-images': [
		{ key: 'src', label: 'Image URL', placeholder: '/images/projects/screenshot.webp' },
		{ key: 'alt', label: 'Alt text' },
		{ key: 'caption', label: 'Caption' },
		{ key: 'width', label: 'Width', type: 'number' },
		{ key: 'height', label: 'Height', type: 'number' },
		{ key: 'rounded', label: 'Round corners', type: 'checkbox' },
		{ key: 'cornerRadius', label: 'Corner radius', type: 'range', min: 1, max: 96, step: 1, default: 16 },
	],
	'social-links': [
		{ key: 'label', label: 'Label' },
		{ key: 'href', label: 'URL', type: 'url' },
		{ key: 'icon', label: 'Local icon name' },
		{ key: 'external', label: 'Open in a new tab', type: 'checkbox' },
	],
	education: [
		{ key: 'institution', label: 'Institution' },
		{ key: 'degree', label: 'Degree' },
		{ key: 'programme', label: 'Programme' },
		{ key: 'cgpa', label: 'CGPA' },
		{ key: 'startDate', label: 'Start date' },
		{ key: 'endDate', label: 'End date' },
		{ key: 'current', label: 'Current', type: 'checkbox' },
		{ key: 'location', label: 'Location' },
		{ key: 'institutionUrl', label: 'Institution URL', type: 'url' },
		{ key: 'description', label: 'Description', type: 'textarea' },
		{ key: 'logoSrc', label: 'Logo URL' },
		{ key: 'logoAlt', label: 'Logo alt text' },
		{ key: 'logoWidth', label: 'Logo width', type: 'number' },
		{ key: 'logoHeight', label: 'Logo height', type: 'number' },
		{ key: 'logoRounded', label: 'Round logo corners', type: 'checkbox' },
		{ key: 'logoCornerRadius', label: 'Logo corner radius', type: 'range', min: 1, max: 96, step: 1, default: 16 },
	],
	certifications: [
		{ key: 'name', label: 'Name' },
		{ key: 'issuer', label: 'Issuer' },
		{ key: 'status', label: 'Status', type: 'select', options: ['earned', 'in-progress'] },
		{ key: 'issueDate', label: 'Issue date' },
		{ key: 'expirationDate', label: 'Expiration date' },
		{ key: 'credentialUrl', label: 'Credential URL', type: 'url' },
		{ key: 'credentialId', label: 'Credential ID' },
		{ key: 'description', label: 'Description', type: 'textarea' },
	],
	skills: [
		{ key: 'name', label: 'Name' },
		{ key: 'category', label: 'Category' },
		{ key: 'placeholder', label: 'Placeholder', type: 'checkbox' },
	],
};

async function api(path, options = {}) {
	const headers = new Headers(options.headers);
	if (options.method && options.method !== 'GET') {
		headers.set('Content-Type', 'application/json');
		headers.set('X-Editor-Token', writeToken);
	}
	const response = await fetch(path, { ...options, headers });
	const payload = await response.json();
	if (!response.ok) {
		const details = payload.error?.issues?.map((issue) => `${issue.path || 'content'}: ${issue.message}`).join('\n');
		throw new Error([payload.error?.message ?? 'The request failed.', details].filter(Boolean).join('\n'));
	}
	return payload;
}

function announce(text, error = false) {
	message.textContent = text;
	message.hidden = false;
	message.classList.toggle('is-error', error);
	window.scrollTo({ top: 0, behavior: 'smooth' });
}

function value(name, form = projectForm) {
	return form.elements.namedItem(name).value.trim();
}

function setValue(name, next, form = projectForm) {
	const field = form.elements.namedItem(name);
	if (field.type === 'checkbox') field.checked = Boolean(next);
	else field.value = next ?? '';
}

function optional(name, form = projectForm) {
	return value(name, form) || undefined;
}

function optionalNumber(raw) {
	return raw === '' || raw === undefined ? undefined : Number(raw);
}

function syncCornerRadiusControl(checkbox, range) {
	if (!checkbox || !range) return;
	const label = range.closest('label');
	label.hidden = !checkbox.checked;
	const output = label.querySelector('[data-radius-output]');
	if (output) output.textContent = `${range.value}px`;
}

function configureCornerRadiusControl(row) {
	const checkbox = row.querySelector('[data-key="rounded"], [data-key="logoRounded"]');
	const range = row.querySelector('[data-key="cornerRadius"], [data-key="logoCornerRadius"]');
	if (!checkbox || !range) return;
	checkbox.addEventListener('change', () => syncCornerRadiusControl(checkbox, range));
	range.addEventListener('input', () => syncCornerRadiusControl(checkbox, range));
	syncCornerRadiusControl(checkbox, range);
}

function refreshRowOrderControls(container) {
	const rows = [...container.children].filter((child) => child.matches('[data-row]'));
	for (const [index, row] of rows.entries()) {
		const up = row.querySelector('[data-move-row="up"]');
		const down = row.querySelector('[data-move-row="down"]');
		if (!up || !down) continue;
		up.disabled = index === 0;
		down.disabled = index === rows.length - 1;
		up.setAttribute('aria-label', `Move item ${index + 1} up`);
		down.setAttribute('aria-label', `Move item ${index + 1} down`);
	}
}

function moveRow(row, direction) {
	const container = row.parentElement;
	const sibling = direction === 'up' ? row.previousElementSibling : row.nextElementSibling;
	if (!container || !sibling) return;
	if (direction === 'up') container.insertBefore(row, sibling);
	else container.insertBefore(sibling, row);
	refreshRowOrderControls(container);
}

function addRow(containerId, initial = {}) {
	const container = document.querySelector(`#${containerId}`);
	const row = document.createElement('div');
	row.className = 'repeatable-row';
	row.dataset.row = containerId;
	const fields = document.createElement('div');
	fields.className = 'repeatable-row__fields';

	for (const definition of rowDefinitions[containerId]) {
		const label = document.createElement('label');
		label.textContent = definition.label;
		let field;
		if (definition.type === 'textarea') field = document.createElement('textarea');
		else if (definition.type === 'select') {
			field = document.createElement('select');
			for (const optionValue of definition.options) {
				const option = document.createElement('option');
				option.value = optionValue;
				option.textContent = optionValue;
				field.append(option);
			}
		} else {
			field = document.createElement('input');
			field.type = definition.type ?? 'text';
		}
		field.dataset.key = definition.key;
		if (definition.placeholder) field.placeholder = definition.placeholder;
		if (definition.min !== undefined) field.min = definition.min;
		if (definition.max !== undefined) field.max = definition.max;
		if (definition.step !== undefined) field.step = definition.step;
		if (field.type === 'checkbox') {
			field.checked = Boolean(initial[definition.key]);
			label.className = 'row-check';
		} else {
			field.value = initial[definition.key] ?? definition.default ?? '';
		}
		label.append(field);
		if (field.type === 'range') {
			const output = document.createElement('output');
			output.dataset.radiusOutput = '';
			label.append(output);
		}
		fields.append(label);
	}

	const actions = document.createElement('div');
	actions.className = 'repeatable-row__actions';
	if (orderableRowIds.has(containerId)) {
		for (const [direction, label] of [['up', '↑ Move up'], ['down', '↓ Move down']]) {
			const move = document.createElement('button');
			move.type = 'button';
			move.dataset.moveRow = direction;
			move.textContent = label;
			move.addEventListener('click', () => moveRow(row, direction));
			actions.append(move);
		}
	}
	const remove = document.createElement('button');
	remove.type = 'button';
	remove.className = 'danger';
	remove.textContent = 'Remove';
	remove.addEventListener('click', () => {
		row.remove();
		refreshRowOrderControls(container);
	});
	actions.append(remove);
	row.append(fields, actions);
	container.append(row);
	configureCornerRadiusControl(row);
	refreshRowOrderControls(container);
}

function replaceRows(containerId, rows) {
	const container = document.querySelector(`#${containerId}`);
	container.replaceChildren();
	for (const row of rows) addRow(containerId, row);
}

function collectRows(containerId) {
	return [...document.querySelectorAll(`#${containerId} [data-row]`)].map((row) => {
		const result = {};
		for (const field of row.querySelectorAll('[data-key]')) {
			result[field.dataset.key] = field.type === 'checkbox' ? field.checked : field.value.trim();
		}
		return result;
	});
}

function showProjectList() {
	projectList.replaceChildren();
	for (const project of projects) {
		const button = document.createElement('button');
		button.type = 'button';
		button.classList.toggle('is-active', project.id === currentProjectId);
		button.textContent = project.data.title;
		const details = document.createElement('small');
		details.textContent = `${project.id} · order ${project.data.order}${project.data.draft ? ' · draft' : ''}`;
		button.append(details);
		button.addEventListener('click', () => loadProject(project.id));
		projectList.append(button);
	}
}

function newProject() {
	currentProjectId = null;
	projectForm.reset();
	setValue('date', new Date().toISOString().slice(0, 10));
	setValue('order', projects.length + 1);
	setValue('fileSlug', '');
	projectForm.elements.fileSlug.disabled = false;
	document.querySelector('#project-mode').textContent = 'New project';
	document.querySelector('#delete-project').hidden = true;
	replaceRows('project-images', []);
	showProjectList();
}

function fillProject(project) {
	currentProjectId = project.id;
	for (const field of ['fileSlug', 'title', 'pageTitle', 'seoDescription', 'icon', 'slug', 'summary', 'impact', 'date', 'status', 'category', 'order', 'repositoryUrl', 'liveUrl', 'body']) {
		setValue(field, field === 'fileSlug' ? project.fileSlug : field === 'body' ? project.body : project.data[field]);
	}
	setValue('technologies', project.data.technologies.join('\n'));
	for (const field of ['featured', 'caseStudy', 'draft']) setValue(field, project.data[field]);
	projectForm.elements.fileSlug.disabled = true;
	document.querySelector('#project-mode').textContent = `Editing ${project.id}`;
	document.querySelector('#delete-project').hidden = false;
	replaceRows('project-images', project.data.images);
	showProjectList();
}

async function loadProjects() {
	projects = (await api('/api/projects')).projects;
	showProjectList();
	if (!currentProjectId && projects.length) await loadProject(projects[0].id);
	else if (!projects.length) newProject();
}

async function loadProject(id) {
	try {
		fillProject((await api(`/api/projects/${encodeURIComponent(id)}`)).project);
	} catch (error) {
		announce(error.message, true);
	}
}

function collectProject() {
	const fileSlug = currentProjectId ?? value('fileSlug');
	const images = collectRows('project-images').map((image) => ({
		src: image.src,
		alt: image.alt,
		...(image.caption ? { caption: image.caption } : {}),
		...(optionalNumber(image.width) ? { width: optionalNumber(image.width) } : {}),
		...(optionalNumber(image.height) ? { height: optionalNumber(image.height) } : {}),
		...(image.rounded ? { rounded: true, cornerRadius: Number(image.cornerRadius) } : {}),
	}));
	return {
		fileSlug,
		data: {
			title: value('title'),
			...(optional('pageTitle') ? { pageTitle: optional('pageTitle') } : {}),
			...(optional('seoDescription') ? { seoDescription: optional('seoDescription') } : {}),
			...(optional('icon') ? { icon: optional('icon') } : {}),
			...(optional('slug') ? { slug: optional('slug') } : {}),
			summary: value('summary'),
			...(optional('impact') ? { impact: optional('impact') } : {}),
			date: value('date'),
			...(optional('status') ? { status: optional('status') } : {}),
			technologies: value('technologies').split(/\r?\n/).map((item) => item.trim()).filter(Boolean),
			...(optional('repositoryUrl') ? { repositoryUrl: optional('repositoryUrl') } : {}),
			...(optional('liveUrl') ? { liveUrl: optional('liveUrl') } : {}),
			images,
			featured: projectForm.elements.featured.checked,
			...(optional('category') ? { category: optional('category') } : {}),
			caseStudy: projectForm.elements.caseStudy.checked,
			order: Number(value('order')),
			draft: projectForm.elements.draft.checked,
		},
		body: projectForm.elements.body.value,
	};
}

async function saveProject(event) {
	event.preventDefault();
	try {
		const input = collectProject();
		const editing = Boolean(currentProjectId);
		const path = editing ? `/api/projects/${encodeURIComponent(currentProjectId)}` : '/api/projects';
		const payload = await api(path, { method: editing ? 'PUT' : 'POST', body: JSON.stringify(input) });
		currentProjectId = payload.project.id;
		await loadProjects();
		await loadProject(currentProjectId);
		announce(`Saved ${payload.project.data.title}.`);
	} catch (error) {
		announce(error.message, true);
	}
}

function flattenEducation(entry) {
	return {
		...entry,
		logoSrc: entry.logo?.src,
		logoAlt: entry.logo?.alt,
		logoWidth: entry.logo?.width,
		logoHeight: entry.logo?.height,
		logoRounded: entry.logo?.rounded,
		logoCornerRadius: entry.logo?.cornerRadius,
	};
}

function fillSite(content) {
	for (const key of ['name', 'title', 'description', 'url', 'location', 'email']) setValue(`site.${key}`, content.site[key], siteForm);
	setValue('site.heroContext', content.site.heroContext.join('\n\n'), siteForm);
	for (const key of ['src', 'alt', 'width', 'height', 'rounded']) setValue(`hero.${key}`, content.site.heroImage?.[key], siteForm);
	setValue('hero.cornerRadius', content.site.heroImage?.cornerRadius ?? 16, siteForm);
	syncCornerRadiusControl(siteForm.elements['hero.rounded'], siteForm.elements['hero.cornerRadius']);
	replaceRows('social-links', content.site.socialLinks);
	replaceRows('education', content.education.map(flattenEducation));
	replaceRows('certifications', content.certifications);
	replaceRows('skills', content.skills);
}

function compactOptional(source, keys) {
	for (const key of keys) if (!source[key]) delete source[key];
	return source;
}

function collectSite() {
	const heroSrc = value('hero.src', siteForm);
	const socialLinks = collectRows('social-links').map((entry) => compactOptional({
		label: entry.label,
		href: entry.href || null,
		external: entry.external,
		icon: entry.icon,
	}, ['icon']));
	const education = collectRows('education').map((entry) => {
		const result = compactOptional({
			institution: entry.institution,
			degree: entry.degree,
			programme: entry.programme,
			cgpa: entry.cgpa,
			startDate: entry.startDate,
			endDate: entry.endDate,
			current: entry.current || undefined,
			location: entry.location,
			description: entry.description,
			institutionUrl: entry.institutionUrl,
		}, ['degree', 'programme', 'cgpa', 'startDate', 'endDate', 'current', 'location', 'description', 'institutionUrl']);
		if (entry.logoSrc) {
			result.logo = compactOptional({
				src: entry.logoSrc,
				alt: entry.logoAlt,
				width: optionalNumber(entry.logoWidth),
				height: optionalNumber(entry.logoHeight),
				rounded: entry.logoRounded || undefined,
				cornerRadius: entry.logoRounded ? Number(entry.logoCornerRadius) : undefined,
			}, ['width', 'height', 'rounded', 'cornerRadius']);
		}
		return result;
	});
	const certifications = collectRows('certifications').map((entry) => compactOptional({ ...entry }, [
		'issueDate', 'expirationDate', 'credentialUrl', 'credentialId', 'description',
	]));
	const skills = collectRows('skills').map((entry) => compactOptional({
		name: entry.name,
		category: entry.category,
		placeholder: entry.placeholder || undefined,
	}, ['category', 'placeholder']));

	return {
		site: {
			name: value('site.name', siteForm),
			title: value('site.title', siteForm),
			description: value('site.description', siteForm),
			url: value('site.url', siteForm),
			heroContext: value('site.heroContext', siteForm).split(/\r?\n\s*\r?\n/).map((paragraph) => paragraph.trim()).filter(Boolean),
			location: value('site.location', siteForm),
			heroImage: heroSrc ? compactOptional({
				src: heroSrc,
				alt: value('hero.alt', siteForm),
				width: optionalNumber(value('hero.width', siteForm)),
				height: optionalNumber(value('hero.height', siteForm)),
				rounded: siteForm.elements['hero.rounded'].checked || undefined,
				cornerRadius: siteForm.elements['hero.rounded'].checked ? Number(value('hero.cornerRadius', siteForm)) : undefined,
			}, ['width', 'height', 'rounded', 'cornerRadius']) : null,
			socialLinks,
			email: value('site.email', siteForm) || null,
		},
		education,
		certifications,
		skills,
	};
}

async function loadSite() {
	try {
		fillSite((await api('/api/site')).content);
	} catch (error) {
		announce(error.message, true);
	}
}

async function saveSite(event) {
	event.preventDefault();
	try {
		const payload = await api('/api/site', { method: 'PUT', body: JSON.stringify(collectSite()) });
		fillSite(payload.content);
		announce('Saved site content.');
	} catch (error) {
		announce(error.message, true);
	}
}

for (const button of document.querySelectorAll('[data-view-button]')) {
	button.addEventListener('click', () => {
		for (const candidate of document.querySelectorAll('[data-view-button]')) candidate.classList.toggle('is-active', candidate === button);
		for (const view of document.querySelectorAll('.view')) view.hidden = view.id !== `${button.dataset.viewButton}-view`;
	});
}
for (const button of document.querySelectorAll('[data-add-row]')) {
	button.addEventListener('click', () => addRow(button.dataset.addRow));
}

document.querySelector('#new-project').addEventListener('click', newProject);
siteForm.elements['hero.rounded'].addEventListener('change', () => syncCornerRadiusControl(siteForm.elements['hero.rounded'], siteForm.elements['hero.cornerRadius']));
siteForm.elements['hero.cornerRadius'].addEventListener('input', () => syncCornerRadiusControl(siteForm.elements['hero.rounded'], siteForm.elements['hero.cornerRadius']));
syncCornerRadiusControl(siteForm.elements['hero.rounded'], siteForm.elements['hero.cornerRadius']);
document.querySelector('#delete-project').addEventListener('click', async () => {
	if (!currentProjectId || !window.confirm(`Delete ${currentProjectId}? This removes its Markdown file.`)) return;
	try {
		await api(`/api/projects/${encodeURIComponent(currentProjectId)}`, { method: 'DELETE', body: '{}' });
		announce(`Deleted ${currentProjectId}.`);
		currentProjectId = null;
		await loadProjects();
	} catch (error) {
		announce(error.message, true);
	}
});
projectForm.addEventListener('submit', saveProject);
siteForm.addEventListener('submit', saveSite);

await Promise.all([loadProjects(), loadSite()]);
