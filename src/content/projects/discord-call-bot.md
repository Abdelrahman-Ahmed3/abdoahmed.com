---
title: Discord Call Bot
pageTitle: Discord Call Bot - Python Voice Notifications
seoDescription: A Python Discord bot built with discord.py that notifies members when friends are waiting in a voice channel and moves users into calls automatically.
summary: A Discord bot that alerts opted-in members after a configurable waiting-room delay and moves participants into target voice channels.
impact: "5,387 DMs sent · 848 voice-channel moves"
date: 2025-09-20
status: Live
technologies:
  - Python
  - discord.py
  - JSONBin.io
repositoryUrl: https://github.com/Abdelrahman-Ahmed3/DiscordCallBot
featured: true
category: Automation
caseStudy: true
order: 1
icon: users
images:
  - src: /images/projects/call-bot.png
    width: 1280
    height: 360
    rounded: true
    alt: "The bot sent 5,387 direct messages and moved users between voice channels 848 times."
draft: false
---

## Why I built it

Before starting university, I wanted to find out whether I'd enjoy programming, so I decided to build something that solved a problem of my own.

Whenever I wanted to hang out with friends on Discord, I had two options. I could join a voice channel and hope someone noticed, or I could message friends individually to see who was available.

I wanted joining a call to be enough. So I built a bot that lets members opt into notifications whenever someone is waiting for company.

This was my first software project, and my friends and I have been using it since September 2025.

## How it works

Discord Call Bot watches a designated waiting voice channel and alerts members who have opted in after a configurable delay. Members subscribe through an opt-in message, while server administrators manage the waiting room, notification delay, and target channels through slash commands.

When someone joins a waiting member, the bot moves participants into the configured target channel. An optional second target provides another destination when the first is occupied.

Settings persist through JSONBin.io, and the bot supports hosting on Render or running locally.
