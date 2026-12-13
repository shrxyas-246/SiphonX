# PRD — Product Requirements Document

> status: draft v0.1 · updated: 2026-12-14 · phase: 0

This document explains **what** SiphonX should do and **why**.
It does not talk about Python, databases or algorithms. Those belong in the architecture, database and API docs.

---

## 1. Introduction

SiphonX is a **personalized recommendation platform** for educational videos and technical content.

It watches how each person uses the app: what they watch, skip, like and save. From that history it learns what each person is interested in, and builds a **personal feed** for them.

SiphonX is **event-driven**. Every action a user takes is saved as a small record called an **event** (for example: *"user 12 liked video 85 at 10:42"*). The rest of the system reacts to these events.

SiphonX also **improves itself over time**. It regularly trains a new recommendation model from fresh activity, tests it against the model currently in use, and switches to the new one **only if it is clearly better**.

---

## 2. Problem Statement

- People learn different things, at different levels and speeds.
- Their interests change. Someone learning Python basics today may move to machine learning next month.
- A feed that shows everyone the same popular or newest videos ignores these differences. Learners waste time scrolling past content that isn't for them.
- Every action a user takes is a clue. A full watch, a quick skip or a save tells us something about what they want.
- Recommendation models get outdated as behaviour changes. But blindly replacing a model with a newer one can make recommendations **worse**.

**Goal:** make content discovery more relevant by learning from each user's behaviour, and keep improving recommendations **safely** over time.

---

## 3. Target Users

| Role | Who they are | What they want from SiphonX |
|---|---|---|
| **Learner (new / guest)** | Someone who just arrived, with no history yet | A sensible starting feed (popular and beginner-friendly content) |
| **Registered learner** | A signed-in user with a saved interaction history | A feed that matches their interests and changes as they do |
| **Administrator** | The person running SiphonX (me, at first) | Add and manage content, and check that the system and models are healthy |

**Simulated users:** before there are real users, SiphonX will use simulated users (bots with set interests) to generate realistic activity. This tests that the system works end to end. It does not prove that real people would like the recommendations.

**Example personas**

- **Asha, beginner:** learning Python from scratch. Watches short beginner videos fully and skips advanced ones.
- **Rahul, intermediate:** knows Python and is moving into machine learning. Saves long tutorials to watch later.

---

## 4. Core Features

| # | Feature | What it means | Planned phase |
|---|---|---|---|
| 1 | User registration & profiles | Users can sign up and have their own profile and history | 1 |
| 2 | Content catalogue | A list of educational videos with details (title, topic, length, level) | 1 |
| 3 | Categories & tags | Content is grouped by topic (e.g. Python, ML, Databases) and tagged | 1 |
| 4 | Interaction tracking | Every watch, skip, like and save is recorded as an event | 2 |
| 5 | Personalized recommendations | Each user gets their own ranked feed | 3–4 |
| 6 | Simulated users | Bots that behave like learners, to test the system | 5 |
| 7 | Feedback collection | User reactions flow back in and are used to improve future recommendations | 6–7, 12 |
| 8 | Model evaluation | Each new model is tested and scored before it can be used | 10 |
| 9 | Controlled model promotion | A new model goes live only if it passes the tests, and can be rolled back | 10–12 |
| 10 | Monitoring dashboard | A screen showing user activity, model quality and system health | 14 |

---

## 5. User Interaction Types

These interactions are the **input** to the recommendation engine, so each one needs a clear meaning.

| Interaction | Meaning | What it tells us | Proposed rule (v0) |
|---|---|---|---|
| **Shown** *(recorded by the system)* | A video appeared in the user's feed | Nothing on its own. Needed to measure skips and clicks | Recorded when a video is displayed |
| **Watch** | The user played the video | Mild interest. Stronger the longer they watch | Counts as a watch after **≥ 10 seconds** of playback |
| **Complete** | The user watched (almost) all of it | Strong interest | Watched **≥ 90%** of the video |
| **Skip** | The user moved past the video quickly | Not interested (right now) | Left within **< 5 seconds**, or scrolled past without playing |
| **Like** | The user tapped like | Strong, clear positive feedback | One like per user per video, and it can be undone |
| **Save** | The user saved it for later | Strong interest, even if not watched yet | Can be un-saved |
| **Follow topic** | The user follows a subject (e.g. "Machine Learning") | Long-term interest in a whole topic | Can be unfollowed |

