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

## Testing

Run `npm test` for the API integration test. Node's test runner and Supertest exercise registration, duplicate accounts, login, logout, issue creation, editing, deletion and account isolation against a disposable database. The single lifecycle test contains multiple assertions, including title validation.

For the browser test, leave `npm run demo` running and open a second terminal in the project directory.

```sh
node smoke.js
```

Playwright creates a test account and sample issues, then checks search, priority order, filtering, clearing filters, the no-results message, mobile layout, editing and deletion. Expect `Browser checks passed`. Test screenshots go to the operating system's temporary directory. The script checks for Edge or Chrome on Windows and uses Chromium on Linux. Set `CHROME_PATH` to the browser executable if necessary.

## Code0 development experience

Codex helped build the initial application. I used the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) for three follow-up changes and checked the results locally.

### 1. Live description counter

Code0 connected the description field to React state in `main.jsx` and styled the count in `style.css`. It retained the 2,000-character limit and initialized the count from the saved text when editing. I typed `hello` in the new issue form and saw `5/2000`. Clearing the field returned the count to `0/2000`. Users can now see how much space they have left while typing.

### 2. Issue title boundaries

Code0 spotted an existing whitespace-only assertion in `api.test.js` and extended the same test. The API accepts 120 characters with HTTP 201 and rejects empty, whitespace-only and 121-character titles with HTTP 400. The test also checks that the issue list stays empty after the rejected requests. I reran `npm test` and confirmed one lifecycle test passed with zero failures.

### 3. Browser checks for dashboard controls

Code0 extended `smoke.js` to check the displayed issues after searching, filtering by status or priority, sorting from Critical to Low and clearing filters. It added Windows browser detection. I asked for temporary screenshots to protect the README image. I ran `node smoke.js` against the local demo and saw `Browser checks passed`. Git showed only `smoke.js` modified among tracked files, confirming that the dashboard image remained unchanged.

## Known limitations

- Demo accounts and issues disappear when the demo stops. Use persistent MongoDB for ongoing work.
- Each account has a private list. Shared project boards and assignments are outside the current scope.
- React loads all issues for an account before filtering. Larger datasets would benefit from server-side filtering and pagination.
- The app lacks password recovery, login rate limiting and server-side token revocation. Address these before hosting it for public use.
