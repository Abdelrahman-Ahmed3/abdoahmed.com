# abdoahmed.com

The source for Abdelrahman Ahmed's personal software portfolio. The site is statically generated and keeps content separate from presentation so routine updates do not require editing page components.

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
npm run dev
```

The development server is available at `http://localhost:4321`.

Useful checks:

```sh
npm run check
npm run build
npm run preview
```

## Content

Routine content is stored in two places:

- `src/content/projects/` — one Markdown file per project
- `src/data/site.ts` — hero context, optional hero image, education, certifications, skills, contact details, and social links

Profile links use the single `socialLinks` array in `src/data/site.ts`. Add, remove, or reorder one object to change both the hero links and footer links. Use `href: null` while a profile URL is not yet available; replace it with the real URL to make the link active. The optional `icon` key selects one of the small local footer icons (`github`, `linkedin`, or `fiverr`); an unsupported or omitted icon falls back to the text label.

The homepage content is also edited in `src/data/site.ts`:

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

## Build and deployment

`npm run build` writes the static site to `dist/`. No Cloudflare adapter is required because there is no server-side runtime.

For Cloudflare Pages, connect this GitHub repository and use:

- Framework preset: Astro
- Build command: `npm run build`
- Output directory: `dist`

Publishing remains Git-based: edit locally, commit, push, and let Cloudflare Pages build the repository.

## Local editor

The local-only content editor is intentionally not included in the first implementation. It will be added only after the content fields and editing workflow are stable. It must write the repository's Markdown/data files and must never be part of the production build.
