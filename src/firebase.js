import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getFunctions } from "firebase/functions";

const firebaseConfig = {
  apiKey: "AIzaSyDdX3smmGg-g7wFZcjXV0wYkDW86EfS0Pw",
  authDomain: "quick-kart-eb6ab.firebaseapp.com",
  projectId: "quick-kart-eb6ab",
  storageBucket: "quick-kart-eb6ab.firebasestorage.app",
  messagingSenderId: "1033489938231",
  appId: "1:1033489938231:web:d61ddd479ad0e1b9ca4cb2",
  measurementId: "G-XCH6VFSKKP",
};

const app = initializeApp(firebaseConfig);
getAnalytics(app);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const functions = getFunctions(app);