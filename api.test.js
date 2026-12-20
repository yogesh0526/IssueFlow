import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { temporaryDatabase } from "./database.js";
import { createApp } from "./api.js";
test("Account and issue lifecycle", async (t) => {
  t.after(await temporaryDatabase());
  const app = createApp("x".repeat(32));
  const a = request.agent(app),
    b = request.agent(app);
  const login = { email: "a@example.org", password: "test-password" };
  const path = "/api/issues";
  const data = { title: "Fix menu", priority: "High", status: "Open" };
  await a.get(path).expect(401);
  await a.post("/api/register").send(login).expect(200);
  await b.post("/api/register").send(login).expect(409);
  await a
    .post(path)
    .send({ ...data, title: " " })
    .expect(400);
  await a
    .post(path)
    .send({ ...data, title: "" })
    .expect(400);
  await a
    .post(path)
    .send({ ...data, title: "x".repeat(121) })
    .expect(400);
  await a
    .post(path)
    .send({ ...data, status: "Unknown" })
    .expect(400);
  await a.get(path).expect(200, []);
  const maximumTitle = await a
    .post(path)
    .send({ ...data, title: "x".repeat(120) })
    .expect(201);
  await a.delete(path + "/" + maximumTitle.body._id).expect(200);
  const created = await a.post(path).send(data).expect(201);
  const url = path + "/" + created.body._id;
  await b
    .post("/api/register")
    .send({ ...login, email: "b@example.org" })
    .expect(200);
  await b.get(path).expect(200, []);
  await b.put(url).send(data).expect(404);
  await b.delete(url).expect(404);
  await a
    .put(url)
    .send({ ...data, status: "Resolved" })
    .expect(200);
  await a.post("/api/logout").expect(204);
  await a.get(path).expect(401);
  await a
    .post("/api/login")
    .send({ ...login, password: "incorrect" })
    .expect(401);
  await a.post("/api/login").send(login).expect(200);
  assert.equal((await a.get(path)).body[0].status, "Resolved");
  await a.delete(url).expect(200);
  await a.get(path).expect(200, []);
});
