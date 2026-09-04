---
title: yt-dlp GUI
summary: A Windows desktop frontend for yt-dlp with video and audio format selection, download progress, and automatic dependency setup.
date: 2026-08-07
technologies:
  - Python
  - PySide6
  - yt-dlp
  - FFmpeg
repositoryUrl: https://github.com/Abdelrahman-Ahmed3/simple-ytdlp-gui
featured: true
category: Desktop
caseStudy: false
order: 3
draft: false
---

A compact desktop interface for downloading video or audio through yt-dlp. It exposes quality, codec, and output format choices alongside progress, transfer speed, estimated completion time, and cancellation.

The application discovers existing yt-dlp and FFmpeg installations or offers to install missing tools. Downloads and format inspection run asynchronously, while Qt settings preserve the user's preferences and output folder.
