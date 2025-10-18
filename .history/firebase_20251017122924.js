// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyD7yUz7cS9aiczAKycuQun-JjeorGCmkLM",
  authDomain: "cloudquiz-bacea.firebaseapp.com",
  projectId: "cloudquiz-bacea",
  storageBucket: "cloudquiz-bacea.firebasestorage.app",
  messagingSenderId: "938069212339",
  appId: "1:938069212339:web:8caa2905c8fc94bf2e84c6",
  measurementId: "G-9YF62YV2TZ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);