import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  Plus,
  Search,
  CircleDashed,
  CircleCheck,
  CircleDot,
  LayoutGrid,
  LogOut,
  ChevronRight,
} from "lucide-react";
import { statuses, priorities } from "./fields";
import "./style.css";

async function api(path, method = "GET", data) {
  const r = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (r.status === 204) return;
  const result = await r.json();
  if (!r.ok) throw new Error(result.error);
  return result;
}
const options = (list) => list.map((v) => <option key={v}>{v}</option>);
function App() {
  const [email, user] = useState(""),
    [register, toggle] = useState(false),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const [items, set] = useState([]),
    [draft, edit] = useState(null),
    [description, setDescription] = useState(""),
    [status, filter] = useState("All issues"),
    [priority, rank] = useState("All priorities"),
    [query, search] = useState(""),
    [sort, order] = useState("Latest update");
  async function run(fn) {
    wait(true);
    fail("");
    try {
      await fn();
    } catch (e) {
      fail(e.message);
      if (e.message === "Please sign in again") {
        user("");
        edit(null);
        set([]);
      }
    } finally {
      wait(false);
    }
  }
  async function load(account) {
    set(await api("issues"));
    user(account.email);
  }
  useEffect(() => {
    run(async () => {
      try {
        await load(await api("me"));
      } catch (e) {
        if (e.message !== "Please sign in again") throw e;
      }
    });
  }, []);
  function reset() {
    search("");
    filter("All issues");
    rank("All priorities");
  }
  function submit(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    if (!email)
      return run(async () =>
        load(await api(register ? "register" : "login", "POST", data)),
      );
    run(async () => {
      const item = await api(
        draft._id ? "issues/" + draft._id : "issues",
        draft._id ? "PUT" : "POST",
        data,
      );
      set([item, ...items.filter((i) => i._id !== item._id)]);
      reset();
      edit(null);
    });
  }
  const visible = items.filter(
    (i) =>
      (status === "All issues" || status === i.status) &&
      (priority === "All priorities" || priority === i.priority) &&
      (i.title + " " + i.description)
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  if (sort === "Priority")
    visible.sort(
      (a, b) => priorities.indexOf(a.priority) - priorities.indexOf(b.priority),
    );
  const message = error && <p role="alert">{error}</p>;
  return (
    <>
      <header>
        <nav>
          <strong>
            <Layers />
            IssueFlow
          </strong>
          {email && (
            <>
              <small>{email}</small>
              <button
                aria-label="Sign out"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    await api("logout", "POST");
                    user("");
                    set([]);
                    reset();
                    toggle(false);
                  })
                }
              >
                <LogOut size={18} />
              </button>
            </>
          )}
        </nav>
      </header>
      {!email ? (
        <form onSubmit={submit}>
          <h1>{register ? "Create account" : "Sign in"}</h1>
          <label>
            Email
            <input name="email" type="email" required />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              minLength={8}
              placeholder="At least 8 characters"
              required
            />
          </label>
          {message}
          <button className="primary" disabled={busy}>
            {register ? "Create account" : "Sign in"}
          </button>
          <button
            type="button"
            onClick={() => {
              toggle(!register);
              fail("");
            }}
          >
            {register ? "Back to sign in" : "Create account"}
          </button>
        </form>
      ) : (
        <main>
          <section>
            <h1>My issues</h1>
            <button
              className="primary"
              onClick={() => {
                fail("");
                setDescription("");
                edit({});
              }}
            >
              <Plus size={18} />
              New issue
            </button>
          </section>
          <div className="cards">
            {["All issues", ...statuses].map((s, n) => {
              const Icon = [LayoutGrid, CircleDashed, CircleDot, CircleCheck][
                n
              ];
              return (
                <button
                  key={s}
                  aria-pressed={s === status}
                  onClick={() => filter(s)}
                >
                  <Icon size={19} />
                  {s}
                  <b>
                    {n
                      ? items.filter((i) => i.status === s).length
                      : items.length}
                  </b>
                </button>
              );
            })}
          </div>
          <section className="filters">
            <label>
              <Search size={18} />
              <input
                type="search"
                placeholder="Search issues"
                aria-label="Search issues"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </label>
            <select
              aria-label="Filter priority"
              value={priority}
              onChange={(e) => rank(e.target.value)}
            >
              {options(["All priorities", ...priorities])}
            </select>
            <select aria-label="Sort" onChange={(e) => order(e.target.value)}>
              {options(["Latest update", "Priority"])}
            </select>
          </section>
          {!draft && message}
          <article>
            <div className="row headings">
              <span>Issue</span>
              <span>Priority</span>
              <span>Status</span>
              <span>Updated</span>
            </div>
            {visible.map((i) => (
              <button
                className="row"
                key={i._id}
                onClick={() => {
                  fail("");
                  setDescription(i.description || "");
                  edit(i);
                }}
              >
                <span>
                  {i.title}
                  <small>{i.description}</small>
                </span>
                <span className={i.priority}>● {i.priority}</span>
                <em data-status={i.status}>{i.status}</em>
                <small>
                  {new Date(i.updatedAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                  })}
                </small>
                <ChevronRight size={16} />
              </button>
            ))}
            {!visible.length && (
              <center>
                {items.length
                  ? "No matching issues"
                  : "Create your first issue to get started."}
                {!!items.length && (
                  <button onClick={reset}>Clear filters</button>
                )}
              </center>
            )}
          </article>
          {draft && (
            <dialog
              ref={(el) => {
                if (el && !el.open) el.showModal();
              }}
              onCancel={() => {
                if (!busy) edit(null);
              }}
            >
              <form onSubmit={submit}>
                <h2>{draft._id ? "Edit issue" : "New issue"}</h2>
                <label>
                  Title
                  <input
                    name="title"
                    required
                    maxLength={120}
                    defaultValue={draft.title}
                  />
                </label>
                <label>
                  Description
                  <textarea
                    name="description"
                    maxLength={2000}
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                  <small
                    className={`description-count${description.length === 2000 ? " at-limit" : ""}`}
                    aria-live="polite"
                  >
                    {description.length}/2000
                  </small>
                </label>
                <label>
                  Priority
                  <select
                    name="priority"
                    defaultValue={draft.priority || "Medium"}
                  >
                    {options(priorities)}
                  </select>
                </label>
                <label>
                  Status
                  <select name="status" defaultValue={draft.status}>
                    {options(statuses)}
                  </select>
                </label>
                {message}
                <section>
                  {draft._id && (
                    <button
                      type="button"
                      disabled={busy}
                      className="Critical"
                      onClick={() =>
                        confirm("Delete this issue permanently?") &&
                        run(async () => {
                          await api("issues/" + draft._id, "DELETE");
                          set(items.filter((i) => i._id !== draft._id));
                          edit(null);
                        })
                      }
                    >
                      Delete
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      edit(null);
                      fail("");
                    }}
                  >
                    Cancel
                  </button>
                  <button className="primary" disabled={busy}>
                    Save issue
                  </button>
                </section>
              </form>
            </dialog>
          )}
        </main>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
