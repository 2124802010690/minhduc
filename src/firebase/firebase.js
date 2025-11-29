import { initializeApp, getApps, getApp } from "firebase/app";
import {
  initializeAuth,
  getReactNativePersistence,
} from "firebase/auth";
import ReactNativeAsyncStorage from "@react-native-async-storage/async-storage";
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

// 🔹 Nếu app chưa được khởi tạo thì khởi tạo mới
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// ✅ Luôn khởi tạo Auth với AsyncStorage persistence
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage),
});

// ✅ Khởi tạo Database
const db = getDatabase(app);

export { app, auth, db };
