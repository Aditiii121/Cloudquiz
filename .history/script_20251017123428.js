// Import Firebase modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getStorage, ref, uploadBytes, getDownloadURL, deleteObject } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js";

// 🔧 Replace this with your Firebase config
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAJ42C1myz4bP852MIuYzImS7u27_JDOC4",
  authDomain: "cloudquiz-f1d67.firebaseapp.com",
  projectId: "cloudquiz-f1d67",
  storageBucket: "cloudquiz-f1d67.firebasestorage.app",
  messagingSenderId: "573552321867",
  appId: "1:573552321867:web:a6d91ea0e08a91f27e74ce",
  measurementId: "G-HBD3M2223C"
};


// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);

// HTML elements
const userSection = document.getElementById("userSection");
const quizSection = document.getElementById("quizSection");
const resultSection = document.getElementById("resultSection");
const questionText = document.getElementById("questionText");
const optionsDiv = document.getElementById("options");
const resultText = document.getElementById("resultText");
const quizSelect = document.getElementById("quizSelect");
const progressBar = document.getElementById("progressBar");
const progressText = document.getElementById("progressText");
const timerEl = document.getElementById("timer-text");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");

// Admin elements
const adminKeyInput = document.getElementById("adminKey");
const totalAttemptsEl = document.getElementById("totalAttempts");
const averageScoreEl = document.getElementById("averageScore");
const bestScoreEl = document.getElementById("bestScore");
const adminStats = document.getElementById("adminStats");
const resultsWrap = document.getElementById("resultsWrap");
const resultsTableBody = document.querySelector("#resultsTable tbody");
const breakdownDiv = document.getElementById("breakdown");

// Quiz state
let username = "";
let currentQuestion = 0;
let score = 0;
let questions = [];
let selectedAnswers = [];
let quizId = "cloud_basics";
let timerId = null;
let timeRemainingMs = 10 * 60 * 1000; // 10 minutes
let startTime = null;
let flaggedQuestions = new Set();
let hintsUsed = 0;

// Authentication state
let currentUser = null;
let userRole = 'student'; // 'student', 'admin', 'instructor'

const ADMIN_KEY = "VIT_AdminKey_2025ava@123"; // Replace in production

// Default questions with hints
const DEFAULT_QUESTIONS = [
  {
    question: "What is Cloud Computing?",
    options: [
      "On-demand delivery of computing services over the internet",
      "A programming language",
      "A physical server in your office",
      "A type of database"
    ],
    answer: "On-demand delivery of computing services over the internet",
    hint: "Think about services you can access over the internet without owning the hardware."
  },
  {
    question: "Which is NOT a cloud service model?",
    options: ["IaaS", "PaaS", "SaaS", "Naas"],
    answer: "Naas",
    hint: "The three main service models are Infrastructure, Platform, and Software as a Service."
  },
  {
    question: "Which provider is NOT a major public cloud?",
    options: ["AWS", "Azure", "GCP", "MySQL"],
    answer: "MySQL",
    hint: "MySQL is a database system, not a cloud provider. Think of the big three cloud platforms."
  },
  {
    question: "SaaS typically provides",
    options: [
      "Virtual machines",
      "Complete applications over the internet",
      "Developer runtimes only",
      "Networking routers"
    ],
    answer: "Complete applications over the internet",
    hint: "SaaS stands for Software as a Service - think Gmail, Office 365, or Salesforce."
  },
  {
    question: "Which is a benefit of cloud computing?",
    options: ["High upfront cost", "Elastic scalability", "Manual scaling", "Rigid capacity"],
    answer: "Elastic scalability",
    hint: "Cloud computing allows you to scale resources up or down based on demand automatically."
  },
  {
    question: "Which is a deployment model?",
    options: ["Hybrid Cloud", "NoSQL", "DevOps", "Git"],
    answer: "Hybrid Cloud",
    hint: "Deployment models describe how cloud services are deployed: Public, Private, Hybrid, or Community."
  },
  {
    question: "PaaS mainly targets",
    options: ["End-users", "Network admins", "Developers", "Accountants"],
    answer: "Developers",
    hint: "Platform as a Service provides development environments and tools for software developers."
  },
  {
    question: "IaaS gives you",
    options: [
      "Fully managed applications",
      "Virtualized compute, storage, and networking",
      "Only databases",
      "Only CI/CD"
    ],
    answer: "Virtualized compute, storage, and networking",
    hint: "Infrastructure as a Service provides the basic building blocks of cloud IT."
  },
  {
    question: "Which is serverless compute?",
    options: ["EC2", "Cloud Functions/Lambda", "S3", "RDS"],
    answer: "Cloud Functions/Lambda",
    hint: "Serverless means you don't manage servers - the cloud provider handles everything automatically."
  },
  {
    question: "Multi-region deployments improve",
    options: ["Latency and resilience", "Only cost", "Schema design", "Local storage"],
    answer: "Latency and resilience",
    hint: "Multiple regions help with disaster recovery and reduce latency for users worldwide."
  }
];