**Every event records:** who did it, which video or topic, what action, when it happened and, for watch and skip, how long they watched.

> The numbers above (10 s, 90%, 5 s) are **first guesses**. They will be confirmed when the event format is designed in Phase 2.

---

## 6. Expected System Behaviour

**Example: Asha's first week**

1. Asha signs up. SiphonX knows nothing about her yet, so she sees a **starter feed** of popular, beginner-friendly videos.
2. She fully watches three *Python basics* videos, skips two *advanced JavaScript* videos and saves one *Intro to Machine Learning* tutorial.
3. Each of these actions is recorded as an event.
4. SiphonX processes her events and updates its picture of her interests: **more Python basics, some beginner ML, less advanced JavaScript**.
5. Her next feed shows more beginner Python and ML content and fewer JavaScript videos. It still includes a little variety, so she can discover new topics.
6. Weeks later she mostly watches ML videos. Her feed follows that shift.

**Behind the scenes**

- SiphonX regularly trains a new model using everyone's recent activity.
- The new model is tested against the current one. It replaces the current model **only if it scores better** and still meets the speed requirement. Otherwise the current model stays.
- If a promoted model causes problems, SiphonX can **roll back** to the previous one.

**Basic rules**

- Don't keep showing videos the user has already completed.
- If the recommendation part fails, show the starter feed (popular content) instead of an error.
- The same event received twice must not be counted twice.

---

## 7. Product Boundaries

**Version 1 will:**

- Store content details (title, topic, tags, length, level) and simulate playback
- Support user sign-up, profiles and a personal feed
- Record watch, skip, like, save and follow-topic events
- Use simulated users to generate activity
- Train, test and safely promote recommendation models
- Run on a single machine (Docker) for development and demos

**Version 1 will not:**

- Host or stream real video files
- Have a mobile app
- Support social features (comments, following other users, sharing)
- Handle payments, subscriptions or ads
- Serve large numbers of real users in production
- Support multiple languages

---

## 8. Success Criteria

| Area | What success looks like | How we'll check | First target (may change) |
|---|---|---|---|
| **Relevance** | Recommendations match what users actually engage with | Offline tests on held-back user activity (Recall@10, NDCG@10) | Better than a simple "most popular" feed |
| **Personalization** | Different users get different feeds | Compare feeds of users with different interests | Feeds overlap clearly less than a popularity feed |
| **Adapts to change** | When a user's interests shift, their feed follows | Simulated user who switches topics | Feed shifts within a set number of interactions (TBD) |
| **Speed** | Feeds load quickly | Measure response time | 95% of feed requests under **200 ms** |
| **Reliability** | No events lost or counted twice | Send duplicate and failed events on purpose | 0 duplicates stored |
| **Safe updates** | Only better models go live | Check the promotion log | Every promoted model passed evaluation, and rollback works |

**Simple meaning of the metrics**

- **Recall@10:** of the videos a user really engaged with, how many appeared in their top 10 recommendations.
- **NDCG@10:** like Recall@10, but gives more credit when the best videos are near the **top** of the list.

---

## Glossary

| Term | Simple meaning |
|---|---|
| Event | A saved record of one user action (watch, skip, like…) |
| Feed | The ordered list of videos shown to a user |
| Model | The part that learns from past activity and scores which videos a user will probably like |
| Promotion | Replacing the model in use with a newer, better one |
| Rollback | Going back to the previous model |
| Cold start | When there is no history yet (new user or new video) |
| Baseline | A simple method (like "most popular") that every better method must beat |

---

## Open Questions

- Exact thresholds for watch, complete and skip (Section 5)
- Where the first content catalogue comes from (a public dataset, or hand-made sample data?)
- How many simulated users and videos to start with
- How often a new model should be trained (daily? after every N events?)
- How many interactions it should take for a feed to "follow" a change in interest
