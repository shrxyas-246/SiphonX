# Frontend — The SiphonX Website

> status: v1 done, on sample data · updated: 2026-12-24 · phase: 1
>
> **Live site:** https://shrxyas-246.github.io/SiphonX/ (choose "Continue as Asha")

This document explains what the website does, how it is built, **why** it is built that way, and what each choice costs us. It is part 1, "Frontend", of the [architecture](../phase-0-product-spec-and-system-design/02-architecture.md#41-frontend-presentation-layer).

---

## 1. Overview

The frontend is the part of SiphonX people see. It has two areas:

- **The app:** where learners find and watch videos.
- **The admin dashboard:** where we watch events come in and see how recommendations are made.

There is no backend yet. The website uses **sample data** and keeps everything in the visitor's own browser. The goal is a solid base to connect the real backend to later.

---

## 2. How it fits together

```mermaid
flowchart TD
    U["Visitor clicks, watches, likes"] --> P["Pages<br/>Discover, Watch, Library..."]
    P --> ST["Store<br/>who is signed in, likes, saves, history"]
    P --> EV["events.ts<br/>records every action"]
    P --> RE["recommendation.ts<br/>picks and orders videos"]
    ST --> RE
    MD["Sample data<br/>32 videos"] --> RE
    RE --> P
    ST --> BR[("Browser storage")]
    EV --> BR
    BR --> AD["Admin dashboard<br/>event stream"]
    EV -.->|"later"| API["Backend API"]
    RE -.->|"later"| API
```

Pages never fetch data by themselves. They ask one of the two **service files**. When the backend is ready, only those files change and the pages stay the same.

---

## 3. Architecture decisions

### At a glance

| # | We chose | Instead of | Main reason |
|---|---|---|---|
| 1 | React + Vite + TypeScript, one single-page app | Next.js, plain HTML | Simple to build and host, fits a very interactive app |
| 2 | Sample data behind service files | Waiting for the backend | We can build and test now, and swap later |
| 3 | One file for all event tracking | Tracking code in every button | One place to check, change and connect |
| 4 | A small recommender in the browser, for now | Fixed lists of videos | The feed reacts to you, so the idea can be tested |
| 5 | 3D scenes instead of video files | Stock videos | No hosting, no copyright problem, looks unique |
| 6 | 3D code downloaded only when needed | One big download | Pages open faster |
| 7 | Separate `/admin` area with no 3D | Mixing it into the app | Different job, different look, faster |
| 8 | GitHub Pages | A server | Free, and updates on every push |

### 1. One single-page app with React, Vite and TypeScript

- **Meaning:** the browser downloads the app once, then changes pages without reloading.
- **Why:** SiphonX is used, not just read. The player, likes and history must stay smooth while moving between pages. TypeScript catches wrong data shapes before the app runs.
- **What we give up:** search engines see little text, and the first visit downloads more than a plain page would.

### 2. Sample data behind service files

- **Why:** work on the frontend does not have to wait. Each sample video has the fields listed in the architecture doc: title, topic, difficulty, duration and tags.
- **What we give up:** the real API may differ a little, so the service files will need small changes.

### 3. One file for all event tracking

- **Why:** every page calls the same `track()` function. The rules for "watch", "skip" and "complete" live in one place, copied from the PRD.
- Events are collected and sent in **batches**, not one request per click.
- **What we give up:** if the browser crashes, events from the last 2 seconds can be lost.

### 4. A small recommender in the browser (temporary)

- **Meaning:** it follows the same two stages as the real design. First **retrieval** collects possible videos, then **ranking** scores and orders them.
- **Why:** liking a video really changes your feed, so the whole loop can be tried today.
- **Important:** the architecture doc says all recommendation logic belongs in the **backend**. This breaks that rule on purpose, for now. It moves out when the backend recommender is built. It is simple scoring, **not** a trained model.

### 5. 3D scenes instead of video files

- **Meaning:** each sample "video" is a small 3D scene drawn live, for example a planet, a circuit board or a city. Fifteen scenes make 32 videos by changing colours and details.
- **Why:** the PRD says version 1 does not host real video files. The scenes depend only on time, so play, pause, jump and speed all work like on a real video.
- **What we give up:** no sound, and more work for the visitor's device. See [section 6](#6-the-cost-of-3d-latency-trade-off).

### 6. 3D code downloaded only when needed

- **Why:** the 3D library is the biggest single part of the code. Search, Library, History and Admin should not pay for it.
- **How:** text and a still picture show first. The 3D version replaces the picture once it has arrived.

### 7. A separate admin area with no 3D

- **Why:** the admin pages are for reading numbers. They use a flat, dense layout with tables and charts.
- **What we give up:** `/admin` has no login check yet, so anyone with the link can open it. That is fine with sample data and must change before real data goes in.

### 8. GitHub Pages for hosting

- **Why:** it is free, and every push to `main` that changes `frontend/` updates the site by itself.
- **What we give up:** it only serves files. It cannot run the backend, which will need its own host.

---

## 4. Pages and features

### App pages

**Sign in** (`/login`)
- Continue as a demo learner (Asha or Rahul), or create a demo account. No password.
- New accounts choose at least two topics. This solves the **cold start**: we know something about you before you watch anything.
- 3D: videos swirling into one point, which is the idea behind the name SiphonX.

**Discover** (`/`)
- The home page. A large featured area, then rows: Recommended for you, Continue watching, Trending now, Because you liked..., Recently added, Explore categories.
- The feed is built when you open the page, so videos do not jump around while you browse.
- 3D: a curved wall of screens. Drag it, use the arrows, or click a side screen. The middle one plays live.

**Explore** (`/explore`)
- Recommended categories, category filter, sort by trending, latest or most popular, and Load more.
- 3D: cards lean toward the mouse and play a preview when you rest on them.

**Search** (`/search`)
- Suggestions while typing, recent searches, filters for category, level and length, and sorting.

**Watch** (`/watch/:id`)
- Player with play, jump, speed, next, full screen and keyboard keys. Like, dislike, save, share.
- Next video, related videos and recommendations at the side. The next video can start by itself.
- Remembers where you stopped.
- 3D: the video's colours light up the page. **Cinema** puts you in a 3D theatre lit by the film.

**My library** (`/library`)
- Watchlist (saved, not finished yet), Liked and All saved. Filter, sort, remove, and undo.
- 3D: each shelf is a fanned stack of covers. This uses plain page styling, not the 3D library.

**History** (`/history`)
- Grouped by day, with progress. Continue, search, remove one, or clear all, with undo.

**Profile** (`/profile`)
- Your numbers, your interests, and a map of your taste.
- 3D: topics circle around you. Bigger and closer means more of it in your feed.

**Settings** (`/settings`)
- Dark or light theme, **3D effects on or off**, autoplay, hover preview, notifications, and whether your activity is used for recommendations.

### Admin pages

| Page | What it shows |
|---|---|
| **Overview** `/admin` | Users, events, watch time, engagement by category, most recommended videos |
| **Event stream** `/admin/events` | Events arriving live. Pause, filter, search by user, export. **Your own clicks show up here** |
| **Retrieval** `/admin/retrieval` | Stage 1: which videos were picked as candidates, and from which source |
| **Ranking** `/admin/ranking` | Stage 2: the final order, and why each video got its score |
| **User insights** `/admin/users` | One user's activity, favourite topics and history |
| **Model evaluation** `/admin/evaluation` | Compares model versions and checks whether a new one may go live |

Only your own session is real here. Everything else is simulated, and the pages say so.

---

## 5. Event tracking

```mermaid
sequenceDiagram
    actor U as Visitor
    participant P as Page
    participant E as events.ts
    participant S as Browser storage
    participant A as Admin event stream
    U->>P: Presses Like
    P->>E: track('like', video_102)
    E->>E: Adds ID, user and time
    E->>A: Shows it at once
    E->>S: Saves in a batch, every 2 seconds
    Note over E,S: Later the batch goes to POST /api/v1/interactions
```

| Event | Recorded when |
|---|---|
| `impression` | Half of a video card is on screen for 1 second |
| `click` | A video is opened |
| `play` | Playback starts |
| `watch_progress` | At 25%, 50% and 75%, on pause after at least 10 seconds, and on leaving. Never every second |
| `completion` | 90% was really watched. Jumping ahead does not count |
| `skip` | Left before 5 seconds of watching |
| `like`, `dislike`, `save`, `share` | The button is pressed |
| `search` | A search is run |

---

## 6. The cost of 3D (latency trade-off)

3D makes SiphonX feel special, but it is not free. **Latency** means waiting time, and there are three different kinds:

| Kind of waiting | Does 3D affect it? |
|---|---|
| **Feed response:** how fast the server answers (PRD target: under 200 ms) | **No.** 3D runs on the visitor's device, not on the server |
| **Page load:** how fast something useful shows up | **Yes,** more code has to be downloaded |
| **Smoothness:** how fast the device draws each picture | **Yes,** a smooth 60 pictures per second leaves only about 16 ms for each one |

### What it costs, measured

| Page | Code downloaded | Text visible | 3D visible |
|---|---|---|---|
| Discover, 3D on | 343 KB | 1.8 s | 6.4 s |
| Discover, 3D off | 180 KB | 1.8 s | none |
| Watch | 346 KB | 1.7 s | 6.4 s |
| Sign in | 337 KB | 1.6 s | 2.7 s |
| Explore | 177 KB | 1.7 s | on first hover |
| Admin event stream | 179 KB | 1.6 s | none |

*Times are for a first visit on slow mobile internet (1.6 Mbit/s with 150 ms delay), middle of 3 runs in a test browser. On home wifi, text and 3D both appeared after about 0.5 to 0.6 seconds.*

**In short: 3D adds about 163 KB of code, close to double.** On good internet nobody notices. On slow mobile internet the text still comes quickly, but the 3D part arrives several seconds later.

### What we do about it

| Step | Effect |
|---|---|
| Download 3D code only on pages that need it | Explore went from 337 KB to 177 KB, and its text shows about 1 second sooner on slow internet |
| Show text and a still picture first | The page is usable before the 3D arrives |
| Play only one screen of the wall live | The other screens are plain pictures |
| Stop drawing when hidden or scrolled away | Saves battery |
| Limit the drawing size | Very sharp screens do not multiply the work |
| Share one preview for all cards | Hovering over 30 cards does not start 30 scenes |
| Switch in Settings, and respect the device's "reduce motion" setting | Slower devices can turn it off |
| No 3D in Admin | Numbers load fast |

### What is still not solved

- **Smoothness is not measured yet** on low-cost laptops and phones. This is the biggest open risk of using 3D.
- **Pictures now cost more than 3D code.** Discover downloads about 1 MB of thumbnails, because they are larger than the cards showing them. Smaller versions are the easiest next gain.
- **Battery and heat** are higher on Discover and Watch than on a normal page.

### Why we accept it

Discover and Watch are the pages that make people remember SiphonX, so that is where the cost goes. Everywhere else stays light. Real videos will replace the scenes in the player later. If the measurements on phones are bad, the plan is to keep 3D for computers and show still pictures on phones.

---

## 7. What is real and what is not

| Real | Not real yet |
|---|---|
| Every page and button | Videos (3D scenes, no sound) |
| Event recording and its rules | Accounts (demo only, no passwords) |
| Likes, saves, history, search | Data on other users (simulated) |
| Feed that reacts to your actions | The recommender (simple scoring, not a trained model) |
| Two stages: retrieval, then ranking | Model scores and test results (sample numbers) |

Data stays in one browser. Another device, or clearing the browser, starts fresh.

---

## 8. Run it and publish it

```bash
cd frontend
npm install
npm run dev
```

Needs Node.js 22.12 or newer. Opens at http://localhost:5173.

**Publishing is automatic.** Pushing a change in `frontend/` to `main` runs [`deploy-frontend.yml`](../../.github/workflows/deploy-frontend.yml), which builds the site and puts it live.

---

## 9. What the backend needs to provide

| The frontend needs | Planned endpoint | Replaces today |
|---|---|---|
| A ranked feed for one user | `GET /api/v1/recommendations` | `services/recommendation.ts` |
| A place to send events | `POST /api/v1/interactions` | `mockTransport` in `services/events.ts` |
| Video details, categories, search | Content API, to be designed | `data/mockVideos.ts` |
| Sign-up, sign-in, profile, saved lists | User API, to be designed | `store/userStore.ts` |

The first two are already named in the architecture doc. The other two belong in the [API spec](../phase-0-product-spec-and-system-design/04-api-spec.md).

---

## 10. Open questions

- The PRD does not list **dislike**, **share** or **search** as interactions, but the frontend records them. Add them to the PRD, or remove them here?
- The PRD lists **follow topic**. Today it exists only as "Manage interests" and sends no event. Should it?
- Who may open `/admin` once the data is real?
- How smooth is 3D on a low-cost phone, and should phones get still pictures by default?