// Authentication functions
async function signUp(email, password, displayName) {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    // Save user profile to Firestore
    await addDoc(collection(db, "users"), {
      uid: user.uid,
      email: email,
      displayName: displayName,
      role: 'student',
      createdAt: new Date().toISOString()
    });
    
    showNotification("Account created successfully!", "success");
    return user;
  } catch (error) {
    showNotification(`Sign up failed: ${error.message}`, "error");
    throw error;
  }
}

async function signIn(email, password) {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    
    // Get user role from Firestore
    const userDoc = await getDocs(collection(db, "users"));
    userDoc.forEach((doc) => {
      const data = doc.data();
      if (data.uid === user.uid) {
        userRole = data.role || 'student';
      }
    });
    
    showNotification("Signed in successfully!", "success");
    return user;
  } catch (error) {
    showNotification(`Sign in failed: ${error.message}`, "error");
    throw error;
  }
}

async function signOutUser() {
  try {
    await signOut(auth);
    currentUser = null;
    userRole = 'student';
    showNotification("Signed out successfully!", "info");
    updateAuthUI();
  } catch (error) {
    showNotification(`Sign out failed: ${error.message}`, "error");
  }
}

// Storage functions
async function uploadCertificate(userName, score, percentage) {
  try {
    // Create certificate content
    const certificateData = {
      userName: userName,
      score: score,
      percentage: percentage,
      date: new Date().toISOString(),
      quizId: quizId
    };
    
    // Create a simple certificate as text
    const certificateText = `
CLOUDQUIZ CERTIFICATE
====================

This certifies that
${userName}
has successfully completed the Cloud Computing Assessment
with a score of ${score}/10 (${percentage}%)

Date: ${new Date().toLocaleDateString()}
Quiz: Cloud Computing Fundamentals

Certificate ID: ${Date.now()}
    `;
    
    // Convert to blob
    const blob = new Blob([certificateText], { type: 'text/plain' });
    const fileName = `certificate_${userName.replace(/\s+/g, '_')}_${Date.now()}.txt`;
    const storageRef = ref(storage, `certificates/${fileName}`);
    
    // Upload to Firebase Storage
    await uploadBytes(storageRef, blob);
    const downloadURL = await getDownloadURL(storageRef);
    
    // Save certificate info to Firestore
    await addDoc(collection(db, "certificates"), {
      ...certificateData,
      fileName: fileName,
      downloadURL: downloadURL,
      uploadedAt: new Date().toISOString()
    });
    
    return downloadURL;
  } catch (error) {
    console.error("Certificate upload failed:", error);
    showNotification("Certificate generation failed", "error");
    return null;
  }
}

async function uploadProfileImage(file, userId) {
  try {
    const fileName = `profile_${userId}_${Date.now()}.${file.name.split('.').pop()}`;
    const storageRef = ref(storage, `profile_images/${fileName}`);
    
    await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(storageRef);
    
    return downloadURL;
  } catch (error) {
    console.error("Profile image upload failed:", error);
    showNotification("Profile image upload failed", "error");
    return null;
  }
}

