// Minimal auth-only bootstrap that reuses Firebase setup from main script
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// IMPORTANT: keep in sync with script.js
const firebaseConfig = {
  apiKey: "AIzaSyAJ42C1myz4bP852MIuYzImS7u27_JDOC4",
  authDomain: "cloudquiz-f1d67.firebaseapp.com",
  projectId: "cloudquiz-f1d67",
  storageBucket: "cloudquiz-f1d67.firebasestorage.app",
  messagingSenderId: "573552321867",
  appId: "1:573552321867:web:a6d91ea0e08a91f27e74ce",
  measurementId: "G-HBD3M2223C"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

function showNotification(message, type = "info") {
  const el = document.createElement('div');
  el.className = `notification notification-${type}`;
  el.style.cssText = `position:fixed;top:20px;right:20px;background:#fff;color:#111;padding:1rem 1.5rem;border-radius:12px;box-shadow:0 10px 15px -3px rgb(0 0 0 / 0.1);z-index:1001;display:flex;gap:.75rem;align-items:center;`;
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2500);
}

// Tab switcher
window.showAuthTab = function(tab) {
  const signinForm = document.getElementById('signinForm');
  const signupForm = document.getElementById('signupForm');
  const tabs = document.querySelectorAll('.auth-tab');
  tabs.forEach(t => t.classList.remove('active'));
  event.target.classList.add('active');
  if (tab === 'signin') { signinForm.classList.remove('hidden'); signupForm.classList.add('hidden'); }
  else { signinForm.classList.add('hidden'); signupForm.classList.remove('hidden'); }
}

window.handleSignIn = async function() {
  const email = document.getElementById('signinEmail').value.trim();
  const password = document.getElementById('signinPassword').value;
  if (!email || !password) { showNotification('Please fill in all fields', 'error'); return; }
  try {
    await signInWithEmailAndPassword(auth, email, password);
    showNotification('Signed in', 'success');
    window.location.href = 'index.html';
  } catch (e) {
    showNotification(e.message || 'Sign in failed', 'error');
  }
}

window.handleSignUp = async function() {
  const name = document.getElementById('signupName').value.trim();
  const email = document.getElementById('signupEmail').value.trim();
  const password = document.getElementById('signupPassword').value;
  if (!name || !email || !password) { showNotification('Please fill in all fields', 'error'); return; }
  if (password.length < 6) { showNotification('Password must be at least 6 characters', 'error'); return; }
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await addDoc(collection(db, 'users'), { uid: cred.user.uid, email, displayName: name, role: 'student', createdAt: new Date().toISOString() });
    showNotification('Account created', 'success');
    window.location.href = 'index.html';
  } catch (e) {
    showNotification(e.message || 'Sign up failed', 'error');
  }
}

// Redirect to index if already signed in
onAuthStateChanged(auth, (user) => {
  if (user) {
    window.location.replace('index.html');
  }
});

// Theme toggle reuse
window.toggleTheme = function() {
  const body = document.body;
  const themeIcon = document.getElementById('theme-icon');
  const currentTheme = body.getAttribute('data-theme');
  if (currentTheme === 'dark') { body.removeAttribute('data-theme'); themeIcon.className = 'fas fa-moon'; }
  else { body.setAttribute('data-theme', 'dark'); themeIcon.className = 'fas fa-sun'; }
  localStorage.setItem('theme', body.getAttribute('data-theme') || 'light');
}

document.addEventListener('DOMContentLoaded', () => {
  const savedTheme = localStorage.getItem('theme');
  const icon = document.getElementById('theme-icon');
  if (savedTheme === 'dark') { document.body.setAttribute('data-theme', 'dark'); if (icon) icon.className = 'fas fa-sun'; }
});


