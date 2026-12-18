
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  full_name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password_hash: { type: String, required: true },
  role: { type: String, enum: ["student", "host", "admin"], default: "student" }
}, { timestamps: true });

const quizSchema = new mongoose.Schema({
  creator: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  title: { type: String, required: true, trim: true },
  subject: { type: String, required: true, trim: true },
  category: { type: String, default: "" },
  difficulty: { type: String, enum: ["easy", "medium", "hard"], default: "medium" },
  isPublished: { type: Boolean, default: true },
  questions: [{
    question: { type: String, required: true },
    options: { type: [String], required: true },
    answer: { type: String, required: true },
    marks: { type: Number, default: 1 }
  }]
}, { timestamps: true });

const attemptSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  quiz_id: { type: mongoose.Schema.Types.ObjectId, ref: "Quiz", default: null },
  subject: { type: String, required: true },
  score: { type: Number, required: true },
  total_questions: { type: Number, required: true },
  percentage: { type: Number, required: true },
  created_at: { type: Date, default: Date.now }
});

attemptSchema.index({ user_id: 1, created_at: -1 });

const User = mongoose.models.User || mongoose.model("User", userSchema);
const Quiz = mongoose.models.Quiz || mongoose.model("Quiz", quizSchema);
const QuizAttempt = mongoose.models.QuizAttempt || mongoose.model("QuizAttempt", attemptSchema);

async function connectDatabase() {
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/quizify";
  await mongoose.connect(uri);
  console.log("Quizify MongoDB Connected!");
}

module.exports = {
  connectDatabase,
  User,
  Quiz,
  QuizAttempt
};
