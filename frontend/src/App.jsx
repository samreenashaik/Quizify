import { useState, useEffect } from 'react'
import './App.css'

function App() {
  const [page, setPage] = useState(() => {
  return localStorage.getItem("quizifyToken") ? "dashboard" : "home";
});
  const [selectedSubject, setSelectedSubject] = useState('')
  const [questionIndex, setQuestionIndex] = useState(0)
const [selectedAnswer, setSelectedAnswer] = useState('')
const [score, setScore] = useState(0)
const [showResult, setShowResult] = useState(false)
const [quizQuestions, setQuizQuestions] = useState([]);
const [quizHistory, setQuizHistory] = useState([]);
useEffect(() => {
  const fetchQuizHistory = async () => {
    const token = localStorage.getItem("quizifyToken");

    if (!token) return;

    try {
      const response = await fetch(
        "http://localhost:5000/api/results",
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      const data = await response.json();

      if (data.success) {
        setQuizHistory(data.results);
      }
    } catch (error) {
      console.error("Quiz History Error:", error);
    }
  };

  if (page === "dashboard") {
    fetchQuizHistory();
  }
}, [page]);
const shuffleQuestions = (questions) => {
  const shuffled = [...questions];

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
};
const questionBank = {
  Python: [
    {
      question: "What is Python?",
      options: ["Programming Language", "Operating System", "Web Browser", "Database"],
      answer: "Programming Language"
    },
    {
      question: "Which keyword defines a function?",
      options: ["func", "def", "function", "define"],
      answer: "def"
    },
    {
      question: "Which symbol is used for comments?",
      options: ["//", "/*", "#", "<!--"],
      answer: "#"
    },
    {
      question: "Which data type stores True or False?",
      options: ["String", "Integer", "Boolean", "List"],
      answer: "Boolean"
    },
    {
      question: "Which function displays output?",
      options: ["input()", "print()", "show()", "display()"],
      answer: "print()"
    }
  ],

  Java: [
    {
      question: "Java is a ____ language.",
      options: ["Programming", "Markup", "Database", "Design"],
      answer: "Programming"
    },
    {
      question: "Which keyword creates a class?",
      options: ["function", "class", "define", "create"],
      answer: "class"
    },
    {
      question: "Which method is the entry point in Java?",
      options: ["start()", "run()", "main()", "init()"],
      answer: "main()"
    },
    {
      question: "Which keyword creates an object?",
      options: ["new", "class", "this", "static"],
      answer: "new"
    },
    {
      question: "Which symbol ends a Java statement?",
      options: [".", ",", ";", ":"],
      answer: ";"
    }
  ],

  JavaScript: [
    {
      question: "JavaScript is mainly used for?",
      options: ["Web Development", "Painting", "Hardware", "Typing"],
      answer: "Web Development"
    },
    {
      question: "Which keyword declares a variable?",
      options: ["var", "print", "echo", "define"],
      answer: "var"
    },
    {
      question: "Which symbol is used for strict equality?",
      options: ["=", "==", "===", "!="],
      answer: "==="
    },
    {
      question: "Which function prints output in console?",
      options: ["print()", "console.log()", "display()", "write()"],
      answer: "console.log()"
    },
    {
      question: "Which keyword declares a constant?",
      options: ["let", "var", "const", "static"],
      answer: "const"
    }
  ],

  "HTML & CSS": [
    {
      question: "HTML stands for?",
      options: [
        "Hyper Text Markup Language",
        "High Text Machine Language",
        "Home Tool Markup Language",
        "Hyperlinks Text Mark Language"
      ],
      answer: "Hyper Text Markup Language"
    },
    {
      question: "Which tag creates a paragraph?",
      options: ["<h1>", "<p>", "<div>", "<br>"],
      answer: "<p>"
    },
    {
      question: "CSS stands for?",
      options: [
        "Computer Style Sheets",
        "Cascading Style Sheets",
        "Creative Style System",
        "Color Style Sheets"
      ],
      answer: "Cascading Style Sheets"
    },
    {
      question: "Which CSS property changes text color?",
      options: ["font", "background", "color", "style"],
      answer: "color"
    },
    {
      question: "Which HTML tag inserts an image?",
      options: ["<image>", "<img>", "<picture>", "<src>"],
      answer: "<img>"
    }
  ]
};

const questions = quizQuestions.length > 0
  ? quizQuestions
  : questionBank[selectedSubject] || questionBank.Python;

  return (
    <div className="app">
      <nav className="navbar">
        <h2 onClick={() => setPage('home')}>Quizify</h2>

        <div>
          <button className="login" onClick={() => setPage('login')}>
            Login
          </button>
          <button className="signup" onClick={() => setPage('signup')}>
            Sign Up
          </button>
        </div>
      </nav>

      {page === 'home' && (
        <>
          <main className="hero">
            <h1>Welcome to Quizify!</h1>
            <p>
              Test your knowledge and improve your skills
              with interactive online quizzes.
            </p>
            <button className="start" onClick={() => setPage('login')}>
              Start Quiz
            </button>
          </main>

          <section className="subjects">
            <h2>Explore Subjects</h2>
            <div className="cards">
            <div
  className="card"
  onClick={() => {
    setSelectedSubject('Python')
    setQuizQuestions(shuffleQuestions(questionBank.Python))
    setQuestionIndex(0)
    setSelectedAnswer('')
    setScore(0)
    setShowResult(false)
    setPage('quiz')
  }}
>
  Python
</div>  
<div
  className="card"
  onClick={() => {
    setSelectedSubject('Java')
    setQuizQuestions(shuffleQuestions(questionBank.Java))
    setQuestionIndex(0)
    setSelectedAnswer('')
    setScore(0)
    setShowResult(false)
    setPage('quiz')
  }}
>
  Java
</div>
              <div
  className="card"
  onClick={() => {
    setSelectedSubject('HTML & CSS')
    setQuizQuestions(shuffleQuestions(questionBank["HTML & CSS"]))
    setQuestionIndex(0)
    setSelectedAnswer('')
    setScore(0)
    setShowResult(false)
    setPage('quiz')
  }}
>
  HTML & CSS
</div>
             <div
  className="card"
  onClick={() => {
    setSelectedSubject('JavaScript')
    setQuizQuestions(shuffleQuestions(questionBank.JavaScript))
    setQuestionIndex(0)
    setSelectedAnswer('')
    setScore(0)
    setShowResult(false)
    setPage('quiz')
  }}
>
  JavaScript
</div>
            </div>
          </section>
        </>
      )}
      {page === 'dashboard' && (

<div className="dashboard redesigned-dashboard">
  <aside className="dashboard-sidebar">
    <h2 className="dashboard-brand">✦ Quizify</h2>

    <p className="sidebar-label">MENU</p>

    <button className="side-link active"
      onClick={() => setPage('dashboard')}>
      ▦ Dashboard
    </button>

    <button className="side-link"
      onClick={() => setPage('home')}>
      ⌂ Home
    </button>

<button
  className="side-link"
  onClick={() => {
    localStorage.removeItem("quizifyToken");
    localStorage.removeItem("quizifyUser");
    setPage("home");
  }}
>
  🚪 Logout
</button>

    <div className="sidebar-bottom">
      <p>Keep learning, keep growing!</p>
      <span>Quizify Student Portal</span>
    </div>
  </aside>

  <main className="dashboard-main">
    <header className="dashboard-topbar">
      <div>
        <p className="eyebrow">STUDENT WORKSPACE</p>
        <h1>Welcome back! 👋</h1>
        <p className="muted-text">
          Ready to challenge yourself today?
        </p>
      </div>
      <div className="profile-avatar">S</div>
    </header>

    <section className="welcome-panel">
      <div>
        <span className="welcome-tag">YOUR LEARNING JOURNEY</span>
        <h2>Learn. Practice. Succeed.</h2>
        <p>
          Improve your coding skills with interactive quizzes
          and test your knowledge.
        </p>
        <button className="hero-button"
          onClick={() => {
            setSelectedSubject('Python');
            setPage('quiz');
          }}>
          Start Learning →
        </button>
      </div>
      <div className="hero-symbol">✦</div>
    </section>

    <section className="dashboard-stats">
      <div className="stat-card">
        <span>📚</span>
        <h2>04</h2>
        <p>Available Subjects</p>
      </div>
      <div className="stat-card">
        <span>🎯</span>
        <h2>100%</h2>
        <p>Learning Potential</p>
      </div>
      <div className="stat-card">
        <span>🚀</span>
        <h2>24/7</h2>
        <p>Practice Anytime</p>
      </div>
    </section>

    <section className="subjects-section">
      <div className="section-heading">
        <div>
          <p className="eyebrow">EXPLORE AND PRACTICE</p>
          <h2>Choose Your Subject</h2>
        </div>
        <span className="subject-count">04 Subjects</span>
      </div>

      <div className="new-subject-grid">
        {[
          { name: 'Python', icon: '🐍', color: 'python' },
          { name: 'Java', icon: '☕', color: 'java' },
          { name: 'HTML & CSS', icon: '🎨', color: 'html' },
          { name: 'JavaScript', icon: '⚡', color: 'javascript' }
        ].map((subject) => (
          <div className="new-subject-card" key={subject.name}>
            <div className={`subject-icon ${subject.color}`}>
              {subject.icon}
            </div>
            <h3>{subject.name}</h3>
            <p>Test your knowledge and improve your skills.</p>
            <button
              onClick={() => {
                setSelectedSubject(subject.name);
                setPage('quiz');
              }}>
              Start Quiz →
            </button>
          </div>
        ))}
      </div>
    </section>

    <section className="history-panel">
      <div>
        <p className="eyebrow">YOUR PROGRESS</p>
        <h2>📊 Quiz History</h2>
       {quizHistory.length > 0 ? (
  <div className="history-list">
    {quizHistory.map((item, index) => (
      <div className="history-item" key={index}>
        <h3>{item.subject}</h3>

        <p>
          Score: {item.score}/{item.total_questions}
        </p>

        <p>
          Percentage: {Number(item.percentage).toFixed(1)}%
        </p>

        <p>
          Date: {new Date(item.created_at).toLocaleString()}
        </p>
      </div>
    ))}
  </div>
) : (
  <p>No quiz attempts yet.</p>
)}
      </div>
      <button onClick={() => setPage('home')}>
        Back to Home
      </button>
    </section>

    <footer className="dashboard-footer">
      Made with ♥ for learners · Quizify
    </footer>
  </main>
</div>

)}
      {page === 'login' && (
        <div className="auth-container">
          <h1>Login to Quizify</h1>
         <form onSubmit={async (e) => {
  e.preventDefault();

  const formData = new FormData(e.currentTarget);

  const email = formData.get("email");
  const password = formData.get("password");

  try {
    const response = await fetch("http://localhost:5000/api/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.message);
      return;
    }

    localStorage.setItem("quizifyToken", data.token);
    localStorage.setItem("quizifyUser", JSON.stringify(data.user));
alert(data.message);
    setPage("dashboard");

  } catch (error) {
    alert("Backend connection failed!");
  }
}}>
          <input
  type="email"
  name="email"
  placeholder="Enter Email"
  required
/>
 <input
  type="password"
  name="password"
  placeholder="Enter Password"
  required
/>           
            <button className="start" type="submit">Login</button>
          </form>
          <p>Don't have an account?</p>
          <button className="login" onClick={() => setPage('signup')}>
            Create Account
          </button>
          <p>
            <button className="login" onClick={() => setPage('home')}>
              Back to Home
            </button>
          </p>
        </div>
      )}

      {page === 'signup' && (
        <div className="auth-container">
        <h1>Create Your Account</h1> 
        
<form onSubmit={async (e) => {
  e.preventDefault();

  const formData = new FormData(e.currentTarget);

  const full_name = formData.get("full_name");
  const email = formData.get("email");
  const password = formData.get("password");

  try {
    const response = await fetch("http://localhost:5000/api/signup", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ full_name, email, password })
    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.message);
      return;
    }

    alert("Signup successful! Please login.");
    setPage("login");

  } catch (error) {
    console.error("Signup error:", error);
    alert("Backend connection failed!");
  }
}}>
  
            <input type="text" name="full_name" placeholder="Enter Full Name" required />
            <input type="email" name="email" placeholder="Enter Email" required />
           <input type="password" name="password" placeholder="Create Password" required />
            <button className="start" type="submit">Sign Up</button>
          </form>
          <p>Already have an account?</p>
          <button className="login" onClick={() => setPage('login')}>
            Login
          </button>
          <p>
            <button className="login" onClick={() => setPage('home')}>
              Back to Home
            </button>
          </p>
        </div>
      )}
      {page === 'quiz' && (
  <div className="dashboard">
    <h1>Subject-wise Quiz</h1>
    <p>Select a subject to start your quiz.</p>

    <div className="cards">
      <div
  className="card"
  onClick={() => {
    setSelectedSubject('Python')
    setPage('questions')
  }}
>
  <h3>Python</h3>
  <p>Subject-wise Quiz</p>
</div>

      <div
  className="card"
  onClick={() => {
    setSelectedSubject('Java')
    setPage('questions')
  }}
>
  <h3>Java</h3>
  <p>Subject-wise Quiz</p>
</div>

      <div
  className="card"
  onClick={() => {
    setSelectedSubject('JavaScript')
    setPage('questions')
  }}
>
  <h3>JavaScript</h3>
  <p>Subject-wise Quiz</p>
</div>

     <div
  className="card"
  onClick={() => {
    setSelectedSubject('HTML & CSS')
    setPage('questions')
  }}
>
  <h3>HTML & CSS</h3>
  <p>Subject-wise Quiz</p>
</div>
</div>
    <button onClick={() => setPage('dashboard')}>
      Back to Dashboard
    </button>
  </div>
)}

