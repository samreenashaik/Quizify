const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const http = require("http");
const path = require("path");
const { Server } = require("socket.io");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const connectDB = require("../../config/db");
const { User, Quiz, QuizAttempt } = require("./database");

const app = express();
const httpServer = http.createServer(app);
const io = new Server(httpServer, { cors: { origin: "*" } });
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET;
const games = new Map();

app.use(cors());
app.use(express.json());
app.use((req, res, next) => {
  if (!req.body || typeof req.body !== "object") req.body = {};
  next();
});

app.get("/", (req, res) => {
  res.send("Quizify Backend is Running!");
});

app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "Quizify API is working!" });
});

function createToken(user) {
  return jwt.sign(
    { userId: user._id.toString(), role: user.role },
    JWT_SECRET,
    { expiresIn: "1d" }
  );
}

function publicUser(user) {
  return {
    id: user._id.toString(),
    full_name: user.full_name,
    email: user.email,
    role: user.role
  };
}

function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ success: false, message: "Login required" });
  }

  try {
    req.user = jwt.verify(authHeader.slice(7), JWT_SECRET);
    req.userId = req.user.userId;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "You do not have permission" });
    }
    next();
  };
}

function safeQuestion(question) {
  return {
    _id: question._id,
    question: question.question,
    options: question.options,
    marks: question.marks
  };
}

function quizResponse(quiz, includeAnswers) {
  const response = quiz.toObject();
  if (!includeAnswers) {
    response.questions = response.questions.map(safeQuestion);
  }
  return response;
}

function validQuestions(questions) {
  return Array.isArray(questions) &&
    questions.length > 0 &&
    questions.every(item =>
      item &&
      typeof item.question === "string" &&
      item.question.trim() &&
      Array.isArray(item.options) &&
      item.options.length >= 2 &&
      item.options.every(option => typeof option === "string") &&
      item.options.includes(item.answer)
    );
}

app.post("/api/signup", async (req, res, next) => {
  try {
    const { full_name, email, password } = req.body;
    if (
      typeof full_name !== "string" ||
      !full_name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({ success: false, message: "All fields are required" });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });
    }

    const cleanEmail = email.trim().toLowerCase();
    let role = req.body.role === "host" ? "host" : "student";
    if (req.body.role === "admin") {
      if (!process.env.ADMIN_EMAIL || cleanEmail !== process.env.ADMIN_EMAIL.trim().toLowerCase()) {
        return res.status(403).json({ success: false, message: "Admin signup is not enabled for this email" });
      }
      role = "admin";
    }

    const user = await User.create({
      full_name: full_name.trim(),
      email: cleanEmail,
      password_hash: await bcrypt.hash(password, 10),
      role
    });

    res.status(201).json({
      success: true,
      message: "Signup successful!",
      userId: user._id.toString()
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "Email already registered" });
    }
    next(error);
  }
});

app.post("/api/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    res.json({
      success: true,
      message: "Login successful!",
      token: createToken(user),
      user: publicUser(user)
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/me", verifyToken, async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    res.json({ success: true, user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

app.post("/api/results", verifyToken, async (req, res, next) => {
  try {
    const { subject, score, total_questions } = req.body;
    if (
      typeof subject !== "string" ||
      !subject.trim() ||
      !Number.isInteger(score) ||
      !Number.isInteger(total_questions) ||
      total_questions <= 0 ||
      score < 0 ||
      score > total_questions
    ) {
      return res.status(400).json({ success: false, message: "Invalid quiz result" });
    }

    const attempt = await QuizAttempt.create({
      user_id: req.userId,
      subject: subject.trim(),
      score,
      total_questions,
      percentage: (score / total_questions) * 100
    });

    res.status(201).json({
      success: true,
      message: "Quiz result saved successfully!",
      result: attempt
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/results", verifyToken, async (req, res, next) => {
  try {
    const results = await QuizAttempt.find({ user_id: req.userId })
      .sort({ created_at: -1 })
      .lean();
    res.json({ success: true, results });
  } catch (error) {
    next(error);
  }
});

app.get("/api/quizzes", async (req, res, next) => {
  try {
    const filter = { isPublished: true };
    for (const field of ["subject", "category", "difficulty"]) {
      if (req.query[field]) filter[field] = req.query[field];
    }
    const quizzes = await Quiz.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, quizzes: quizzes.map(quiz => quizResponse(quiz, false)) });
  } catch (error) {
    next(error);
  }
});

app.get("/api/host/quizzes", verifyToken, requireRole("host", "admin"), async (req, res, next) => {
  try {
    const filter = req.user.role === "admin" ? {} : { creator: req.userId };
    const quizzes = await Quiz.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, quizzes: quizzes.map(quiz => quizResponse(quiz, true)) });
  } catch (error) {
    next(error);
  }
});

