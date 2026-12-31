---
title: LinguaBot
pageTitle: LinguaBot - Language Learning Discord Bot
seoDescription: Explore LinguaBot, a Python Discord bot for language learning that rewards activities with points, weekly streaks, and leaderboards using Firestore.
slug: linguabot
summary: A Discord bot built for the LinguaZad community that rewards language-learning activities with points, weekly streaks, and leaderboards.
impact: "76% more VIP learner messages in the 11 weeks after rewards launched"
date: 2026-02-27
status: Live
technologies:
  - Python
  - discord.py
  - Firebase Firestore
repositoryUrl: https://github.com/Abdelrahman-Ahmed3/Linguabot
featured: true
category: Education
caseStudy: true
order: 0
icon: languages
images:
  - src: /images/projects/vip-averages.png
    width: 2160
    height: 954
    rounded: true
    alt: "Weekly messages rose from 6.5 to 11.4 and messages per active learner rose from 10.1 to 25.0."
    caption: "VIP learner activity in the 11 weeks before and after rewards launched on 2 October 2026."
  - src: /images/projects/learners-anonymous.png
    width: 2160
    height: 1206
    rounded: true
    alt: "Message counts before and after rewards for learners A through E went from 15 to 51, 12 to 38, 0 to 19, 7 to 11 and 20 to 6."
    caption: "Four of the five learners sent more messages after launch."
draft: false
---

## Why I built it

The [LinguaZad community](https://linguazad.com/) needed a way to encourage consistent student engagement and improve member retention. I drew inspiration from Duolingo's streak system, having maintained a German learning streak there for over a year. I saw firsthand how effective streaks could be at bringing people back, but I also noticed how easily I could maintain a streak without actually learning anything.

I made two design decisions to address this:

1. I tied streaks to worksheet submissions to ensure that maintaining a streak required meaningful participation.
2. I chose weekly streaks over daily ones to keep the workload manageable and prevent students from feeling demotivated by losing their streak over a busy day or two.

## How it works

LinguaBot awards points for writing, speaking, dictation, questions, recommendations, and task submissions. The bot adds streak bonuses, sends points updates and reminders before streaks expire, and maintains leaderboards with roles for monthly winners.

Members can check their streak, shield status, and deadline from Discord. Admins can configure activity channels, adjust points and streaks, and manually reward submissions.