// Theme management
function toggleTheme() {
  const body = document.body;
  const themeIcon = document.getElementById('theme-icon');
  const currentTheme = body.getAttribute('data-theme');
  
  if (currentTheme === 'dark') {
    body.removeAttribute('data-theme');
    themeIcon.className = 'fas fa-moon';
  } else {
    body.setAttribute('data-theme', 'dark');
    themeIcon.className = 'fas fa-sun';
  }
  
  // Save theme preference
  localStorage.setItem('theme', body.getAttribute('data-theme') || 'light');
}

// Load theme on page load
function loadTheme() {
  const savedTheme = localStorage.getItem('theme');
  const themeIcon = document.getElementById('theme-icon');
  
  if (savedTheme === 'dark') {
    document.body.setAttribute('data-theme', 'dark');
    themeIcon.className = 'fas fa-sun';
  }
}

// Load questions from Firestore (fallback to defaults if none)
async function loadQuestions() {
  questions = [];
  const path = quizId === "cloud_basics" ? "questions_cloud_basics" : "questions";
  try {
    const querySnapshot = await getDocs(collection(db, path));
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      if (data && data.question && Array.isArray(data.options) && data.answer) {
        questions.push({ 
          question: data.question, 
          options: data.options, 
          answer: data.answer,
          hint: data.hint || "No hint available for this question."
        });
      }
    });
  } catch (e) {
    console.log("Using default questions");
  }
  if (questions.length === 0) {
    questions = DEFAULT_QUESTIONS.slice(0, 10);
  }
  selectedAnswers = new Array(questions.length).fill(null);
}

// Start quiz
window.startQuiz = async function() {
  username = document.getElementById("username").value.trim();
  if (username === "") {
    showNotification("Please enter your name!", "error");
    return;
  }
  
  quizId = quizSelect ? quizSelect.value : "cloud_basics";
  await loadQuestions();
  
  currentQuestion = 0;
  score = 0;
  timeRemainingMs = 10 * 60 * 1000;
  startTime = Date.now();
  flaggedQuestions.clear();
  hintsUsed = 0;
  
  userSection.classList.add("hidden");
  resultSection.classList.add("hidden");
  quizSection.classList.remove("hidden");
  
  updateProgress();
  updateStats();
  startTimer();
  showQuestion();
  
  // Animate quiz section
  quizSection.classList.add("fade-in");
}

// Show question
function showQuestion() {
  const q = questions[currentQuestion];
  questionText.textContent = q.question;
  optionsDiv.innerHTML = "";

  q.options.forEach((opt, index) => {
    const btn = document.createElement("button");
    btn.textContent = opt;
    btn.className = "option";
    btn.type = "button";
    
    if (selectedAnswers[currentQuestion] === opt) {
      btn.classList.add("selected");
    }
    
    btn.onclick = () => selectAnswer(opt);
    optionsDiv.appendChild(btn);
  });

  prevBtn.disabled = currentQuestion === 0;
  nextBtn.textContent = currentQuestion === questions.length - 1 ? "Submit Quiz" : "Next Question";
  nextBtn.innerHTML = currentQuestion === questions.length - 1 ? 
    'Submit Quiz <i class="fas fa-check"></i>' : 
    'Next Question <i class="fas fa-arrow-right"></i>';
  
  updateProgress();
  updateQuestionNumber();
}

// Select answer
function selectAnswer(selected) {
  selectedAnswers[currentQuestion] = selected;
  
  // Update visual selection
  const options = optionsDiv.querySelectorAll('.option');
  options.forEach(option => {
    option.classList.remove('selected');
    if (option.textContent === selected) {
      option.classList.add('selected');
    }
  });
  
  // Auto-advance after selection (optional)
  setTimeout(() => {
    if (currentQuestion < questions.length - 1) {
      nextQuestion();
    }
  }, 500);
}

// Next question
window.nextQuestion = function() {
  if (currentQuestion === questions.length - 1) {
    endQuiz();
    return;
  }
  currentQuestion++;
  showQuestion();
}

// Previous question
window.prevQuestion = function() {
  if (currentQuestion === 0) return;
  currentQuestion--;
  showQuestion();
}