{page === 'questions' && (
  <div className="dashboard">
    <h1>{selectedSubject} Quiz</h1>

    {showResult ? (
      <div className="result">
        <h2>Quiz Completed! 🎉</h2>
        <h3>Your Score: {score} / {questions.length}</h3>
        <h3>
  Percentage: {Math.round((score / questions.length) * 100)}%
</h3>
      <button onClick={() => setPage('dashboard')}>
  Back to Dashboard
</button>
      </div>
    ) : (
      <div className="quiz-box">
        <h3>
          Question {questionIndex + 1} of {questions.length}
        </h3>

        <h2>{questions[questionIndex].question}</h2>

        {questions[questionIndex].options.map((option, index) => (
          <button
            key={index}
            className={selectedAnswer === option ? 'selected-option' : 'option'}
            onClick={() => setSelectedAnswer(option)}
          >
            {option}
          </button>
        ))}

        <button
          disabled={!selectedAnswer}
          onClick={async () => {
            if (selectedAnswer === questions[questionIndex].answer) {
              setScore(prev => prev + 1)
            }
if (questionIndex === questions.length - 1) {
    const finalScore = score + (
        selectedAnswer === questions[questionIndex].answer ? 1 : 0
    );

    const token = localStorage.getItem("quizifyToken");

    try {
        const response = await fetch(
            "http://localhost:5000/api/results",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    subject: selectedSubject,
                    score: finalScore,
                    total_questions: questions.length
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Result save failed");
        }

    } catch (error) {
        console.error("Result Save Error:", error);
        alert(error.message);
      }

    setShowResult(true);

} else {
    setQuestionIndex(prev => prev + 1)
    setSelectedAnswer('')
}
           
          }}
        >
          {questionIndex === questions.length - 1
            ? 'Finish Quiz'
            : 'Next Question'}
        </button>
      </div>
    )}

  </div>
)}
    </div>
  )
}

export default App
