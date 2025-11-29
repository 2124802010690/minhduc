import React, { createContext, useState, useEffect } from "react";
import { auth, db } from "../firebase/firebase";
import { ref, get, set } from "firebase/database";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
} from "firebase/auth";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // 🔹 Theo dõi trạng thái đăng nhập (chỉ cho user có trong DB)
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const userRef = ref(db, "users/" + currentUser.uid);
        const snapshot = await get(userRef);

        if (snapshot.exists()) {
          // ✅ Có dữ liệu user trong DB → cho phép đăng nhập
          setUser({ uid: currentUser.uid, ...snapshot.val() });
        } else {
          // ❌ Không có trong DB → đăng xuất và chặn truy cập
          await firebaseSignOut(auth);
          setUser(null);
          console.warn("⚠️ Người dùng chưa được thêm vào Database, tự động đăng xuất.");
        }
      } catch (error) {
        console.error("❌ Lỗi khi tải dữ liệu người dùng:", error);
        await firebaseSignOut(auth);
        setUser(null);
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // 🔹 Đăng nhập (chỉ cho phép user có trong DB)
  const signIn = async (email, password) => {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const uid = userCredential.user.uid;

    const snapshot = await get(ref(db, "users/" + uid));

    if (!snapshot.exists()) {
      // ❌ Không có trong DB → chặn luôn
      await firebaseSignOut(auth);
      throw new Error("Tài khoản chưa được kích hoạt trong hệ thống.");
    }

    // ✅ Cho phép đăng nhập
    setUser({ uid, ...snapshot.val() });
  };

  // 🔹 Đăng ký (tự động thêm user mới vào DB)
  const signUp = async (email, password) => {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const uid = userCredential.user.uid;

    // ✅ Tạo user mặc định trong DB
    const defaultUser = { email, role: "customer" };
    await set(ref(db, "users/" + uid), defaultUser);

    setUser({ uid, ...defaultUser });
  };

  // 🔹 Đăng xuất
  const signOut = async () => {
    await firebaseSignOut(auth);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, signIn, signUp, signOut, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
