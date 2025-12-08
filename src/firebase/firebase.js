// firebase.js (chuẩn nhất 2025 cho React Native)

import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  initializeAuth,
  getReactNativePersistence,
} from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyDi-7u19UwWS44d0cQMLl0Fd3Zp2UWE-Mc",
  authDomain: "nha-may-nuoc-da.firebaseapp.com",
  databaseURL: "https://nha-may-nuoc-da-default-rtdb.firebaseio.com",
  projectId: "nha-may-nuoc-da",
  storageBucket: "nha-may-nuoc-da.firebasestorage.app",
  messagingSenderId: "736425558490",
  appId: "1:736425558490:web:4491dd29867e60d74d80e3",
  measurementId: "G-QX557T28LW",
};

// 🔥 Khởi tạo App
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// 🔥 Auth chuẩn (cho React Native phải có persistence)
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(AsyncStorage),
});

// 🔥 Database
const db = getDatabase(app);

export { app, auth, db };
