---
title: abdoahmed.com
pageTitle: abdoahmed.com - Astro Portfolio
seoDescription: See how Abdelrahman Ahmed built a static Astro portfolio with TypeScript, Markdown content collections, and a Node.js local editor.
summary: A static Astro portfolio with validated content and a local editor for projects, profile details, education, and certifications.
date: 2026-09-01
status: Live
technologies:
  - Astro
  - TypeScript
  - CSS
  - Node.js
repositoryUrl: https://github.com/Abdelrahman-Ahmed3/abdoahmed.com
liveUrl: https://abdoahmed.com
featured: false
category: Web
caseStudy: true
order: 1
icon: globe
images:
  - src: /images/projects/portfolio.webp
    width: 1620
    height: 675
    rounded: true
    alt: "Portfolio homepage with profile photo, introduction and contact links"
    caption: "Homepage captured on 29 December 2026."
draft: false
---

## Why I built it

I've always liked the idea of having a personal website. I wanted a place of my own to introduce myself, showcase my work, and share the stories behind my projects beyond what you'd typically find on GitHub.

I also wanted to be able to update the website independently without having to edit the source code. I built a local content editor that modifies the site's files directly, giving me the convenience of a content management system without having to manage authentication or expose an administrative interface to the internet.

## Design approach

The responsive interface uses typography, spacing, and compact project rows to keep the work easy to scan. Subtle reveal animations and active section navigation support browsing, with reduced-motion support and keyboard accessibility. Projects can link directly to their source or include a dedicated write-up.

## How it works

Projects live in Markdown, while profile details, education, certifications, skills, and contact links live in a validated JSON file.

Astro Content Collections validate project metadata at build time. Shared schemas keep the site and its local content editor consistent, while a typed adapter exposes the JSON content to page components. The production build generates static HTML, a sitemap, and social metadata with minimal client-side JavaScript.

## Local content editor

The Node.js editor validates changes before saving them to the repository. I review the edits, commit them, and push to Git. Cloudflare Pages then builds and publishes the site.