app.get("/api/quizzes/:id", async (req, res, next) => {
  try {
    const quiz = await Quiz.findOne({ _id: req.params.id, isPublished: true });
    if (!quiz) return res.status(404).json({ success: false, message: "Quiz not found" });
    res.json({ success: true, quiz: quizResponse(quiz, false) });
  } catch (error) {
    next(error);
  }
});

app.post("/api/quizzes", verifyToken, requireRole("host", "admin"), async (req, res, next) => {
  try {
    const { title, subject, questions } = req.body;
    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof subject !== "string" ||
      !subject.trim() ||
      !Array.isArray(questions) ||
      questions.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Title, subject, and at least one question are required"
      });
    }
    if (!validQuestions(questions)) {
      return res.status(400).json({
        success: false,
        message: "Each question needs at least two options and a matching answer"
      });
    }

    const quiz = await Quiz.create({
      ...req.body,
      creator: req.userId,
      title: title.trim(),
      subject: subject.trim()
    });
    res.status(201).json({ success: true, quiz: quizResponse(quiz, true) });
  } catch (error) {
    next(error);
  }
});

app.patch("/api/quizzes/:id", verifyToken, requireRole("host", "admin"), async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ success: false, message: "Quiz not found" });
    if (req.user.role !== "admin" && quiz.creator.toString() !== req.userId) {
      return res.status(403).json({ success: false, message: "You can only edit your own quizzes" });
    }
    for (const field of ["title", "subject", "category", "difficulty", "isPublished", "questions"]) {
      if (req.body[field] !== undefined) quiz[field] = req.body[field];
    }
    if (req.body.questions !== undefined && !validQuestions(req.body.questions)) {
      return res.status(400).json({
        success: false,
        message: "Each question needs at least two options and a matching answer"
      });
    }
    await quiz.save();
    res.json({ success: true, quiz: quizResponse(quiz, true) });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/quizzes/:id", verifyToken, requireRole("host", "admin"), async (req, res, next) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ success: false, message: "Quiz not found" });
    if (req.user.role !== "admin" && quiz.creator.toString() !== req.userId) {
      return res.status(403).json({ success: false, message: "You can only delete your own quizzes" });
    }
    await quiz.deleteOne();
    res.json({ success: true, message: "Quiz deleted" });
  } catch (error) {
    next(error);
  }
});

app.get("/api/admin/stats", verifyToken, requireRole("admin"), async (req, res, next) => {
  try {
    const [users, hosts, quizzes, attempts] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "host" }),
      Quiz.countDocuments(),
      QuizAttempt.countDocuments()
    ]);
    res.json({ success: true, stats: { users, hosts, quizzes, attempts } });
  } catch (error) {
    next(error);
  }
});

app.get("/api/admin/users", verifyToken, requireRole("admin"), async (req, res, next) => {
  try {
    const users = await User.find().select("full_name email role createdAt").sort({ createdAt: -1 }).lean();
    res.json({ success: true, users: users.map(user => ({ ...user, id: user._id.toString() })) });
  } catch (error) {
    next(error);
  }
});

app.patch("/api/admin/users/:id/role", verifyToken, requireRole("admin"), async (req, res, next) => {
  try {
    if (!["student", "host", "admin"].includes(req.body.role)) {
      return res.status(400).json({ success: false, message: "Invalid user role" });
    }
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role: req.body.role },
      { new: true, runValidators: true }
    );
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    res.json({ success: true, user: publicUser(user) });
  } catch (error) {
    next(error);
  }
});

app.use((error, req, res, next) => {
  if (error.name === "CastError" || error.name === "ValidationError") {
    return res.status(400).json({ success: false, message: error.message });
  }
  console.error("API error:", error);
  res.status(500).json({ success: false, message: "Server error" });
});

function acknowledge(callback, data) {
  if (typeof callback === "function") callback(data);
}

function leaderboard(game) {
  return Array.from(game.players.values())
    .map(player => ({
      userId: player.userId,
      name: player.name,
      score: player.score
    }))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}

function sendQuestion(game) {
  if (!game.started || game.ended) return;
  if (game.timer) clearTimeout(game.timer);
  if (game.questionIndex >= game.quiz.questions.length) {
    game.ended = true;
    io.to(game.room).emit("game:ended", { leaderboard: leaderboard(game) });
    return;
  }

  const question = game.quiz.questions[game.questionIndex];
  const payload = {
    index: game.questionIndex,
    total: game.quiz.questions.length,
    question: safeQuestion(question),
    timeLimit: game.timeLimit
  };
  io.to(game.room).emit("game:question", payload);
  game.timer = setTimeout(() => {
    io.to(game.room).emit("game:question-ended", {
      index: game.questionIndex,
      answer: question.answer,
      leaderboard: leaderboard(game)
    });
    game.questionIndex += 1;
    sendQuestion(game);
  }, game.timeLimit * 1000);
}

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token) return next(new Error("Login required"));
    socket.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (error) {
    next(new Error("Invalid or expired token"));
  }
});

