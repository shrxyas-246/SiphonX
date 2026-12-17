# Architecture — How SiphonX Is Built

> status: draft v0.1 · updated: 2026-12-17 · phase: 0

The [PRD](01-prd.md) explains **what** SiphonX does and **why**.
This document explains **how** it is built: the main parts, what each part does, how data moves between them, and how recommendations get better over time.

The database tables are covered in [03-database-design.md](03-database-design.md) and the API endpoints in [04-api-spec.md](04-api-spec.md).

> **Important:** this is the *target* design. Not everything is built on day one. Each part is added in the phase where it is needed (see [Section 11](#11-how-the-system-grows-scalability-strategy)). Nothing gets added just because it appears in a diagram.

---

## 1. Architecture Overview

SiphonX is really **two systems that work together**:

1. **The online system (fast path).** When a user opens the app, it builds their personal feed in a fraction of a second.
2. **The offline system (learning path).** In the background, it studies past user activity, trains new recommendation models, tests them, and hands the better ones to the online system.

User actions connect the two. Every watch, skip, like or save is recorded, it teaches the offline system something, and that makes the next feed better. This is called the **feedback loop**.

```mermaid
flowchart LR
    A["User opens app"] --> B["Online system<br/>builds the feed"]
    B --> C["User watches, skips,<br/>likes, saves"]
    C --> D["Events recorded"]
    D --> E["Offline system<br/>learns + trains better model"]
    E -->|"better model"| B
```

---

## 2. Architecture Goals

| Goal | What it means in simple words |
|---|---|
| **Fast** | A feed should load in under 200 ms for most requests (from the PRD). |
| **Modular** | Each part has one clear job, so it can be changed or replaced without breaking the rest. |
| **Reliable** | If one part fails, the app should still work, maybe with a simpler feed, rather than crash. |
| **Safe to improve** | A new model only goes live if it is clearly better. A bad model can be rolled back. |
| **Grows step by step** | Start simple (one app + one database). Add tools like Kafka only when they are really needed. |
| **Easy to understand** | Someone new should be able to read this doc and follow the whole system. |

---

## 3. High-Level Architecture

The diagram shows the **10 parts** of SiphonX and how they connect. These are *logical* parts (separate responsibilities), not necessarily separate servers. In the early phases most of them live inside one backend application.

```mermaid
flowchart TB
    subgraph ONLINE["Online path: fast, user is waiting"]
        UI["1. Frontend<br/>feed · search · player"]
        API["2. Backend API<br/>FastAPI modular monolith"]
        TRK["4. Interaction tracking<br/>watch · skip · like · save"]
        REC["7. Recommendation serving<br/>candidates → rank → filter → feed"]
    end

    subgraph PIPE["Event and feature pipeline"]
        BUS[["5. Event processing<br/>Kafka / Redpanda"]]
        FEAT["6. Feature engineering<br/>online + batch features"]
    end

    subgraph OFFLINE["Offline path: background learning"]
        ING["3. Content ingestion<br/>collect · clean · embed"]
        TRAIN["8. ML training and evaluation"]
        REG["9. Model management<br/>MLflow registry"]
    end

    subgraph STORE["Storage"]
        PG[("PostgreSQL<br/>source of truth")]
        RD[("Redis<br/>cache + online features")]
        QD[("Qdrant<br/>content vectors")]
    end

    MON["10. Monitoring<br/>metrics · logs · dashboards"]

    UI -->|"HTTP requests"| API
    API -->|"feed request"| REC
    API --> TRK
    TRK -->|"save record"| PG
    TRK -->|"publish event"| BUS
    BUS --> FEAT
    FEAT -->|"fresh features"| RD
    FEAT -->|"historical features"| PG
    ING -->|"content details"| PG
    ING -->|"embeddings"| QD
    REC -->|"read features"| RD
    REC -->|"similar content"| QD
    REC -->|"catalogue"| PG
    PG -->|"training data"| TRAIN
    TRAIN -->|"new model version"| REG
    REG -->|"approved model only"| REC
    MON -.->|"watches all parts"| API
```

*Source: [`diagrams/high-level-architecture.mmd`](diagrams/high-level-architecture.mmd)*

---

## 4. Component Responsibilities

Each part is described the same way: **what it is**, **why we need it** and an **example**. [Section 11](#11-how-the-system-grows-scalability-strategy) shows in which phase each part gets built.

### 4.1 Frontend (presentation layer)

- **What it is:** the screens the user sees: login/sign-up, home feed, search, video player, profile, and the like / skip / save / follow buttons.
- **Why we need it:** it is how people use SiphonX.
- **Example:** the home screen calls `GET /api/v1/recommendations`, gets a list of videos back and shows them.
- **Rule:** the frontend does **not** know how recommendations are made. It only asks for a feed, shows it and reports what the user does. All recommendation logic stays in the backend.

### 4.2 Backend API (application layer)

- **What it is:** the central entry point, built with **Python + FastAPI**. It contains these modules:

  | Module | Job |
  |---|---|
  | Auth | Checks who the user is |
  | User service | Profiles and preferences |
  | Content service | Video details (title, topic, level, length) |
  | Interaction service | Receives watch, skip, like, save events |
  | Recommendation API | Asks the recommendation engine for a feed |
  | Feed service | Prepares the final feed sent to the user |

- **Why we need it:** one controlled gate. The frontend never talks directly to the database, Kafka, Redis or the ML models.
- **Example:** `POST /api/v1/interactions` with `user_id`, `content_id`, `event_type`. The backend checks the request, saves it, publishes an event and replies "accepted".
- **Design choice:** start as a **modular monolith**: one app, with code split cleanly into modules. Split into separate services only later, if there is a real reason (see [Section 12](#12-technology-choices-and-trade-offs)).

### 4.3 Content ingestion

- **What it is:** the part that builds and maintains the **content catalogue**.
- **Why we need it:** the system cannot recommend a video it doesn't know exists. Understanding content matters as much as understanding users.
- **Steps:** content source → collect → validate (required fields present?) → remove duplicates → pull out details (topic, level, tags) → save in PostgreSQL → create **embeddings**.
- **What is an embedding?** A list of numbers that captures the *meaning* of a title or description. Two videos about the same idea get similar numbers even when they use different words. For example, "Intro to Neural Nets" and "Deep Learning Basics" end up close together. Embeddings are stored in **Qdrant**.
- **Example content record:** `content_id`, `title`, `topic`, `difficulty`, `duration`, `content_type`, `tags`.

### 4.4 Interaction tracking

- **What it is:** records everything the user does: **shown (impression), watch, watch duration, complete, skip, like, save, follow topic** (and search, later).
- **Why we need it:** these events are the raw material the whole system learns from.
- **Example event:**

  ```json
  {
    "event_id": "6f1c…",
    "user_id": 101,
    "content_id": 85,
    "event_type": "watch",
    "watch_duration_sec": 420,
    "timestamp": "2026-12-17T10:42:00Z"
  }
  ```

- **Impression vs interaction:** an *impression* means "this video was shown". An *interaction* means "the user did something with it". We need both, to know what was shown and what happened next.
- **Careful:** not clicking a video does **not** always mean the user dislikes it. They may simply not have noticed it.

### 4.5 Event processing

- **What it is:** a system that passes events from the part that creates them to all the parts that need them, **without making the user wait**. We plan to use **Kafka** or **Redpanda** (a lighter Kafka-compatible option).
- **Three words to know:**
  - **Producer:** sends events (the backend).
  - **Topic:** a named channel of events, like `user_interactions`.
  - **Consumer:** reads events from a topic and does something with them (update features, count stats, build training data).
- **Why we need it:** after a "like", several things must happen, such as updating features, analytics and training data. If the API did all of that before replying, the user would wait. Instead the API publishes one event and replies at once. Each consumer handles the event in its own time.
- **Kafka is not the main database.** PostgreSQL is the source of truth. Kafka only moves events around.
- **When:** early phases save events straight to PostgreSQL. Kafka is added in **Phase 6**. See the diagram in [Section 7](#7-event-driven-architecture).

### 4.6 Feature engineering

- **What it is:** turns raw events into **features**: numbers that describe a user or a video in a way a model can use.
- **Why we need it:** raw data says *what happened* ("watched video 85 for 420 s"). Features say *what it means* ("this user likes deep learning").
- **Examples (illustrative numbers):**

  | Type | Example features |
  |---|---|
  | User | interest in Python 0.3, Deep Learning 0.9, GenAI 0.8 · average watch 420 s · skip rate 0.2 · preferred level |
  | Content | topic · difficulty · duration · tags · embedding · popularity · engagement rate |
  | User + content pair | topic match · difficulty match · watched before? |

- **Two kinds of features:**
  - **Online features:** fresh, from recent activity, needed instantly while building a feed. Kept in **Redis**.
  - **Offline (batch) features:** computed from longer history, such as the last 30 days, and used for training. Kept in **PostgreSQL** tables at first.
- See the data preparation pipeline in [Section 6](#6-online-vs-offline-processing).

### 4.7 Recommendation serving (the core of SiphonX)

- **What it is:** the engine that builds each user's feed in four steps: **candidate generation → ranking → filtering → feed generation**.
- **Why we need it:** this is the product. Everything else exists to feed it good data and good models.
- Explained step by step with a diagram in [Section 8](#8-recommendation-lifecycle).
- **Rule:** serving only *uses* an already-approved model. It never trains. Training is slow and happens in the background.

### 4.8 ML training and evaluation

- **What it is:** an offline pipeline that learns from past interactions:
  historical events → training dataset → clean data → prepare features → train model → evaluate → validate.
- **Why we need it:** user interests and content change, so models must be retrained to stay useful.
- **Methods, added gradually rather than all at once:** content-based → collaborative filtering → matrix factorization → learning-to-rank.
- **How we score a model:**

  | Metric | Simple meaning |
  |---|---|
  | Precision@K | Of the top K videos we recommended, how many were relevant |
  | Recall@K | Of all the relevant videos, how many made it into the top K |
  | NDCG@K | Are the best videos near the **top** of the list? |
  | Coverage | How much of the catalogue ever gets recommended |
  | Diversity | How varied the recommendations are |

- Training runs on a schedule or when enough new data has arrived. It **never** blocks user requests.

### 4.9 Model management

- **What it is:** a **model registry** (MLflow) that keeps track of every model version: its settings, scores, training data and files.
- **Why we need it:** to know exactly which model is live, why it was chosen, and to **go back** to an older one if something breaks.
- **Example:** V1 = popularity baseline, V2 = collaborative filtering, V3 = improved ranking. V2 may be live while V3 is still being tested.
- **Rule:** a trained model is **not** automatically live. It must pass evaluation first. See [Section 9](#9-model-training-and-promotion).

### 4.10 Monitoring and infrastructure

- **What it is:** tools that show whether everything is healthy, plus the tools that package and run the system.
- **What we watch:**

  | Area | What to watch |
  |---|---|
  | Backend | Response time, error rate |
  | Kafka | Consumer lag (how far behind consumers are), failed events |
  | PostgreSQL | Slow queries, open connections |
  | Redis | Cache hit rate, memory |
  | Recommendations | Ranking speed, feed quality |
  | ML | Model scores, drift (behaviour changing over time) |
  | Machine | CPU, RAM, disk, network |

- **Tools:** Prometheus (metrics), Grafana (dashboards), structured logs (debugging), Docker (packaging). Kubernetes only much later, if ever needed.

---

## 5. System Data Flow (end to end)

What happens from the moment a user opens the app until the system has learned from them:

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant UI as Frontend
    participant API as Backend API
    participant RD as Redis
    participant REC as Recommendation serving
    participant PG as PostgreSQL
    participant BUS as Event broker
    participant FEAT as Feature consumer
    participant ML as Training pipeline

    User->>UI: Opens the app
    UI->>API: GET /api/v1/recommendations
    API->>API: Check who the user is
    API->>RD: Get user features
    RD-->>API: Features (defaults for a new user)
    API->>REC: Build a feed for this user
    REC->>REC: Candidates, rank, filter
    REC-->>API: Ranked list of videos
    API-->>UI: Feed (videos + scores)
    UI-->>User: Shows the feed
    User->>UI: Watches, likes or skips
    UI->>API: POST /api/v1/interactions
    API->>PG: Save the interaction
    API->>BUS: Publish event
    API-->>UI: Accepted
    BUS->>FEAT: Deliver event
    FEAT->>RD: Update user features
    Note over PG,ML: Later, in the background
    PG->>ML: Past interactions become training data
    ML->>REC: Promote a better model (only if it passes checks)
```

*Source: [`diagrams/end-to-end-flow.mmd`](diagrams/end-to-end-flow.mmd)*

**The same flow in words:**

1. The user opens the app.
2. The frontend asks the backend for recommendations.
3. The backend checks who the user is.
4. It fetches the user's features from Redis. A brand-new user gets default "starter" features.
5. Candidate generation collects possible videos from several sources.
6. The ranking model scores each candidate for this user.
7. Filtering removes duplicates and videos already watched, unavailable or at the wrong level.
8. The feed service returns the final list.
9. The frontend shows the feed.
10. The user watches, likes, skips… and those actions, plus impressions, are recorded.
11. Events are published and picked up by consumers.
12. The user's features are updated for next time.
13. Past interactions become training data.
14. A new model is trained and tested. If it is better, it is promoted.
15. Serving uses the improved model, and the loop starts again.

---

## 6. Online vs Offline Processing

| | Online (fast path) | Offline (learning path) |
|---|---|---|
| **When it runs** | Every time a user asks for a feed | In the background, on a schedule |
| **Speed needed** | Milliseconds, because the user is waiting | Minutes or hours is fine |
| **Main jobs** | Fetch features, generate candidates, rank, filter, return feed | Compute batch features, build datasets, train, evaluate, promote |
| **Uses** | The current approved model | Historical data in PostgreSQL |
| **If it fails** | Fall back to a simpler feed | Keep using the current model |

```mermaid
flowchart LR
    subgraph ON["Online path: must be fast"]
        direction LR
        R1["Feed request"] --> R2["Get features<br/>Redis"] --> R3["Find candidates"] --> R4["Rank with<br/>current model"] --> R5["Filter"] --> R6["Return feed"]
    end
    subgraph OFF["Offline path: runs in the background"]
        direction LR
        O1["Past events<br/>PostgreSQL"] --> O2["Build training data"] --> O3["Train new model"] --> O4["Evaluate"] --> O5{"Better than<br/>current model?"}
        O5 -->|"yes"| O6["Promote in registry"]
        O5 -->|"no"| O7["Keep current model"]
    end
    R6 -.->|"user actions become events"| O1
    O6 -.->|"serving loads new model"| R4
```

*Source: [`diagrams/online-vs-offline.mmd`](diagrams/online-vs-offline.mmd)*

### Data preparation pipeline

This shows how raw activity becomes features the ranking step can use. It gives SiphonX both **recent intent** (what the user is into *right now*) and **long-term preference** (what they usually like).

```mermaid
flowchart TD
    A["Stream of new data and interactions"] --> B["Data Store"]
    B --> C["Online Feature Computation"]
    B --> D["Batch Feature Computation"]
    D --> E["Feature Store"]
    C --> F["Fresh online features"]
    E --> G["Historical features"]
    F --> H["Ranking Service"]
    G --> H
    H --> I["Re-ranked personalized feed"]
```

*Source: [`diagrams/data-preparation-pipeline.mmd`](diagrams/data-preparation-pipeline.mmd)*

| Part | What it does | Example (illustrative) |
|---|---|---|
| **Data Store** | Holds the **raw** events, not features yet | Watched a Python video for 10 min, liked an ML video, skipped a Java video |
| **Online Feature Computation** | Quickly updates features from **recent** activity | Recent Python watches = 3, latest topic = Python |
| **Batch Feature Computation** | Periodically processes **long history** (e.g. last 30 days) | Python videos watched = 45, average watch = 8 min |
| **Feature Store** | Keeps the processed features ready for ranking | user 101 → Python interest 0.9, ML interest 0.7 |
| **Ranking Service** | Uses both fresh and historical features to order videos | Builds the final personalized feed |

> Don't mix up the **Data Store** (raw events) with the **Feature Store** (processed features). Online features go straight to ranking. Batch features go through the Feature Store first.

---

## 7. Event-Driven Architecture

Instead of one part calling every other part directly, the backend **publishes an event** and any part that cares **subscribes** to it.

```mermaid
flowchart LR
    API["Producer<br/>Backend API"] -->|"publish"| T1[["user_interactions"]]
    API -->|"publish"| T2[["recommendation_impressions"]]
    ING["Producer<br/>Content ingestion"] -->|"publish"| T3[["content_events"]]
    TRN["Producer<br/>Training pipeline"] -->|"publish"| T4[["model_events"]]

    T1 --> C1["Feature consumer<br/>updates user features"]
    T1 --> C2["Analytics consumer<br/>counts views, skips, likes"]
    T1 --> C3["Dataset consumer<br/>stores training examples"]
    T2 --> C2
    T2 --> C3
    T3 --> C1
    T4 --> C4["Serving<br/>loads the approved model"]
```

*Source: [`diagrams/data-flow-architecture.mmd`](diagrams/data-flow-architecture.mmd). Topic and consumer names are proposals and may change.*

**Why this design helps:**

| Benefit | Simple meaning |
|---|---|
| No waiting | The API replies at once. The heavy work happens afterwards. |
| Buffering | If a consumer is slow or down, events wait in the topic instead of being lost. |
| Independent consumers | Adding a new consumer (e.g. analytics) doesn't change the API. |
| Replay | Old events can be re-processed, e.g. to rebuild features after a bug fix. |
| Scaling | More consumers can be added when traffic grows. |

**Reliability note:** an event must never be silently lost. Before Kafka, events are saved in PostgreSQL. With Kafka, we'll use an **outbox** approach: save the event in the database first, then publish it, and retry if publishing fails. Every event has a unique `event_id`, so a duplicate is ignored rather than counted twice.

---

## 8. Recommendation Lifecycle

How a single feed is built:

```mermaid
flowchart LR
    subgraph CG["A. Candidate generation"]
        S1["Content-based<br/>similar to what they liked"]
        S2["Collaborative<br/>liked by similar users"]
        S3["Popular / trending"]
        S4["Semantic search<br/>Qdrant embeddings"]
    end

    REQ["Feed request<br/>user 101"] --> S1 & S2 & S3 & S4
    S1 & S2 & S3 & S4 --> MERGE["Merge + remove duplicates<br/>a few hundred videos"]
    MERGE --> RANK["B. Ranking<br/>score every video for this user"]
    RANK --> FILT["C. Filtering<br/>drop watched, repeats, wrong level"]
    FILT --> FEED["D. Feed generation<br/>top N videos + scores"]
```

*Source: [`diagrams/recommendation-engine.mmd`](diagrams/recommendation-engine.mmd)*

**A. Candidate generation: find a shortlist.**
Scoring every video in a big catalogue for every request would be far too slow. So we first collect a few hundred *likely* videos from several sources:

| Source | Idea |
|---|---|
| Content-based | Videos similar to ones the user liked or watched |
| Collaborative filtering | Videos liked by users with similar taste |
| Popular / trending | What many people are watching now (also great for new users) |
| Semantic (Qdrant) | Videos whose *meaning* is close to the user's interests |

The lists overlap, so duplicates are removed.

**B. Ranking: put them in order.**
Each candidate gets a score for *this* user, based on user features, content features and how well they match:

`score(user, video) = f(user features, content features, user-video match)`

Example (illustrative): Transformers 0.95 · RAG 0.91 · Neural Networks 0.86 · Python Basics 0.40 · SQL 0.25.
We start with a simple baseline ranker and introduce ML ranking models later.

**C. Filtering: clean up the list.**
Remove videos that are already completed, duplicated, unavailable or at the wrong difficulty. Also avoid showing the same topic too many times in a row.

**D. Feed generation: send it back.**
Return the top videos with their details and scores to the backend, which sends them to the frontend.

---

## 9. Model Training and Promotion

We use the **champion / challenger** idea:

- **Champion:** the model currently live.
- **Challenger:** a newly trained model that wants to replace it.

The challenger only wins if it beats the champion on the agreed checks. A single good number is not enough.

```mermaid
flowchart TD
    NEW["New interaction data"] --> TRAIN["Train challenger model"]
    TRAIN --> LOG["Log settings + scores<br/>MLflow"]
    LOG --> CMP{"Challenger vs champion<br/>Recall@K · NDCG@K<br/>coverage · diversity · speed"}
    CMP -->|"passes all checks"| PROMOTE["Promote: challenger<br/>becomes champion"]
    CMP -->|"fails"| KEEP["Keep champion<br/>archive challenger"]
    PROMOTE --> SERVE["Serving loads<br/>new version"]
    SERVE --> WATCH{"Problems in<br/>production?"}
    WATCH -->|"yes"| ROLLBACK["Roll back to<br/>previous version"]
    WATCH -->|"no"| OK["Keep serving"]
```

*Source: [`diagrams/model-promotion.mmd`](diagrams/model-promotion.mmd)*

The registry records **every** version, so we always know which model is live, what data it was trained on, and how to go back.

---

## 10. Failure Handling

The rule: **degrade gracefully**. Give a simpler result instead of an error, never lose events, and never pretend something worked when it didn't.

| If this fails… | SiphonX should… |
|---|---|
| Redis | Read features from PostgreSQL, or use default features |
| Kafka | Keep events safely in PostgreSQL (outbox) and retry publishing later |
| Qdrant | Skip semantic search and use the other candidate sources |
| Ranking model | Use the baseline ranking (e.g. popularity) |
| New model performs badly | Keep the current champion model |
| Training job | Keep serving the current model; try again next run |
| PostgreSQL | Return a clear error. Don't pretend the request succeeded |

---

## 11. How the System Grows (Scalability Strategy)

The architecture above is the **destination**. We build it in steps, adding parts only when the phase needs them:

| Phases | What gets built | Architecture at this point |
|---|---|---|
| 0 | Documentation and design | Docs only |
| 1–3 | Backend, content catalogue, baseline recommender | FastAPI + PostgreSQL + simple recommender + frontend |
| 4–5 | Personalized feed, simulated users | + Redis caching, simulation |
| 6 | Event-driven processing | + Kafka / Redpanda, consumers |
| 7–9 | Feature engineering, advanced models, training pipeline | + online/batch features, Qdrant, MLflow, object storage |
| 10–12 | Evaluation, quality gate, serving, full feedback loop | + champion/challenger, promotion, rollback |
| 13–15 | Reliability, monitoring, performance, deployment | + Prometheus, Grafana, Docker Compose, load tests |

**Scaling up later:** run more API instances behind a load balancer, add more Kafka consumers, cache more in Redis, add database indexes and connection pooling, and score in batches. Split the monolith into services only when one part clearly needs to scale or deploy on its own.

---

## 12. Technology Choices and Trade-offs

All of these are **proposed** and will be confirmed during implementation (recorded as ADRs in [`decisions/`](decisions/README.md)).

| Technology | Role | Why | Alternatives considered | Phase |
|---|---|---|---|---|
| Python + FastAPI | Backend API | Simple, fast, great for ML-heavy projects, automatic API docs | Django, Flask, Go | 1 |
| PostgreSQL | Source of truth: users, content, interactions | Reliable, relational, handles our joins and history well | MySQL, MongoDB | 1 |
| Redis | Cache + online features | Very fast reads, so feeds load quickly | In-memory dict (not shared), Memcached | 4 |
| Kafka / Redpanda | Moving events between parts | Decouples parts, buffers events, allows replay | RabbitMQ, Redis Streams, plain DB polling | 6 |
| Qdrant | Vector search for similar content | Built for embeddings and similarity search | pgvector, FAISS | 7–8 |
| MLflow | Model tracking + registry | Tracks versions, scores, files; supports rollback | Weights & Biases, custom tables | 9 |
| Prometheus + Grafana | Metrics + dashboards | Standard, free, works well together | Cloud monitoring tools | 14 |
| Docker / Compose | Packaging and running everything | Same setup on any machine | Manual installs | 15 |

**Key decisions and why:**

| Decision | Reason |
|---|---|
| Modular monolith first | Easier to build, test, debug and deploy. Split later only with good reason |
| Serving separate from training | Users must never wait for training |
| Event-driven interaction processing | The API stays fast; heavy work happens afterwards |
| PostgreSQL as source of truth | One reliable place for the real records |
| Redis for online features and cache | Fewer database calls, lower latency |
| Qdrant for semantic search | Finds related content even when the words differ |
| Several candidate sources | Better coverage and relevance than any single method |
| Model registry + champion/challenger | Only better models go live, and rollback is always possible |

**Storage at a glance.** These three are **not** interchangeable:

| Store | Holds | Think of it as |
|---|---|---|
| PostgreSQL | Users, content, interactions, history | The official record book |
| Redis | Cached feeds, fresh features | A quick-access notepad |
| Qdrant | Content embeddings | A "find things with similar meaning" index |

---

## 13. Open Questions

- Kafka or Redpanda, and is a simpler queue enough for the first event-driven version?
- Qdrant or pgvector (vectors inside PostgreSQL) for semantic search?
- Where do the first embeddings come from (which model creates them)?
- How often should models be retrained: on a schedule, or after N new events?
- Exact promotion thresholds for the quality gate (how much better is "better"?)
- Should "search" be a tracked interaction? The PRD doesn't list it yet.
- When, if ever, should the monolith be split into separate services?
