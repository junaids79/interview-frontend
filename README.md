# AI Interview Pro

AI Interview Pro is a full-stack practice app for junior developers. Candidates choose a topic, difficulty, and interview length, resume a saved draft after refreshing, and compare their original answer with a retry using rubric-based feedback.

[Watch the captioned walkthrough](docs/demo-walkthrough.mp4) · [Run locally](#run-locally) · [Read the feedback evaluation](docs/feedback-evaluation.md) · [Browse the backend](https://github.com/junaids79/interview-backend)

## Architecture

```mermaid
flowchart LR
    Client["React and Vite<br/>Interview, comparison, reports"]
    API["Express API<br/>JWT auth and ownership checks"]
    DB[("MongoDB<br/>Users, interview sessions, reports")]
    Groq["Groq<br/>Structured rubric feedback"]

    Client <-->|Drafts, answers, reports| API
    API <-->|Owner-scoped reads and writes| DB
    API <-->|Question, rubric, selected answer| Groq
```

The client handles the practice workflow and draft recovery. Express owns authentication, persistence, and scoring requests. Groq supplies feedback for a submitted answer on demand. The API checks scores and quotes before saving the feedback.

## What to try

1. Create a test account, open **Mock Interview**, and choose an interview with at least two questions.
2. Answer question one. Type part of question two and wait for **Draft saved**. Refresh the page to see the question and draft restored.
3. Finish the interview and choose **Get AI feedback**. Open **Rubric evidence** to see why each score was assigned.
4. Choose **Retry this question**, submit a revised answer, and request feedback again. Compare both attempts and refresh to confirm the comparison persists.
5. Open **My Reports → Progress** to see completed interviews, practice by topic, and retry comparisons. **Interview History** opens a past session and its saved questions.

The walkthrough uses a sample account and replays Groq feedback generated for those same synthetic answers.

## Engineering decisions

| Problem | Approach |
| --- | --- |
| A refresh interrupts a draft save | MongoDB stores confirmed drafts. A session-scoped browser copy protects recent edits while a request is pending. |
| Two tabs edit the same interview | The API checks the saved revision before accepting edits. Stale writes return the current session so the UI can recover. |
| Requests repeat after a lost response | Submitting the same answer again returns the existing result. Report and feedback writes are also protected against duplicate work. |
| Reports or answers belong to another account | The API derives the owner from the authenticated identity and includes that owner in database queries. |
| A model quotes text the candidate never wrote | The API checks each quote against the submitted answer before storing the result. Both attempts use the same rubric. |

## Run locally

Use Node.js 24 and a MongoDB connection. The frontend and backend are separate repositories, so use matching checkouts.

In the backend folder, install dependencies and add the following to `.env` using your own values.

```dotenv
MONGO_URI=mongodb://127.0.0.1:27017/interview_pro
JWT_SECRET=replace_with_your_random_secret
GROQ_API_KEY=replace_with_your_groq_key
```

```sh
npm ci
npm run dev
```

The Express API listens on port 5000 by default. The Groq key enables scoring and stays in the backend environment.

Open a second terminal in the frontend folder.

```sh
npm ci
npm run dev
```

Open [Mock Interview locally](http://localhost:5173/#interview) and sign in. To use an API on a different host, set `VITE_API_BASE_URL` to its URL ending in `/api` before building the frontend.

## Verification

The [frontend CI workflow](.github/workflows/ci.yml) runs `npm ci`, `npm run lint`, and `npm run build` on pull requests and pushes to `main` and `portfolio-release`. Run the same commands from the frontend folder to verify a local checkout.

The backend repository runs `npm test` against a temporary MongoDB instance in GitHub Actions. The integration tests cover account isolation, draft recovery, repeated submissions, history pagination, feedback validation, provider rate limits, and text-only video feedback. Run `npm test` from the backend folder with a local MongoDB server to reproduce the tests.

## Deploy the demo

1. Deploy the matching backend checkout to Render using Node.js 24, `npm ci` as the build command, and `npm start` as the start command. Set the health check path to `/api/health` and add `MONGO_URI`, `JWT_SECRET`, and `GROQ_API_KEY` in the Render service environment. [Render Express deployment](https://render.com/docs/deploy-node-express-app)
2. Deploy the matching frontend checkout to Vercel with `npm run build` and output directory `dist`. Set `VITE_API_BASE_URL` to the Render HTTPS URL ending in `/api`, then build again after changing it. [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite)
3. Verify that `GET /api/health` returns `200` and `GET /api/interviews` returns `401` when signed out. Use a sample account on the public frontend to save and reopen a draft, compare a scored retry, and open the completed session from My Reports. Record a short video, play it back, and request feedback on its transcript.
