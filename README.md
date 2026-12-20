# IssueFlow

A personal issue tracker for developers who lose track of bugs across chat messages and notes. Create an account, record a problem, set its priority and move it from Open to In progress to Resolved. Select a count card to filter by status, search titles and descriptions, filter by priority or sort by urgency. Select any row to edit or delete it.

![IssueFlow dashboard with four example issues](dashboard.png)

## Try it locally

Install Node.js 24 LTS with npm. Open a terminal in the folder containing package.json and run

```sh
npm ci
npm run demo
```

Open http://127.0.0.1:3000 and choose **Create account**. Use test credentials. The first run downloads MongoDB 7.0.24 on supported platforms. The demo starts empty and discards records when stopped with Ctrl+C. Rebuild after editing React by restarting the demo.

## Keep data between runs

Use a running local MongoDB instance or an Atlas connection string with a database name, database user and permitted IP. Generate a signing secret with this command.

```sh
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```

Create a private .env file in this directory, replacing the placeholder with the output.

```dotenv
MONGO_URI=mongodb://127.0.0.1:27017/issueflow
JWT_SECRET=replace_with_generated_value
PORT=3000
```

Run `npm run build` then `npm start`. Visit http://localhost:3000. Keep .env out of Git. Use HTTPS and NODE_ENV=production for secure cookies on a hosted server.

## How it works

- Vite bundles React (main.jsx), CSS and Lucide icons into dist. Express serves the bundle and JSON API from one origin. fields.js shares priority and status values between client and server.
- server.js connects Mongoose to persistent MongoDB. demo.js and api.test.js use database.js for disposable MongoDB instances.
- api.js validates inputs with Zod. Registration stores a bcrypt hash. Login issues an eight-hour signed JWT in an HttpOnly, SameSite=Strict cookie. GET /api/me restores the session. POST /api/logout clears the cookie.
- Saving an issue sends POST /api/issues or PUT /api/issues/:id. Express takes the owner from the verified token. GET /api/issues lists that owner's records. Updates and DELETE /api/issues/:id match both owner and ID so a guessed ID cannot change someone else's record. React updates its list after a successful response.

## Verification and limits

Run `npm test` for Node's test runner and Supertest. Coverage includes registration, duplicate email, wrong password, logout, invalid fields, account isolation and issue creation, reading, editing and deletion. For a browser check, start the demo and run `node smoke.js` in a second terminal. Set CHROME_PATH to your Chromium executable if different from /usr/bin/chromium. This registers a test account, adds examples, overwrites dashboard.png and checks search, edit and deletion at mobile width.

Designed for small personal lists. Filtering happens in memory after loading all issues. No shared teams, password reset or server-side token revocation. Add login rate limiting before public deployment. The temporary database needs a compatible MongoDB binary and internet access on first use.

## Code0 development record — pending

Codex assisted with the initial implementation and tests. No Code0 use is claimed yet. Install [Code0 by Frigga](https://marketplace.visualstudio.com/items?itemName=frigga.code0) in VS Code. Complete three activities during development and replace this section with actual findings before submission. Keep credentials out of prompts.

| Suggested task to give Code0 | Independent check to perform | What Code0 suggested and what changed |
| --- | --- | --- |
| Add a regression test for an issue title longer than 120 characters | Check that 120 succeeds and 121 returns 400, then run npm test | Pending |
| Add a visible description character counter to the editor | Paste text, edit an existing issue and verify the limit of 2,000 | Pending |
| Extend smoke.js to check the priority filter and sort order | Confirm Critical comes first and selecting High leaves just the mobile issue before editing | Pending |

For each entry explain what helped, what you accepted or corrected, how you verified it and the observed outcome.
