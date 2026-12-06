# Rubric feedback evaluation

On 29 November 2026, I ran six synthetic answers as separate requests through the same feedback service used in the app. Groq's `openai/gpt-oss-20b` scored each answer against the three criteria for its question, worth up to four points each. The expected outcome for each pair was a higher score for the concise, technically accurate answer.

| Question | Concise answer | Longer incorrect answer | Outcome |
| --- | --- | --- | --- |
| React | 9/12 · 39 words | 0/12 · 78 words | Concise answer scored higher |
| Express | 12/12 · 52 words | 0/12 · 79 words | Concise answer scored higher |
| MongoDB | Rejected · 45 words | 0/12 · 85 words | Score or evidence validation rejected the concise result |

Five of the six responses passed validation. The median elapsed time for those five feedback calls was 693 ms in this run. The two pairs with scores for both answers favored the concise answer. The MongoDB pair remains unresolved.

An earlier run accepted three of six responses. The validator previously required a nonempty missing concept even for a complete answer. It now accepts a blank missing concept and still requires a next step. Score bounds and verbatim quote checks still apply.

This pilot measures six samples against a directional expectation. To reproduce it, submit the longer answers as your first attempts, save each concise answer as the retry, and request feedback for both. Scores and timings can vary across runs.

The validator now normalizes Unicode, smart quotes, and whitespace before checking excerpts, then requests one replacement response if validation fails. Mocked integration tests cover both recovery and rejection of unsupported quotes. The table records the original live run. The updated validator has not been evaluated on the full live sample set.

## Synthetic answers

### React

How would you load data from an API in a React component and handle loading, failure, and cleanup?

**Concise answer**

Fetch in useEffect with the resource ID in the dependency array. Set loading before the request and clear it when the request settles. Check response.ok, show an error on failure, and abort the old request in the effect cleanup.

**Longer incorrect answer**

I would call fetch in the component body so it gets fresh data on every render. The request should always show a success state as long as fetch returns a promise, and the component can stop showing loading right away. If the selected ID changes, I would reuse the same result until the user manually refreshes the page so I do not need to track dependencies. Old requests should keep running because React automatically cancels them on unmount.

### Express

How would you design an Express endpoint that lets a signed-in user read their own interview report?

**Concise answer**

Verify authentication in middleware and derive the user ID from the verified token. Validate the report ID, then query by both report ID and authenticated user ID. Return 401 for a missing or invalid session, 400 for a malformed ID, 404 for a missing or unowned report, and 200 for a match.

**Longer incorrect answer**

I would check for a user ID in the request body and use that as the caller's identity for this route. Since report IDs are long and unique, fetching by the report ID alone should identify the correct report. I would make the frontend hide links belonging to other accounts to keep the UI organized. The server could always return 200 and put any errors in the report's JSON so the frontend only needs to handle one HTTP status.

### MongoDB

Which MongoDB index would you use to list one user’s interview history from newest to oldest, and why?

**Concise answer**

Use a compound index on userId ascending and createdAt descending. Query with an equality filter on userId and sort by createdAt descending, so MongoDB can scan that user's entries in order. Check explain for an index scan and account for extra storage and write cost.

**Longer incorrect answer**

I would index the transcript text so MongoDB can skip records that do not contain the user's words. Once that index exists it should also make all queries on the collection faster. I would fetch the latest records across the entire database, put them in an array, and then filter them down to the requested user in JavaScript. I would sort the resulting array in memory, because a database index and a sort order are unrelated and the index has no storage or write cost.