// End quiz
async function endQuiz() {
  // Calculate score
  score = 0;
  for (let i = 0; i < questions.length; i++) {
    if (selectedAnswers[i] === questions[i].answer) score++;
  }
  
  stopTimer();
  const timeTaken = Math.floor((Date.now() - startTime) / 1000);
  const percentage = Math.round((score / questions.length) * 100);
  
  quizSection.classList.add("hidden");
  resultSection.classList.remove("hidden");
  
  // Update result display
  resultText.textContent = `Congratulations ${username}!`;
  document.getElementById("score-percentage").textContent = `${percentage}%`;
  document.getElementById("score-fraction").textContent = `${score}/${questions.length}`;
  document.getElementById("time-taken").textContent = formatTime(timeTaken);
  document.getElementById("final-accuracy").textContent = `${percentage}%`;
  document.getElementById("performance-level").textContent = getPerformanceLevel(percentage);
  
  // Update stats
  updateCorrectIncorrectCounts();
  
  // Show confetti for good scores
  if (percentage >= 80) {
    showConfetti();
  }
  
  renderBreakdown();
  
  // Save to Firebase and local storage
  const resultData = {
    name: username,
    quizId: quizId,
    score: score,
    total: questions.length,
    percent: percentage,
    timeTaken: timeTaken,
    hintsUsed: hintsUsed,
    flaggedQuestions: Array.from(flaggedQuestions),
    date: new Date().toISOString(),
    answers: selectedAnswers
  };
  
  try {
    await addDoc(collection(db, "results"), resultData);
    console.log("Saved to Firebase");
  } catch (e) {
    console.log("Could not save to Firebase, saving locally");
  }
  
  // Always save to local storage as backup
  saveResultLocally(resultData);
  
  // Animate result section
  resultSection.classList.add("fade-in");
}

// Restart quiz
window.restartQuiz = function() {
  location.reload();
}

// Review answers
window.reviewAnswers = function() {
  const breakdown = document.getElementById("breakdown");
  breakdown.scrollIntoView({ behavior: "smooth" });
}

// Update progress
function updateProgress() {
  const current = currentQuestion + 1;
  const total = questions.length || 10;
  progressText.textContent = `Question ${current} of ${total}`;
  const pct = Math.round((current / total) * 100);
  progressBar.style.width = pct + "%";
}

// Update question number
function updateQuestionNumber() {
  document.getElementById("question-number").textContent = currentQuestion + 1;
}

// Update stats
function updateStats() {
  const correct = selectedAnswers.slice(0, currentQuestion + 1).filter((answer, index) => 
    answer === questions[index]?.answer
  ).length;
  const incorrect = (currentQuestion + 1) - correct;
  const accuracy = currentQuestion > 0 ? Math.round((correct / (currentQuestion + 1)) * 100) : 0;
  
  document.getElementById("correct-count").textContent = correct;
  document.getElementById("incorrect-count").textContent = incorrect;
  document.getElementById("accuracy").textContent = `${accuracy}%`;
}

// Update correct/incorrect counts for result display
function updateCorrectIncorrectCounts() {
  const correct = selectedAnswers.filter((answer, index) => 
    answer === questions[index]?.answer
  ).length;
  const incorrect = questions.length - correct;
  
  document.getElementById("correct-count").textContent = correct;
  document.getElementById("incorrect-count").textContent = incorrect;
}

// Timer functions
function startTimer() {
  updateTimerText();
  if (timerId) clearInterval(timerId);
  timerId = setInterval(() => {
    timeRemainingMs -= 1000;
    updateTimerText();
    if (timeRemainingMs <= 0) {
      clearInterval(timerId);
      endQuiz();
    }
  }, 1000);
}

function stopTimer() {
  if (timerId) clearInterval(timerId);
  timerId = null;
}

function updateTimerText() {
  const totalSeconds = Math.max(0, Math.floor(timeRemainingMs / 1000));
  const m = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const s = String(totalSeconds % 60).padStart(2, "0");
  timerEl.textContent = `${m}:${s}`;
  
  // Change color when time is running low
  const timer = document.getElementById("timer");
  if (totalSeconds < 60) {
    timer.style.color = "var(--error-color)";
  } else if (totalSeconds < 180) {
    timer.style.color = "var(--warning-color)";
  } else {
    timer.style.color = "var(--warning-color)";
  }
}

