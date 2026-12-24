# Phase 1 — Basic Application

> status: in progress · updated: 2026-12-24
>
> **Frontend: done, on sample data.** Backend: not started.
>
> **Live site:** https://shrxyas-246.github.io/SiphonX/

## Objective

Build the first working version of SiphonX that a person can open and use: sign in, browse videos, watch, like, save.

The frontend comes first. It runs on sample data, so every page and every event can be tried before the backend exists.

## Deliverables

- [x] [Frontend](01-frontend.md): all pages, event tracking, admin dashboard, live site
- [ ] User sign-up and profiles (backend)
- [ ] Content catalogue, categories and tags (backend)
- [ ] Basic APIs and database

## Problem statement

The [PRD](../phase-0-product-spec-and-system-design/01-prd.md) and [architecture](../phase-0-product-spec-and-system-design/02-architecture.md) describe SiphonX on paper. Without a screen, it is hard to tell what data the backend must send, or whether the events we plan to collect make sense. Building the frontend first answers both.

## Concepts used

| Concept | Simple meaning |
|---|---|
| Component | A reusable piece of the page, like a video card |
| Route | An address in the app, like `/explore`, linked to one page |
| State | What the app remembers: who is signed in, what they liked |
| Mock data | Made-up data that has the same shape as the real data will have |
| Event | A small record of one action, like "user 1 liked video 102" |
| Lazy loading | Downloading a part of the app only when it is needed |

## Input, processing, output

| Step | In this phase |
|---|---|
| **Input** | 32 sample videos, 2 demo learners from the PRD, and whatever the visitor clicks |
| **Processing** | Record events, update likes, saves and history, score and order videos |
| **Output** | A personal feed, a watchable player, and an admin view of what happened |

## Files

Everything is in [`frontend/`](../../frontend). The [frontend README](../../frontend/README.md) says how to run it and what each folder is for.

## Tests

Checked by driving the built site in a real browser. All 25 checks passed: sign-in and sign-up, dragging the 3D wall, player and keyboard keys, library and history with undo, search, filters, theme, 3D switched off, live event stream, and ranking for another user. Phone, tablet and desktop widths were checked by eye.

These checks are not saved in the repo yet, so they do not run by themselves.

## Failure scenarios

| If this happens | The app does this |
|---|---|
| The device cannot show 3D | Shows normal pictures instead |
| The 3D code is slow to arrive | Text and a still picture show first, 3D replaces it when ready |
| Browser storage is blocked | Keeps working, but forgets everything when the tab closes |
| A video link is wrong | Says the video is not in the catalogue and links to Explore |
| A search finds nothing | Says so and suggests broader words |

## Results

- 9 user pages and 6 admin pages, live
- 11 event types are recorded, using the PRD's rules for watch, skip and complete
- The trade-off of using 3D is measured and written down in [section 6 of the frontend doc](01-frontend.md#6-the-cost-of-3d-latency-trade-off)

## What the next step enables

The frontend now shows exactly what the backend has to provide. The list is in [section 9 of the frontend doc](01-frontend.md#9-what-the-backend-needs-to-provide).
