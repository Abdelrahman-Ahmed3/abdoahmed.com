---
title: Discord Call Bot
summary: A Discord bot that alerts opted-in members after a configurable waiting-room delay and moves participants into target voice channels.
impact: "5,387 DMs sent · 848 voice-channel moves"
date: 2025-08-28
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
draft: false
---

Built for study groups, gaming servers, and project teams, Discord Call Bot watches a designated waiting voice channel and alerts members who have opted in after a configurable delay. Members subscribe through an opt-in message, while server administrators manage the waiting room, notification delay, and target channels through slash commands.

When someone joins a waiting member, the bot moves participants into the configured target channel. An optional second target provides another destination when the first is occupied.

Settings persist through JSONBin.io, and the bot supports hosting on Render or running locally.