// Show hint
window.showHint = function() {
  const currentQ = questions[currentQuestion];
  if (currentQ && currentQ.hint) {
    document.getElementById("hintText").textContent = currentQ.hint;
    document.getElementById("hintModal").classList.remove("hidden");
    hintsUsed++;
  }
}

// Close hint
window.closeHint = function() {
  document.getElementById("hintModal").classList.add("hidden");
}

// Flag question
window.flagQuestion = function() {
  flaggedQuestions.add(currentQuestion);
  showNotification("Question flagged for review", "info");
}

// Render breakdown
function renderBreakdown() {
  breakdownDiv.innerHTML = "";
  const list = document.createElement("ol");
  
  for (let i = 0; i < questions.length; i++) {
    const li = document.createElement("li");
    const isCorrect = selectedAnswers[i] === questions[i].answer;
    const isFlagged = flaggedQuestions.has(i);
    
    li.innerHTML = `
      <div class="qa ${isCorrect ? "correct" : "wrong"}">
        <div class="q">${questions[i].question}</div>
        <div class="a">Your answer: ${selectedAnswers[i] ?? "—"}</div>
        <div class="a">Correct answer: ${questions[i].answer}</div>
        ${isFlagged ? '<div class="flagged"><i class="fas fa-flag"></i> Flagged for review</div>' : ''}
      </div>
    `;
    list.appendChild(li);
  }
  breakdownDiv.appendChild(list);
}

// Admin functions
window.loadResults = async function() {
  const key = adminKeyInput.value.trim();
  if (key !== ADMIN_KEY) {
    showNotification(`Invalid admin key. Use: ${ADMIN_KEY}`, "error");
    adminKeyInput.style.borderColor = "var(--error-color)";
    adminKeyInput.focus();
    return;
  }
  
  adminKeyInput.style.borderColor = "var(--success-color)";
  
  // Show loading state
  adminStats.classList.remove("hidden");
  resultsWrap.classList.remove("hidden");
  totalAttemptsEl.textContent = "Loading...";
  averageScoreEl.textContent = "Loading...";
  bestScoreEl.textContent = "Loading...";
  
  resultsTableBody.innerHTML = "";
  let rows = [];
  
  try {
    const snap = await getDocs(collection(db, "results"));
    snap.forEach((doc) => {
      const r = doc.data();
      rows.push(r);
    });
    console.log("Loaded results from Firebase");
  } catch (e) {
    console.log("Could not load results from Firebase:", e);
    // Try local storage first, then demo data
    const localResults = getLocalResults();
    if (localResults.length > 0) {
      rows = localResults;
      console.log("Loaded results from local storage");
    } else {
      rows = getDemoResults();
      console.log("Showing demo results");
    }
  }
  
  if (rows.length === 0) {
    totalAttemptsEl.textContent = "0";
    averageScoreEl.textContent = "0%";
    bestScoreEl.textContent = "0";
    document.getElementById("avgTime").textContent = "0:00";
    
    // Show empty state message
    resultsTableBody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; padding: 2rem; color: var(--text-muted);">
          <i class="fas fa-inbox" style="font-size: 2rem; margin-bottom: 1rem; display: block;"></i>
          No quiz results found yet. Students need to complete quizzes first.
        </td>
      </tr>
    `;
    return;
  }
  
  // Sort by date desc
  rows.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  
  let totalPercent = 0;
  let best = 0;
  let totalTime = 0;
  
  rows.forEach((r) => {
    const percent = r.percent ?? Math.round(((r.score || 0) / (r.total || 1)) * 100);
    totalPercent += percent;
    if (r.score > best) best = r.score;
    if (r.timeTaken) totalTime += r.timeTaken;
    
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${r.name || "—"}</td>
      <td>${r.score ?? "—"}/${r.total ?? "—"}</td>
      <td>${percent}%</td>
      <td>${formatTime(r.timeTaken || 0)}</td>
      <td>${(r.date || "").replace("T", " ").slice(0, 16)}</td>
      <td>
        <button class="action-btn secondary" onclick="viewDetails('${r.name}', ${r.score}, ${r.total}, '${r.date}')">
          <i class="fas fa-eye"></i>
        </button>
      </td>
    `;
    resultsTableBody.appendChild(tr);
  });
  
  const avg = Math.round(totalPercent / rows.length);
  const avgTime = Math.round(totalTime / rows.length);
  
  totalAttemptsEl.textContent = String(rows.length);
  averageScoreEl.textContent = `${avg}%`;
  bestScoreEl.textContent = String(best);
  document.getElementById("avgTime").textContent = formatTime(avgTime);
  
  showNotification(`Loaded ${rows.length} quiz results`, "success");
}

