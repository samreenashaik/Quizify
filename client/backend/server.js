const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();
const {
  connectDatabase,
  getDatabase,
  saveDatabase
} = require("./database");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("Quizify Backend is Running!");
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Quizify API is working!"
  });
});

// Signup API
app.post("/api/signup", async (req, res) => {
  try {
    const { full_name, email, password } = req.body;

    if (!full_name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required"
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters"
      });
    }

    const db = getDatabase();
    const cleanEmail = email.trim().toLowerCase();

    const existingUser = db.exec(
      "SELECT id FROM users WHERE email = ?",
      [cleanEmail]
    );

    if (existingUser.length > 0 &&
        existingUser[0].values.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Email already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    db.run(
      `INSERT INTO users (full_name, email, password_hash)
       VALUES (?, ?, ?)`,
      [full_name.trim(), cleanEmail, hashedPassword]
    );

    saveDatabase();

    const result = db.exec("SELECT last_insert_rowid()");

    res.status(201).json({
      success: true,
      message: "Signup successful!",
      userId: result[0].values[0][0]
    });

  } catch (error) {
    console.error("Signup error:", error);

    res.status(500).json({
      success: false,
      message: "Signup failed"
    });
  }
});
// Login API
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required"
      });
    }

    const db = getDatabase();
    const cleanEmail = email.trim().toLowerCase();

    const result = db.exec(
      "SELECT * FROM users WHERE email = ?",
      [cleanEmail]
    );

    if (result.length === 0 || result[0].values.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const user = result[0].values[0];
    const isMatch = await bcrypt.compare(password, user[3]);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const token = jwt.sign(
      { userId: user[0] },
      process.env.JWT_SECRET || "quizify_secret_key",
      { expiresIn: "1d" }
    );

    res.json({
      success: true,
      message: "Login successful!",
      token,
      user: {
        id: user[0],
        full_name: user[1],
        email: user[2]
      }
    });

  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      success: false,
      message: "Login failed"
    });
  }
});

// JWT Authentication Middleware
function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Login required"
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "quizify_secret_key"
    );

    req.userId = decoded.userId;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    });
  }
}

// Save Quiz Result API
app.post("/api/results", verifyToken, (req, res) => {
  try {
    const { subject, score, total_questions } = req.body;

    if (
      !subject ||
      !Number.isInteger(score) ||
      !Number.isInteger(total_questions) ||
      total_questions <= 0 ||
      score < 0 ||
      score > total_questions
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz result"
      });
    }

    const percentage = (score / total_questions) * 100;

    const db = getDatabase();

    db.run(
      `INSERT INTO quiz_attempts
       (user_id, subject, score, total_questions, percentage)
       VALUES (?, ?, ?, ?, ?)`,
      [
        req.userId,
        subject,
        score,
        total_questions,
        percentage
      ]
    );

    saveDatabase();

    res.status(201).json({
      success: true,
      message: "Quiz result saved successfully!"
    });

  } catch (error) {
    console.error("Save result error:", error);

    res.status(500).json({
      success: false,
      message: "Could not save result"
    });
  }
});

// Get Previous Quiz Results API
app.get("/api/results", verifyToken, (req, res) => {
  try {
    const db = getDatabase();

   const stmt = db.prepare(
  `SELECT id, subject, score, total_questions,
          percentage, created_at
   FROM quiz_attempts
   WHERE user_id = ?
   ORDER BY id DESC`
);

stmt.bind([req.userId]);

const results = [];

while (stmt.step()) {
  const row = stmt.getAsObject();
  results.push(row);
}

stmt.free();

res.json({
  success: true,
  results
});


  } catch (error) {
    console.error("Get results error:", error);

    res.status(500).json({
      success: false,
      message: "Could not fetch results"
    });
  }
});

const PORT = 5000;

async function startServer() {
  try {
    await connectDatabase();

    app.listen(PORT, () => {
      console.log(`Quizify Backend running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error);
  }
}

startServer();
