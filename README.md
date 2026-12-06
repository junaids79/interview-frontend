# AI Interview Pro

AI Interview Pro is a full-stack practice app for junior developers. Practice aloud, record a video locally, or complete a written mock interview. Review rubric evidence, saved reports, and progress across attempts.

[Watch the original walkthrough](docs/demo-walkthrough.mp4) · [Run locally](#run-locally) · [Feedback evaluation](docs/feedback-evaluation.md) · [Backend repository](https://github.com/junaids79/interview-backend)

## Architecture

```mermaid
flowchart LR
    Client["React and Vite<br/>Voice, camera, written interviews"]
    API["Express API<br/>Cookie sessions, quotas and validation"]
    DB[("MongoDB<br/>Users, sessions, rate limits, answers, reports")]
    AI["Groq or Claude<br/>Structured rubric feedback"]

    Client <-->|Same-origin API requests| API
    API <-->|Owner-scoped reads and writes| DB
    API <-->|Question, rubric and answer text| AI
```

Voice Practice loads a question from the API and lets the user record or type a transcript. Express requests rubric feedback and saves the validated report with a score scaled to 10. Camera Practice keeps recordings in the browser and sends only text when the user requests feedback. Written mock interviews use autosave, revision checks, and original-versus-retry comparisons. Existing voice reports are identified as legacy scores.

## What to try

1. Create an account and open **Voice Practice**. Choose a question, record or type an answer, then analyze it. Open the saved report in **My Reports**.
2. Start a **Mock Interview** with at least two questions. Answer the first, save a draft for the second, and refresh. Complete the interview and compare feedback on an original answer and a retry.
3. Record and replay a short clip in **Camera Practice**. Edit the transcript and request feedback. The clip stays in the browser.
4. Open **My Reports → Progress** and **Interview History** to see saved results by topic and attempt.

## Run locally

Use Node.js 24 and MongoDB. Use matching frontend and backend checkouts.

1. In the backend repository, set `MONGO_URI`, `JWT_SECRET` and `GROQ_API_KEY` in an ignored `.env` file. Use a random JWT secret of at least 32 bytes. The Groq key is optional for browsing and written practice without feedback.
2. Run `npm ci` and `npm run dev` in the backend repository. The API defaults to port 5000.
3. Run `npm ci` and `npm run dev` in the frontend repository. Vite forwards `/api` to the backend on port 5000. If the backend runs at another address, set `API_PROXY_TARGET` before starting Vite.

[Open Mock Interview locally](http://localhost:5173/#interview)

## Verification

Frontend CI runs `npm ci`, `npm audit --omit=dev`, `npm run lint`, `npm test`, and `npm run build`. The frontend tests cover browser draft recovery, autosave, and speech restart. The backend CI starts MongoDB and runs authentication, quota, report, pagination, and interview integration tests with mocked AI responses.

## Deploy the demo

1. Deploy the backend to Render using Node.js 24, `npm ci` to build, and `npm start` to start. Configure `MONGO_URI`, `JWT_SECRET`, and a provider key. Set the health check path to `/api/health`. [Render Express deployment](https://render.com/docs/deploy-node-express-app)
2. Point the `/api` rewrite in `vercel.json` at the Render service. Deploy the frontend to Vercel using `npm run build` and output directory `dist`. Browser requests use the same-origin rewrite so the session cookie works. [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite)
3. Set the backend `FRONTEND_ORIGINS` to the frontend origins if they differ from the default production URL. Deploy both repositories together. Existing sessions from the token-based release require signing in again.
4. Verify the health check, sign in, complete a voice report, and open it from **My Reports**.