// Local storage functions
function saveResultLocally(resultData) {
  try {
    const existingResults = JSON.parse(localStorage.getItem('quizResults') || '[]');
    existingResults.push(resultData);
    localStorage.setItem('quizResults', JSON.stringify(existingResults));
    console.log("Saved to local storage");
  } catch (e) {
    console.log("Could not save to local storage:", e);
  }
}

function getLocalResults() {
  try {
    return JSON.parse(localStorage.getItem('quizResults') || '[]');
  } catch (e) {
    console.log("Could not load from local storage:", e);
    return [];
  }
}

// Demo results for testing when no data is available
function getDemoResults() {
  return [
    {
      name: "John Doe",
      score: 8,
      total: 10,
      percent: 80,
      timeTaken: 420,
      date: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      name: "Jane Smith",
      score: 9,
      total: 10,
      percent: 90,
      timeTaken: 380,
      date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      name: "Mike Johnson",
      score: 7,
      total: 10,
      percent: 70,
      timeTaken: 520,
      date: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString()
    },
    {
      name: "Sarah Wilson",
      score: 10,
      total: 10,
      percent: 100,
      timeTaken: 350,
      date: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString()
    }
  ];
}

// View details
window.viewDetails = function(name, score, total, date) {
  showNotification(`Details for ${name}: ${score}/${total} on ${date}`, "info");
}

// Export results
window.exportResults = function() {
  showNotification("Export feature coming soon!", "info");
}

// Refresh results
window.refreshResults = function() {
  loadResults();
}

// Clear all results (admin function)
window.clearAllResults = function() {
  if (confirm("Are you sure you want to clear all quiz results? This cannot be undone.")) {
    try {
      localStorage.removeItem('quizResults');
      showNotification("All results cleared", "success");
      loadResults();
    } catch (e) {
      showNotification("Could not clear results", "error");
    }
  }
}

// Submit feedback
window.submitFeedback = function() {
  const rating = document.querySelector('input[name="rating"]:checked');
  const helpful = document.querySelector('input[name="helpful"]:checked');
  const improvement = document.getElementById("improvement-feedback").value;
  
  if (!rating) {
    showNotification("Please rate the quiz", "error");
    return;
  }
  
  // Save feedback (you can implement Firebase storage here)
  console.log("Feedback submitted:", { rating: rating.value, helpful: helpful?.value, improvement });
  showNotification("Thank you for your feedback!", "success");
  
  // Clear form
  document.querySelectorAll('input[name="rating"]').forEach(input => input.checked = false);
  document.querySelectorAll('input[name="helpful"]').forEach(input => input.checked = false);
  document.getElementById("improvement-feedback").value = "";
}

// Download certificate
window.downloadCertificate = async function() {
  const percentage = Math.round((score / questions.length) * 100);
  if (percentage >= 70) {
    try {
      showNotification("Generating certificate...", "info");
      const downloadURL = await uploadCertificate(username, score, percentage);
      if (downloadURL) {
        // Create download link
        const link = document.createElement('a');
        link.href = downloadURL;
        link.download = `CloudQuiz_Certificate_${username.replace(/\s+/g, '_')}.txt`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showNotification("Certificate downloaded successfully!", "success");
      }
    } catch (error) {
      showNotification("Certificate generation failed", "error");
    }
  } else {
    showNotification("You need at least 70% to download a certificate", "warning");
  }
}

// Utility functions
function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function getPerformanceLevel(percentage) {
  if (percentage >= 90) return "Expert";
  if (percentage >= 80) return "Advanced";
  if (percentage >= 70) return "Intermediate";
  if (percentage >= 60) return "Beginner";
  return "Needs Practice";
}

