
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAkMQtZicJMTQNgAclJP-rkHLtOy1cMpG8",
  authDomain: "moneymate-81c44.firebaseapp.com",
  projectId: "moneymate-81c44",
  storageBucket: "moneymate-81c44.firebasestorage.app",
  messagingSenderId: "261641597848",
  appId: "1:261641597848:web:c79412f2b6e022eaa431ed"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
