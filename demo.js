import { randomBytes } from "node:crypto";
import { temporaryDatabase } from "./database.js";
import { createApp } from "./api.js";
await temporaryDatabase();
createApp(randomBytes(32).toString("hex")).listen(3000, "127.0.0.1", () =>
  console.log("Temporary demo at http://127.0.0.1:3000"),
);