function showNotification(message, type = "info") {
  // Create notification element
  const notification = document.createElement("div");
  notification.className = `notification notification-${type}`;
  notification.innerHTML = `
    <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : type === 'warning' ? 'exclamation-triangle' : 'info-circle'}"></i>
    <span>${message}</span>
  `;
  
  // Add styles
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: var(--bg-primary);
    color: var(--text-primary);
    padding: 1rem 1.5rem;
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
    border-left: 4px solid var(--${type === 'success' ? 'success' : type === 'error' ? 'error' : type === 'warning' ? 'warning' : 'primary'}-color);
    z-index: 1001;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    animation: slideIn 0.3s ease;
    max-width: 400px;
  `;
  
  document.body.appendChild(notification);
  
  // Remove after 3 seconds
  setTimeout(() => {
    notification.style.animation = "fadeOut 0.3s ease";
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

function showConfetti() {
  const confetti = document.getElementById("confetti");
  confetti.classList.remove("hidden");
  
  // Create confetti particles
  for (let i = 0; i < 50; i++) {
    const particle = document.createElement("div");
    particle.style.cssText = `
      position: absolute;
      width: 10px;
      height: 10px;
      background: ${['#3b82f6', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b'][Math.floor(Math.random() * 5)]};
      left: ${Math.random() * 100}%;
      top: -10px;
      animation: confettiFall ${2 + Math.random() * 3}s linear forwards;
      border-radius: 50%;
    `;
    confetti.appendChild(particle);
    
    setTimeout(() => particle.remove(), 5000);
  }
  
  setTimeout(() => confetti.classList.add("hidden"), 5000);
}

// Add confetti animation
const style = document.createElement("style");
style.textContent = `
  @keyframes confettiFall {
    to {
      transform: translateY(100vh) rotate(720deg);
    }
  }
  
  @keyframes fadeOut {
    from { opacity: 1; transform: translateX(0); }
    to { opacity: 0; transform: translateX(100%); }
  }
`;
document.head.appendChild(style);

// Authentication UI functions
function updateAuthUI() {
  const authSection = document.getElementById('authSection');
  const userProfile = document.getElementById('userProfile');
  
  if (currentUser) {
    if (authSection) authSection.classList.add('hidden');
    if (userProfile) {
      userProfile.classList.remove('hidden');
      document.getElementById('userDisplayName').textContent = currentUser.displayName || currentUser.email;
      document.getElementById('userRole').textContent = userRole.charAt(0).toUpperCase() + userRole.slice(1);
    }
  } else {
    if (authSection) authSection.classList.remove('hidden');
    if (userProfile) userProfile.classList.add('hidden');
  }
}

// Initialize authentication state listener
onAuthStateChanged(auth, (user) => {
  currentUser = user;
  if (user) {
    // Get user role from Firestore
    getDocs(collection(db, "users")).then((querySnapshot) => {
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        if (data.uid === user.uid) {
          userRole = data.role || 'student';
          updateAuthUI();
        }
      });
    });
  } else {
    userRole = 'student';
    updateAuthUI();
  }
});

// Initialize app
document.addEventListener('DOMContentLoaded', function() {
  loadTheme();
  updateAuthUI();
  
  // Add smooth scrolling
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      document.querySelector(this.getAttribute('href')).scrollIntoView({
        behavior: 'smooth'
      });
    });
  });
  
  // Add keyboard navigation
  document.addEventListener('keydown', function(e) {
    if (quizSection.classList.contains('hidden')) return;
    
    if (e.key === 'ArrowRight' || e.key === 'Enter') {
      nextQuestion();
    } else if (e.key === 'ArrowLeft') {
      prevQuestion();
    } else if (e.key >= '1' && e.key <= '4') {
      const options = optionsDiv.querySelectorAll('.option');
      const index = parseInt(e.key) - 1;
      if (options[index]) {
        options[index].click();
      }
    }
  });
  
  // Add click outside to close modal
  document.addEventListener('click', function(e) {
    const modal = document.getElementById('hintModal');
    if (e.target === modal) {
      closeHint();
    }
  });
  
  // Add form validation
  const usernameInput = document.getElementById('username');
  if (usernameInput) {
    usernameInput.addEventListener('input', function() {
      if (this.value.trim().length > 0) {
        this.style.borderColor = 'var(--success-color)';
      } else {
        this.style.borderColor = 'var(--border-color)';
      }
    });
  }
});

// Make functions globally available
window.toggleTheme = toggleTheme;
window.startQuiz = startQuiz;
window.nextQuestion = nextQuestion;
window.prevQuestion = prevQuestion;
window.restartQuiz = restartQuiz;
window.reviewAnswers = reviewAnswers;
window.showHint = showHint;
window.closeHint = closeHint;
window.flagQuestion = flagQuestion;
window.loadResults = loadResults;
window.viewDetails = viewDetails;
window.exportResults = exportResults;
window.refreshResults = refreshResults;
window.submitFeedback = submitFeedback;
window.downloadCertificate = downloadCertificate;
window.signUp = signUp;
window.signIn = signIn;
window.signOutUser = signOutUser;

// Authentication UI handlers
window.showAuthTab = function(tab) {
  const signinForm = document.getElementById('signinForm');
  const signupForm = document.getElementById('signupForm');
  const tabs = document.querySelectorAll('.auth-tab');
  
  tabs.forEach(t => t.classList.remove('active'));
  event.target.classList.add('active');
  
  if (tab === 'signin') {
    signinForm.classList.remove('hidden');
    signupForm.classList.add('hidden');
  } else {
    signinForm.classList.add('hidden');
    signupForm.classList.remove('hidden');
  }
};

window.handleSignIn = async function() {
  const email = document.getElementById('signinEmail').value.trim();
  const password = document.getElementById('signinPassword').value;
  
  if (!email || !password) {
    showNotification("Please fill in all fields", "error");
    return;
  }
  
  try {
    await signIn(email, password);
    document.getElementById('signinEmail').value = '';
    document.getElementById('signinPassword').value = '';
  } catch (error) {
    console.error("Sign in error:", error);
  }
};

window.handleSignUp = async function() {
  const name = document.getElementById('signupName').value.trim();
  const email = document.getElementById('signupEmail').value.trim();
  const password = document.getElementById('signupPassword').value;
  
  if (!name || !email || !password) {
    showNotification("Please fill in all fields", "error");
    return;
  }
  
  if (password.length < 6) {
    showNotification("Password must be at least 6 characters", "error");
    return;
  }
  
  try {
    await signUp(email, password, name);
    document.getElementById('signupName').value = '';
    document.getElementById('signupEmail').value = '';
    document.getElementById('signupPassword').value = '';
  } catch (error) {
    console.error("Sign up error:", error);
  }
};

// Infrastructure monitoring functions
window.refreshInfrastructure = function() {
  showNotification("Infrastructure metrics refreshed", "info");
  // Simulate real-time updates
  const metrics = document.querySelectorAll('.metric-value');
  metrics.forEach(metric => {
    if (metric.textContent.includes('%')) {
      const currentValue = parseInt(metric.textContent);
      const newValue = Math.max(10, Math.min(90, currentValue + (Math.random() - 0.5) * 10));
      metric.textContent = Math.round(newValue) + '%';
      
      // Update progress bar
      const progressBar = metric.parentElement.querySelector('.progress-fill');
      if (progressBar) {
        progressBar.style.width = Math.round(newValue) + '%';
      }
    }
  });
};

window.exportInfrastructureReport = function() {
  const reportData = {
    timestamp: new Date().toISOString(),
    compute: {
      cpu: "45%",
      memory: "62%",
      instances: "3/5"
    },
    database: {
      connections: "30%",
      responseTime: "45ms",
      storage: "2.3GB / 10GB"
    },
    network: {
      bandwidth: "78%",
      connections: "1,247",
      securityEvents: "0"
    },
    services: {
      hosting: "Online",
      database: "Online",
      storage: "Online",
      auth: "Online"
    }
  };
  
  const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `infrastructure_report_${Date.now()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  
  showNotification("Infrastructure report exported", "success");
};