io.on("connection", socket => {
  socket.on("game:create", async (payload = {}, callback) => {
    try {
      if (!["host", "admin"].includes(socket.user.role)) {
        return acknowledge(callback, { success: false, message: "Host access required" });
      }
      const quiz = await Quiz.findById(payload.quizId);
      if (!quiz || (socket.user.role !== "admin" && quiz.creator.toString() !== socket.user.userId)) {
        return acknowledge(callback, { success: false, message: "Quiz not found or access denied" });
      }

      let pin;
      do {
        pin = String(Math.floor(100000 + Math.random() * 900000));
      } while (games.has(pin));

      const room = `game:${pin}`;
      const game = {
        pin,
        room,
        quiz,
        hostId: socket.user.userId,
        players: new Map(),
        questionIndex: 0,
        timeLimit: Math.min(Math.max(Number(payload.timeLimit) || 20, 5), 120),
        started: false,
        ended: false,
        timer: null
      };
      games.set(pin, game);
      socket.join(room);
      acknowledge(callback, { success: true, pin, link: `/join/${pin}` });
    } catch (error) {
      console.error("Create live game error:", error);
      acknowledge(callback, { success: false, message: "Could not create game" });
    }
  });

  socket.on("game:join", async (payload = {}, callback) => {
    const game = games.get(String(payload.pin || ""));
    if (!game || game.started || game.ended) {
      return acknowledge(callback, { success: false, message: "Game not found or already started" });
    }
    try {
      const user = await User.findById(socket.user.userId).select("full_name");
      if (!user) return acknowledge(callback, { success: false, message: "User not found" });
      const player = game.players.get(socket.user.userId) || {
        userId: socket.user.userId,
        name: user.full_name,
        score: 0,
        answered: new Set()
      };
      game.players.set(socket.user.userId, player);
      socket.join(game.room);
      acknowledge(callback, { success: true, pin: game.pin, player: { name: player.name } });
      io.to(game.room).emit("game:players", { players: leaderboard(game) });
    } catch (error) {
      console.error("Join live game error:", error);
      acknowledge(callback, { success: false, message: "Could not join game" });
    }
  });

  socket.on("game:start", (payload = {}, callback) => {
    const game = games.get(String(payload.pin || ""));
    if (!game || game.hostId !== socket.user.userId || game.started) {
      return acknowledge(callback, { success: false, message: "Game not found or access denied" });
    }
    game.started = true;
    acknowledge(callback, { success: true });
    sendQuestion(game);
  });

  socket.on("game:answer", (payload = {}, callback) => {
    const game = games.get(String(payload.pin || ""));
    const player = game && game.players.get(socket.user.userId);
    if (!game || !game.started || game.ended || !player) {
      return acknowledge(callback, { success: false, message: "You are not in an active game" });
    }
    if (player.answered.has(game.questionIndex)) {
      return acknowledge(callback, { success: false, message: "Answer already submitted" });
    }

    const question = game.quiz.questions[game.questionIndex];
    const answer = payload.answer;
    const correct = answer === question.answer || answer === question.options.indexOf(question.answer);
    player.answered.add(game.questionIndex);
    if (correct) player.score += question.marks || 1;
    acknowledge(callback, { success: true, correct, score: player.score });
    io.to(game.room).emit("game:leaderboard", { leaderboard: leaderboard(game) });
  });

  socket.on("game:next", (payload = {}, callback) => {
    const game = games.get(String(payload.pin || ""));
    if (!game || game.hostId !== socket.user.userId || !game.started || game.ended) {
      return acknowledge(callback, { success: false, message: "Game not found or access denied" });
    }
    if (game.timer) clearTimeout(game.timer);
    const question = game.quiz.questions[game.questionIndex];
    io.to(game.room).emit("game:question-ended", {
      index: game.questionIndex,
      answer: question.answer,
      leaderboard: leaderboard(game)
    });
    game.questionIndex += 1;
    acknowledge(callback, { success: true });
    sendQuestion(game);
  });

  socket.on("disconnect", () => {
    for (const game of games.values()) {
      if (game.players.has(socket.user.userId)) {
        io.to(game.room).emit("game:players", { players: leaderboard(game) });
      }
    }
  });
});

async function startServer() {
  try {
    if (!JWT_SECRET) throw new Error("Set JWT_SECRET in client/backend/.env before starting the server");
    await connectDB();
    httpServer.listen(PORT, () => {
      console.log(`Quizify Backend running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exitCode = 1;
  }
}

startServer();
