import mongoose from "mongoose";
import { createApp } from "./api.js";
process.loadEnvFile &&
  (await import("node:fs")).existsSync(".env") &&
  process.loadEnvFile();
const app = createApp(process.env.JWT_SECRET);
await mongoose.connect(process.env.MONGO_URI);
const port = process.env.PORT || 3000;
app.listen(port, () => console.log("IssueFlow at http://localhost:" + port));
