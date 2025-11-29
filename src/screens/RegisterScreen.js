import React, { useContext, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { AuthContext } from "../contexts/AuthContext";
import { db } from "../firebase/firebase";
import { ref, set, get, child } from "firebase/database";

const BRAND_PRIMARY = "#1ABC9C"; // xanh ngọc
const BRAND_ACCENT = "#16A085";  // xanh đậm nhấn
const CARD_BG = "rgba(255,255,255,0.92)";
const TEXT_GRAY = "#555";

export default function RegisterScreen() {
  const { signUp } = useContext(AuthContext);
  const navigation = useNavigation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);

  const validateGmail = (email) => {
    const gmailRegex = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;
    return gmailRegex.test(email);
  };

  const handleRegister = async () => {
    if (!email || !password || !name) {
      Alert.alert("Lỗi", "Vui lòng nhập đầy đủ thông tin!");
      return;
    }
    if (!validateGmail(email)) {
      Alert.alert("Lỗi", "Email phải có định dạng hợp lệ và kết thúc bằng '@gmail.com'!");
      return;
    }
    if (password.length < 6) {
      Alert.alert("Lỗi", "Mật khẩu phải có ít nhất 6 ký tự!");
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert("Lỗi", "Mật khẩu nhập lại không khớp!");
      return;
    }

    try {
      setLoading(true);

      // 🔍 Kiểm tra email đã tồn tại trong Realtime Database
      const dbRef = ref(db);
      const snapshot = await get(child(dbRef, "users"));
      if (snapshot.exists()) {
        const users = snapshot.val();
        const emailExists = Object.values(users).some((u) => u.email === email);
        if (emailExists) {
          Alert.alert("Lỗi", "Email này đã được đăng ký, vui lòng chọn email khác!");
          setLoading(false);
          return;
        }
      }

      // ✅ Tạo tài khoản Firebase Auth
      const userCredential = await signUp(email, password);
      const uid = userCredential.user.uid;

      // ✅ Lưu thông tin vào Realtime Database
      await set(ref(db, "users/" + uid), {
        name,
        address,
        phone,
        email,
        role: "customer",
        createdAt: Date.now(),
      });

      Alert.alert("🎉 Thành công", "Đăng ký thành công, mời bạn đăng nhập!");
      navigation.replace("Login");
    } catch (err) {
      if (err.code === "auth/email-already-in-use") {
        Alert.alert("Lỗi", "Email này đã được đăng ký!");
      } else {
        Alert.alert("Lỗi đăng ký", err.message || "Đã xảy ra lỗi hệ thống.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <ImageBackground
      source={{
        uri: "https://i.pinimg.com/originals/62/b3/0b/62b30b9c07c97a1324b8e33c7e9cb86e.jpg",
      }}
      style={styles.bg}
      blurRadius={4}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
      >
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}>
          <View style={styles.card}>
            <Text style={styles.logoIcon}>🧊</Text>
            <Text style={styles.title}>NƯỚC ĐÁ MINH ĐỨC</Text>

            <TextInput
              placeholder="Họ tên"
              value={name}
              onChangeText={setName}
              style={styles.input}
              placeholderTextColor="#999"
            />
            <TextInput
              placeholder="Địa chỉ"
              value={address}
              onChangeText={setAddress}
              style={styles.input}
              placeholderTextColor="#999"
            />
            <TextInput
              placeholder="Số điện thoại"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              style={styles.input}
              placeholderTextColor="#999"
            />
            <TextInput
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
              placeholderTextColor="#999"
            />
            <TextInput
              placeholder="Mật khẩu"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              style={styles.input}
              placeholderTextColor="#999"
            />
            <TextInput
              placeholder="Nhập lại mật khẩu"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              style={styles.input}
              placeholderTextColor="#999"
            />

            {loading ? (
              <ActivityIndicator
                size="large"
                color={BRAND_ACCENT}
                style={{ marginVertical: 15 }}
              />
            ) : (
              <>
                <TouchableOpacity style={styles.registerBtn} onPress={handleRegister}>
                  <Text style={styles.registerBtnText}>Đăng ký</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.loginLink}
                  onPress={() => navigation.replace("Login")}
                >
                  <Text style={styles.loginText}>
                    Đã có tài khoản?{" "}
                    <Text style={styles.loginTextHighlight}>Đăng nhập ngay</Text>
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, justifyContent: "center" },
  container: { flex: 1, justifyContent: "center", padding: 30 },
  card: {
    backgroundColor: CARD_BG,
    borderRadius: 20,
    padding: 30,
    shadowColor: "#16A085",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 6,
  },
  logoIcon: {
    fontSize: 50,
    textAlign: "center",
    marginBottom: 5,
    color: BRAND_PRIMARY,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    textAlign: "center",
    color: BRAND_ACCENT,
    marginBottom: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: "#d9f2ef",
    borderRadius: 10,
    paddingVertical: 14,
    paddingHorizontal: 15,
    fontSize: 16,
    marginBottom: 15,
    backgroundColor: "#fff",
  },
  registerBtn: {
    backgroundColor: BRAND_PRIMARY,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 10,
    shadowColor: BRAND_PRIMARY,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 5,
    elevation: 5,
  },
  registerBtnText: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
  },
  loginLink: { marginTop: 15 },
  loginText: { textAlign: "center", color: "#666", fontSize: 15 },
  loginTextHighlight: { color: BRAND_ACCENT, fontWeight: "700" },
});
