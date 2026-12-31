---
title: Vidora
pageTitle: Vidora - Windows Video & Audio Downloader
seoDescription: Vidora is a Windows video and audio downloader built with Python, yt-dlp and FFmpeg, with timestamp clips and Adobe Premiere Pro export presets.
summary: A Windows downloader for video and audio with timestamp-based clips, Premiere Pro export presets, and drag-and-drop into an editor.
date: 2026-08-07
status: Downloadable
technologies:
  - Python
  - PySide6
  - yt-dlp
  - FFmpeg
repositoryUrl: https://github.com/Abdelrahman-Ahmed3/Vidora
featured: true
category: Desktop
caseStudy: true
order: 3
icon: download
images:
  - src: /images/projects/vidora.webp
    width: 532
    height: 404
    rounded: true
    alt: "Vidora with 1080p video, the Premiere Pro preset and a clip from 0:00 to 1:30"
    caption: "Clip selection in Vidora for Windows, captured on 29 December 2026."
draft: false
---

## Why I built it

While editing videos for LinguaZad and other clients, I often needed to download footage from YouTube. I ran into reliability issues with existing downloaders and had limited control over video codecs, particularly at higher resolutions. I would often end up with AV1 footage that didn't work well with Premiere Pro.

I eventually switched to yt-dlp, which gave me the control I needed, but I preferred working with a graphical interface. I built Vidora to bring that flexibility into a desktop application tailored to my editing workflow.

## How it works

Vidora downloads full videos, clips, and audio from YouTube, public Instagram Reels, and other sites supported by yt-dlp. Paste a link, select a clip by timestamp if needed, then drag the finished file into your editor.

The Premiere Pro preset uses FFprobe to check the downloaded streams. FFmpeg copies compatible tracks and converts other tracks to H.264 and AAC. Other presets keep the original encoding or export ProRes 422.

[Download Vidora for Windows x64](https://github.com/Abdelrahman-Ahmed3/Vidora/releases/latest) from GitHub Releases.
