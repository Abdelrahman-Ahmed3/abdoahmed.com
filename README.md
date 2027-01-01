# abdoahmed.com

The source for [Abdelrahman Ahmed](https://abdoahmed.com/)'s personal software portfolio. The site is statically generated and keeps content separate from presentation so routine updates do not require editing page components.

## Stack

- Astro with strict TypeScript
- Astro Content Collections
- Markdown project pages
- Plain CSS with shared design tokens
- Static HTML output with minimal client-side JavaScript
- Cloudflare Pages-compatible deployment

Vite is temporarily pinned through `package.json` because a newer Vite 8 patch regresses Astro content collection builds on Windows. Remove the override after the upstream fix is available and the checks below pass.

## Local development

Requires Node.js 22.19 or newer.

```sh
npm install
npm run dev -- --background
```

The development server is available at `http://localhost:4321`.

Manage the background server with `npm run astro -- dev status`, `npm run astro -- dev logs`, and `npm run astro -- dev stop`.

Useful checks:

```sh
npm run check
npm test
npm run build
npm run preview
```

## Content

Routine content is stored in two places:

- `src/content/projects/` — one Markdown file per project
- `src/data/site.json` — hero context, optional hero image, education, certifications, skills, contact details, and social links

`src/data/site.ts` is intentionally only a validated, typed adapter around the JSON data. User-editable values belong in JSON so manual edits and editor writes never require TypeScript source rewriting. Shared schemas are defined by `src/data/content-schema-definitions.mjs` and instantiated for Astro and the local editor.

Profile links use the single `socialLinks` array in `src/data/site.json`. Add, remove, or reorder one object to change both the hero links and footer links. Use `href: null` while a profile URL is not yet available; replace it with the real URL to make the link active. The optional `icon` key selects one of the small local footer icons (`github`, `linkedin`, or `fiverr`); an unsupported or omitted icon falls back to the text label.

The homepage content is also edited in `src/data/site.json`:

- `site.heroContext` accepts one to three concise paragraphs.
- `site.heroImage` is `null` by default. Set its `src`, `alt`, and optional dimensions when a meaningful image is available.
- `education` is an ordered list of institutions, programmes or degrees, dates, locations, and optional details.
- `certifications` is an independent ordered list with earned/in-progress status and optional credential details. The subsection is hidden when this list is empty.
- `skills` is an ordered list used by the homepage Skills & tools subsection. It is deliberately independent from each project's `technologies` field.

Project metadata is validated by the schema in `src/content.config.ts`. The filename becomes the URL slug unless an optional `slug` field is supplied. Reordering projects only requires changing the numeric `order` field. Set `featured: true` to include a project on the homepage. Set `caseStudy: true` only when its Markdown body should have a dedicated project page; projects without it remain in the row-based listings without generating an empty detail page.

### Add a project manually

Create a Markdown file in `src/content/projects/`:

```md
---
title: Project name
summary: A short factual description.
date: 2026-09-01
status: Complete
technologies:
  - TypeScript
repositoryUrl: https://github.com/username/repository
liveUrl: https://example.com
featured: true
category: Tooling
caseStudy: true
order: 2
draft: false
---

Write the longer project description here. Remove optional fields that do not apply.
```

Project images belong in `public/images/projects/`. Add image paths and descriptive alternative text using the optional `images` frontmatter field defined by the content schema.

Use the optional `pageTitle` to describe a project in browser tabs, search results and link previews. The site appends your name automatically. Keep `title` short for the heading and project lists. Use the optional `seoDescription` for a unique search and social preview description; otherwise the project summary is used. The first screenshot is used for the preview image. Home page SEO is configured through `site.title` and `site.description` in `src/data/site.json`. Google does not use the meta keywords tag for search ranking.

## Build and deployment

`npm run build` writes the static site to `dist/`. No Cloudflare adapter is required because there is no server-side runtime.

For Cloudflare Pages, connect this GitHub repository and use:

- Framework preset: Astro
- Build command: `npm run build`
- Output directory: `dist`

Publishing remains Git-based: edit locally, commit, push, and let Cloudflare Pages build the repository.

## Local editor

The repository includes a deliberately separate local content-management utility. Start it with:

```sh
npm run editor
```

It prints and serves its URL at `http://127.0.0.1:4322`. Set `PORTFOLIO_EDITOR_PORT` to another unprivileged port if necessary. The editor provides straightforward forms for project Markdown and structured site content. It does not commit or publish changes; inspect the resulting Git diff, commit it, and push normally.

The editor exposes only portfolio concepts:

- list, read, create, update, and delete projects;
- read and update the supported structured site content;
- fixed project/profile asset destination conventions for a later upload feature.

There is no generic filesystem endpoint. Project identifiers are strict slugs, route slugs must be unique, and browser requests never provide repository paths. Existing project filenames are not renamed by update operations. All content is validated before a temporary file is written, the temporary file is validated again, and replacement happens with a same-directory atomic rename. Deletes also rename to a same-directory tombstone before removal.

### Local security boundary

The editor is a localhost utility, not an authentication system. Each run:

- listens only on `127.0.0.1`, never `0.0.0.0`;
- runs only as the foreground `npm run editor` process and creates no service, tunnel, or LAN listener;
- serves the UI and API from one origin;
- accepts only the exact `127.0.0.1:<port>` Host header;
- requires the exact local Origin, `application/json`, and a random per-run token for every mutation;
- sends no permissive CORS headers and applies a restrictive Content Security Policy;
- rejects encoded traversal, absolute/drive/UNC-style identifiers, and symlink or junction escapes;
- applies conservative URL, header, request-time, and 1 MB JSON body limits;
- operates only on `src/content/projects`, `src/data/site.json`, and explicit managed-image destinations.

The per-run token is embedded only in the same-origin editor page. No username, password, OAuth, JWT, or production secret is involved.

The editor has no shell or arbitrary-command facility, does not invoke Git, has no GitHub or Cloudflare token, and cannot commit, push, deploy, or publish. Its maximum write authority is replacing or deleting validated project Markdown files and replacing the validated site JSON file. Image upload remains deferred; the current helper only defines safe future destination conventions and is not exposed through HTTP.

### Assets

Store portfolio images in purpose-specific directories:

- `public/images/projects/` for project screenshots;
- `public/images/profile/` for a hero/profile image;
- `public/images/education/` for institution images already used by site content.

Content stores safe site-relative URLs such as `/images/projects/example.webp`, never filesystem paths. The current editor lets you reference already-added images but intentionally does not include upload UI. The backend asset helper reserves only the project and profile destinations, rejects traversal/unknown destination kinds, and refuses unsafe filenames or accidental overwrite when uploads are added later.

### Production isolation

The entire local server and UI live under `editor/`, outside both Astro's `src/pages` routes and the copied `public` directory. Nothing imports editor code into the Astro application. Therefore `npm run build` remains a static build, produces no `/admin`, write API, token, database dependency, or Node runtime requirement on Cloudflare. Publishing remains:

```text
local edit -> review Git diff -> commit -> push to GitHub -> Cloudflare static build
```

Run `npm test` for focused repository/security tests and `npm run check && npm run build` before publishing.
