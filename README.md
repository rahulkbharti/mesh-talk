# MeshTalk

[![CI](https://github.com/rahulkbharti/mesh-talk/actions/workflows/ci.yml/badge.svg)](https://github.com/rahulkbharti/mesh-talk/actions/workflows/ci.yml)

Meet new people who share your interests and make friends over one-to-one **video or text chat**.

**Live demo:** https://rahulkbharti.github.io/mesh-talk/ (the free backend sleeps when idle, so the first connection can take up to a minute)

![MeshTalk demo: two people who both like music get matched and chat in text mode](./assets/demo.gif)

- **Interest matching with fallback.** You are paired with whoever shares the most interests. Spelling variants and common synonyms count as the same interest ("K-Pop" = "kpop", "movies" = "films"). If nobody matches within a few seconds (`INTEREST_WAIT_MS`), you are paired with anyone, so nobody waits forever. After a chat ends, the same two people are only paired again if nobody else is around (`REMATCH_COOLDOWN_MS`).
- **Video or text mode.** Text mode needs no camera.
- **Peer-to-peer.** Video, audio and chat messages go directly between browsers over WebRTC. The server only does matchmaking and signaling.
- **Safety basics.** 18+ confirmation, a report button (ends the chat, blocks the pair, auto-bans after repeated reports from different people), rate limits, and per-IP connection caps.
- **Quality of life.** Typing indicator, `Esc` for the next person, interests and mode remembered between visits, installable PWA.

## How it works

```mermaid
sequenceDiagram
    participant A as Browser A
    participant S as Server (Express + Socket.IO)
    participant B as Browser B
    A->>S: find(interests)
    B->>S: find(interests)
    S->>S: matchmaker pairs A and B
    S-->>A: matched (role: caller, ICE servers)
    S-->>B: matched (role: callee, ICE servers)
    A->>S: signal (SDP offer, ICE candidates)
    S->>B: relay signal
    B->>S: signal (SDP answer, ICE candidates)
    S->>A: relay signal
    A<<->>B: WebRTC peer-to-peer: video, audio, chat (data channel)
```

The server never sees the video, audio or messages. It only introduces the two browsers and relays the WebRTC handshake. When a direct connection is blocked by a strict NAT or firewall, the call goes through a TURN relay.

## Tech stack

| Part     | Stack                                                                   |
| -------- | ----------------------------------------------------------------------- |
| Frontend | React 19, Vite, MUI, Redux Toolkit, Socket.IO client, WebRTC             |
| Backend  | Node.js 22.18+ (TypeScript, run natively), Express, Socket.IO           |

```
backend/
  src/server.ts       entry: config, graceful shutdown
  src/app.ts          HTTP routes + Socket.IO protocol
  src/matchmaker.ts   queue + pairing rules (pure, unit tested)
  src/moderation.ts   reports and temporary bans (hashed IPs)
  src/iceServers.ts   STUN/TURN config (Cloudflare, coturn, static)
  test/               unit + Socket.IO integration tests
frontend/app/
  hooks/useWebRTC.jsx      matchmaking + peer connection state machine
  hooks/useMediaDevice.jsx camera/mic with friendly errors
  pages/ConnectionPage.jsx the chat screen
```

## Local development

Requires Node.js **22.18 or newer** (the backend runs TypeScript directly).

```bash
# backend: http://localhost:3000
cd backend
npm install
npm run dev          # restarts on change
npm test             # unit + integration tests
npm run typecheck

# frontend: http://localhost:5173/mesh-talk/
cd frontend
npm install
npm run dev
npm run lint
```

The frontend reads the backend URL from `VITE_BACKEND` (`frontend/.env.development` points at `http://localhost:3000`). To test a match locally, open the app in two browser windows (or one normal and one private window).

## Configuration

All backend settings are environment variables. They are documented in [`backend/.env.example`](backend/.env.example). The ones that matter in production:

| Variable                     | Why                                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------------------- |
| `CORS_ORIGINS`               | Your frontend origin, e.g. `https://rahulkbharti.github.io`                                   |
| `TRUST_PROXY`                | `true` behind Render/Fly/Nginx so bans and limits see real client IPs                        |
| `IP_HASH_SALT`               | Keeps bans stable across restarts                                                            |
| `CLOUDFLARE_TURN_KEY_ID` / `CLOUDFLARE_TURN_API_TOKEN` (or `TURN_URLS` + `TURN_SECRET`) | **TURN relay.** Without it, roughly 10-25% of calls (more on mobile data) cannot connect. |

Frontend: `VITE_BACKEND` (required), plus optional `VITE_CONTACT_EMAIL` and `VITE_FEEDBACK_URL` (see `frontend/.env.example`).

## Deployment

- **Frontend:** pushed to GitHub Pages by `.github/workflows/deploy.yml` on every push to `main`.
- **Backend:** any Node host. Build command `npm ci && npm run build`, start command `npm start` (runs `dist/server.js`). Health check: `GET /healthz`.
- **CI:** `.github/workflows/ci.yml` typechecks, tests and builds the backend, and lints and builds the frontend on every push and PR.

Free hosting tiers sleep when idle, so the first visitor waits 20-50 seconds. The landing page pings `/api/stats` to start waking the server early, but an always-on instance gives a much better first impression.

### Scaling note

Matchmaking, bans and rate limits live in one process's memory. That handles a few thousand concurrent users on one instance. Running more than one instance needs Redis (Socket.IO Redis adapter plus a shared queue and ban store).

## Socket protocol

| Client → server       | Server → client                                                            |
| --------------------- | -------------------------------------------------------------------------- |
| `find(profile)`       | `searching`, `matched {role, partner, commonInterests, iceServers}`        |
| `cancel`, `leave`     | `partner-left {reason}`                                                    |
| `signal {type, data}` | `signal {type, data}` (relayed to your partner only)                       |
| `report {reason}`     | `reported`, `banned {until}`, `stats {online, searching, chatting}`        |

## License

MIT
