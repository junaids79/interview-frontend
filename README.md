# AI Interview Analyzer

Practice a technical interview, revise an answer and see what changed. A React client and an Express API save drafts, manage private reports and compare attempts. AI feedback cites the candidate's own words.

[Live app](https://interview-frontend-wine.vercel.app/) · [API repository](https://github.com/junaids79/interview-backend) · [Original walkthrough](docs/demo-walkthrough.mp4) · [Feedback evaluation](docs/feedback-evaluation.md)

![Interview practice overview with voice, camera and written sessions](public/social-preview.png)

## Try the app

Open the [homepage](https://interview-frontend-wine.vercel.app/) and choose **View sample** to compare two React answers. The worked examples load without an account or API request. The page checks your session in the background.

1. Choose **Get started** to create an account or **Sign in** to continue. Selecting a practice card before signing in opens that mode after authentication.
2. Use **Start practicing** to find Voice Practice, Camera Practice and the full-stack mock interview. Camera playback stays in the browser. Browser speech recognition may use an online service.
3. Save a written answer and compare it with a retry. Live AI feedback needs a configured provider.
4. Choose **View my reports** for saved reports, PDF exports, interview history and progress. The logo and **Home** return to the same homepage without signing you out.
5. In [Progress](https://interview-frontend-wine.vercel.app/#interview-progress), switch between mock interviews and voice practice. Select a topic or mode bar to filter the last 5, 10 or 20 AI scores. Select a point or use the arrow keys to inspect a result and open the source report.

Activity bars count all saved voice reports or original answers in completed interviews. The line plots scored answers in order, with each score divided by its maximum before averaging. Legacy voice scores and unscored answers stay out of the trend. Retries are compared separately when the model and scoring rubric match.

The homepage uses a generated practice photo and a locally hosted [Inter font](public/inter-license.txt).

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

| Engineering decision | What to inspect |
| --- | --- |
| Recover drafts after a refresh and reject stale writes | [Browser draft cache](src/interviewDrafts.js) and [server revision checks](https://github.com/junaids79/interview-backend/blob/main/routes/interviews.js) |
| Keep private reports scoped to the signed-in user and page through older results | [Reports view](src/components/MyReports.jsx) and [API queries](https://github.com/junaids79/interview-backend/blob/main/routes/reports.js) |
| Limit each chart to the latest 20 scores per topic or mode without transferring transcripts | [Interactive charts](src/components/ProgressCharts.jsx) and [MongoDB aggregation](https://github.com/junaids79/interview-backend/blob/main/services/interviewProgress.js) |
| Record video locally and send only the question, practice mode and transcript for feedback | [Camera Practice](src/components/VideoAnalysis.jsx) and [browser tests](e2e/practice.spec.js) |
| Reject unsupported quotes and out-of-range scores before saving feedback | [Feedback validator](https://github.com/junaids79/interview-backend/blob/main/services/interviewFeedback.js) |

**Limits.** Camera Practice estimates pace and counts filler words from the transcript. It does not score posture or eye contact. AI review requires a configured provider and can fail. The [six-answer evaluation](docs/feedback-evaluation.md) includes a rejected result and explains how the validator changed.

## Run locally

Use Node.js 24 and MongoDB. Use matching frontend and backend checkouts.

1. Follow the [API setup](https://github.com/junaids79/interview-backend#readme). The API listens on port 5000 by default. Provider keys belong on the server. The written interview and camera replay work without one.
2. In this repository, run `npm ci` and `npm run dev`. Vite forwards `/api` to the API. If it runs elsewhere, set `API_PROXY_TARGET` before starting Vite.

[Open Mock Interview locally](http://localhost:5173/#interview)

## Verification

After installing dependencies, run the same application checks as [frontend CI](.github/workflows/ci.yml).

```sh
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Vitest covers draft recovery, autosave and speech restart. Playwright serves the built app with the headers from [vercel.json](vercel.json). It uses simulated camera and microphone input and mocked API responses to test replay, transcript submission, PDF downloads, error references and the preview image. These checks need no API keys or MongoDB. Set `PLAYWRIGHT_CHANNEL=chrome` to use an installed Chrome instead of downloading Chromium.

## Deploy the app

1. Deploy the API using the [Render Blueprint](https://github.com/junaids79/interview-backend/blob/main/render.yaml). Point the `/api` rewrite in `vercel.json` at your API and set its `FRONTEND_ORIGINS` to the exact frontend origin.
2. Deploy the client to Vercel using `npm run build` and output directory `dist`. For another domain, also update the absolute social URLs in `index.html`. The [security headers](https://vercel.com/docs/cdn-security/security-headers) restrict API calls to the same origin and allow local video playback through blob URLs.
3. Check `/api/health` through the frontend, sign in and reopen a saved report. Verify the camera and PDF flow on the deployed domain.
