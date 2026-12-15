// =====================================================================
// KONFIGURASI FIREBASE REALTIME FIRESTORE
// AGRICULTURAL ENGINEERING OPEN TECHNOLOGY INNOVATION - INSTIPER
// =====================================================================
import { initializeApp, getApps, getApp } from "firebase/app";
import { 
  getFirestore, 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc,
  onSnapshot, 
  query, 
  orderBy,
  serverTimestamp 
} from "firebase/firestore";

// Cek konfigurasi dari LocalStorage (jika diinput lewat UI Admin) atau dari VITE environment variable
const getStoredConfig = () => {
  try {
    const custom = localStorage.getItem("instiper_firebase_config");
    if (custom) {
      return JSON.parse(custom);
    }
  } catch (e) {
    console.warn("Gagal membaca custom firebase config dari localStorage", e);
  }
  return null;
};

const storedConfig = getStoredConfig();

export const defaultFirebaseConfig = {
  apiKey: storedConfig?.apiKey || import.meta.env.VITE_FIREBASE_API_KEY || "",
  authDomain: storedConfig?.authDomain || import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "",
  projectId: storedConfig?.projectId || import.meta.env.VITE_FIREBASE_PROJECT_ID || "",
  storageBucket: storedConfig?.storageBucket || import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: storedConfig?.messagingSenderId || import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: storedConfig?.appId || import.meta.env.VITE_FIREBASE_APP_ID || ""
};

export const isFirebaseConfigured = () => {
  const cfg = defaultFirebaseConfig;
  return Boolean(cfg.apiKey && cfg.projectId && !cfg.apiKey.includes("DummyKey"));
};

let app = null;
let db = null;

if (isFirebaseConfigured()) {
  try {
    app = getApps().length === 0 ? initializeApp(defaultFirebaseConfig) : getApp();
    db = getFirestore(app);
    console.log("✅ Firebase Firestore terhubung sukses!");
  } catch (error) {
    console.error("❌ Gagal inisialisasi Firebase:", error);
  }
} else {
  console.info("ℹ️ Berjalan dalam mode Hybrid/Local Realtime Storage (Firebase API key belum diset). Aplikasi tetap berfungsi penuh!");
}

export { app, db, collection, doc, setDoc, deleteDoc, getDoc, getDocs, updateDoc, onSnapshot, query, orderBy, serverTimestamp };
