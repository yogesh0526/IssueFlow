import express from "express";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import cookies from "cookie-parser";
import { z } from "zod";
import { statuses, priorities } from "./fields.js";

const User = mongoose.model("User", {
  email: { type: String, unique: true },
  hash: String,
});
const Issue = mongoose.model(
  "Issue",
  new mongoose.Schema(
    {
      owner: {
        type: mongoose.Schema.Types.ObjectId,
        index: true,
        required: true,
      },
      title: String,
      description: String,
      status: String,
      priority: String,
    },
    { timestamps: true },
  ),
);
const credentials = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z
    .string()
    .min(8)
    .refine((p) => Buffer.byteLength(p) <= 72, "Password exceeds 72 bytes"),
});
const issue = z.strictObject({
  title: z.string().trim().min(1, "Enter a title").max(120),
  description: z.string().trim().max(2000).default(""),
  priority: z.enum(priorities),
  status: z.enum(statuses),
});

export function createApp(secret) {
  if (!secret || secret.length < 32)
    throw Error("Set JWT_SECRET to at least 32 random characters");
  const app = express();
  app.use(express.json({ limit: "32kb" }), cookies());
  const options = {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
  };
  for (const action of ["register", "login"]) {
    app.post("/api/" + action, async (req, res) => {
      const { email, password } = credentials.parse(req.body);
      let user;
      if (action === "register") {
        user = await User.create({
          email,
          hash: await bcrypt.hash(password, 12),
        });
      } else {
        user = await User.findOne({ email });
        if (!user || !(await bcrypt.compare(password, user.hash)))
          return res.status(401).json({ error: "Incorrect email or password" });
      }
      res
        .cookie(
          "session",
          jwt.sign({ email, sub: user.id }, secret, { expiresIn: "8h" }),
          options,
        )
        .json({ email });
    });
  }
  app.post("/api/logout", (req, res) =>
    res.clearCookie("session", options).sendStatus(204),
  );
  app.use("/api", (req, res, next) => {
    try {
      req.user = jwt.verify(req.cookies.session, secret);
    } catch {
      return res.status(401).json({ error: "Please sign in again" });
    }
    next();
  });
  app.get("/api/me", (req, res) => res.json({ email: req.user.email }));
  app.get("/api/issues", async (req, res) =>
    res.json(await Issue.find({ owner: req.user.sub }).sort({ updatedAt: -1 })),
  );
  app.post("/api/issues", async (req, res) =>
    res
      .status(201)
      .json(
        await Issue.create({ ...issue.parse(req.body), owner: req.user.sub }),
      ),
  );
  app.route("/api/issues/:id").put(change).delete(change);
  async function change(req, res) {
    const filter = { _id: req.params.id, owner: req.user.sub };
    if (!mongoose.isObjectIdOrHexString(filter._id))
      return res.status(400).json({ error: "Invalid ID" });
    const result =
      req.method === "DELETE"
        ? await Issue.findOneAndDelete(filter)
        : await Issue.findOneAndUpdate(filter, issue.parse(req.body), {
            returnDocument: "after",
          });
    if (!result) return res.status(404).json({ error: "Issue unavailable" });
    res.json(result);
  }
  app.use(express.static("dist"));
  app.use((err, req, res, next) => {
    if (err instanceof z.ZodError)
      return res.status(400).json({ error: err.issues[0].message });
    if (err.code === 11000)
      return res.status(409).json({ error: "Email already registered" });
    if (err.status === 400 || err.status === 413)
      return res
        .status(err.status)
        .json({ error: "Invalid or oversized request" });
    res.status(500).json({ error: "Server error. Please try again." });
  });
  return app;
}
