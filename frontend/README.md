# SiphonX frontend

The website for SiphonX: a video app that learns what each person likes, plus an admin dashboard to watch the recommendation system work.

**Live site:** https://shrxyas-246.github.io/SiphonX/

**Why it is built this way:** [Phase 1 frontend doc](../docs/phase-1-basic-application/01-frontend.md)

This is version 1. It runs on **mock data** in the browser, so you can try every page without a backend.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 and continue as Asha or Rahul (the two example learners from the PRD).

`npm run build` checks the types and makes the final files in `dist/`.

## Pages

| Page | Address | What is special |
|---|---|---|
| Sign in | `/login` | 3D swirl of videos pulled into one point |
| Discover | `/` | Curved 3D wall of screens. Drag it, use the arrows, or click a side screen |
| Explore | `/explore` | Category tiles and cards that lean toward the mouse, live preview on hover |
| Search | `/search` | Suggestions, recent searches, filters and sorting |
| Watch | `/watch/:id` | Light from the video spills onto the page. **Cinema** opens a 3D theatre |
| My library | `/library` | Watchlist, liked and saved, as fanned 3D stacks |
| History | `/history` | Continue, remove, search, clear (with undo) |
| Profile | `/profile` | 3D map of your taste, manage interests |
| Settings | `/settings` | Theme, 3D effects on or off, playback, privacy |
| Admin | `/admin` | Overview, event stream, retrieval, ranking, user insights, model evaluation |

Player keys: `Space` play or pause, `←` `→` jump 10 seconds, `M` mute, `F` full screen, `C` cinema.

## Where things are

```
src/
  pages/            one file per page, admin pages in pages/admin/
  components/
    layout/         sidebar, top bar, search box, admin layout
    videos/         video card, row, grid, player, category tile
    dashboard/      admin cards, charts, tables
    ui/             buttons, menus, switches, dialogs
  three/            everything 3D
    scenes.ts       the 15 scenes that act as mock videos
    HeroWall.tsx    the curved wall on Discover
    cinema.ts       the theatre in Watch
    Vortex.tsx      the sign-in swirl
  services/
    events.ts       all event tracking, and the rules for watch, skip and complete
    recommendation.ts   stand-in for the recommendation engine
  store/userStore.ts    signed-in user, likes, saves, history, settings
  data/             mock videos and simulated admin numbers
```

## How event tracking works

Pages never talk to an API. They call one function:

```ts
track('like', { content_id: 'video_102', surface: 'watch' })
```

`services/events.ts` adds the ID, user and time, keeps the event in the browser, and sends events in batches. Open **Admin → Event stream** to see your own clicks arrive.

The rules come from section 5 of the PRD and live in `RULES`:

- a video counts as **shown** after 1 second with half of it on screen
- **skip** means leaving before 5 seconds
- **complete** means really watching 90% (jumping ahead does not count)
- watch progress is sent at 25%, 50% and 75%, when you pause after 10 seconds or more, and when you leave. Never every second

## What's real and what isn't

**Real:** every button, the event tracking, search, history, the two-stage recommender (retrieve, then rank) that reacts to what you do.

**Not real yet:** the videos are 3D scenes drawn live and have no sound. Accounts are demo accounts. The recommender is a weighted sum, not a trained model. All admin numbers are simulated, except the events from your own session.

## Connecting the backend later

1. In `services/events.ts`, replace `mockTransport` with a call to `POST /api/v1/interactions`.
2. In `services/recommendation.ts`, replace `recommend()` with `GET /api/v1/recommendations`.
3. Replace `data/mockVideos.ts` with the content API, and `ScenePlayer` with a normal `<video>` player.
