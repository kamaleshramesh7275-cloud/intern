require("dotenv").config();

const cors = require("cors");
const express = require("express");
const helmet = require("helmet");
const { MongoClient, ObjectId } = require("mongodb");
const checkRole = require("./CheckRole");
const middleware = require("./Logger");
const { createUserModel } = require("./models/User");

const app = express();
const port = Number(process.env.PORT) || 5000;
const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  throw new Error("MONGODB_URI must be set in the environment.");
}

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "10kb" }));
app.use(middleware);

let users;

app.get("/api/users", async (req, res) => {
  const documents = await users.findAll();
  res.json(documents);
});

app.post(
  "/api/users",
  (req, res, next) => {
    const role = req.body && req.body.role;
    if (role === undefined || role === "student") return next();
    if (role !== "faculty" && role !== "admin") {
      return res.status(400).json({ message: "Invalid user details." });
    }
    return checkRole(req, res, next);
  },
  async (req, res) => {
    const user = await users.create(req.body);
    if (!user) {
      return res.status(400).json({ message: "Invalid user details." });
    }

    res.status(201).json(user);
  },
);

app.delete("/api/users/:id", async (req, res) => {
  if (!ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ message: "Invalid user ID." });
  }

  const result = await users.deleteById(new ObjectId(req.params.id));
  if (result.deletedCount === 0) {
    return res.status(404).json({ message: "User not found." });
  }

  res.status(204).end();
});

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }

  console.error("API request failed:", error);
  res.status(500).json({ message: "The server could not complete the request." });
});

async function start() {
  const client = new MongoClient(mongoUri);
  await client.connect();
  users = createUserModel(
    client.db(process.env.MONGODB_DATABASE || "intern").collection("user_api"),
  );

  app.listen(port, () => {
    console.log(`API listening on http://localhost:${port}`);
  });
}

start().catch(async (error) => {
  console.error("Failed to start API:", error);
  process.exitCode = 1;
});