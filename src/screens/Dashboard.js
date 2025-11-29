import React, { useContext, useEffect } from "react";
import { View, Text, Button } from "react-native";
import { AuthContext } from "../contexts/AuthContext";
import { db } from "../firebase/firebase";
import { ref, set, onValue } from "firebase/database";

export default function Dashboard() {
  const { user, signOut } = useContext(AuthContext);

  // Ghi dữ liệu user vào DB
  useEffect(() => {
    if (user) {
      set(ref(db, "users/" + user.id), {
        email: user.email,
        lastLogin: new Date().toISOString(),
      });
    }
  }, [user]);

  // Đọc dữ liệu ví dụ: thông báo từ admin
  useEffect(() => {
    const msgRef = ref(db, "messages/global");
    const unsubscribe = onValue(msgRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        console.log("Thông báo từ admin:", data);
      }
    });
    return () => unsubscribe();
  }, []);

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text style={{ fontSize: 22, marginBottom: 12 }}>
        Xin chào {user?.email}
      </Text>
      <Button title="Đăng xuất" onPress={signOut} />
    </View>
  );
}
