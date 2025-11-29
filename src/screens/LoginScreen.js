import React, { useContext, useState } from "react";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../firebase/firebase";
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
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { AuthContext } from "../contexts/AuthContext";

const BRAND_PRIMARY = "#1ABC9C";
const BRAND_ACCENT = "#16A085";
const CARD_BG = "rgba(255,255,255,0.92)";
const TEXT_GRAY = "#555";

export default function LoginScreen() {
  const { signIn } = useContext(AuthContext);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const navigation = useNavigation();

const handleLogin = async () => {
  if (!email || !password) {
    Alert.alert("Lỗi", "Vui lòng nhập đầy đủ Email và Mật khẩu.");
    return;
  }

  try {
    setLoading(true);
    await signIn(email, password);
    setEmail("");
    setPassword("");
  } catch (err) {
    console.log("Firebase Login Error:", err);

    // 🟡 Nếu lỗi là tài khoản chưa kích hoạt
    if (
      err.message === "Tài khoản chưa được kích hoạt trong hệ thống." ||
      err.toString().includes("Tài khoản chưa được kích hoạt")
    ) {
      Alert.alert(
        "Tài khoản chưa được kích hoạt",
        "Tài khoản của bạn chưa được thêm vào hệ thống. Vui lòng liên hệ quản trị viên để được hỗ trợ."
      );
      setLoading(false);
      return;
    }

    let message = "Đã xảy ra lỗi hệ thống. Vui lòng thử lại.";

    switch (err.code) {
      case "auth/invalid-email":
        message = "Địa chỉ email không hợp lệ.";
        break;
      case "auth/user-not-found":
      case "auth/wrong-password":
      case "auth/invalid-credential":
        message = "Email hoặc mật khẩu không đúng. Vui lòng thử lại.";
        break;
      case "auth/too-many-requests":
        message =
          "Bạn đã nhập sai quá nhiều lần. Tài khoản tạm thời bị khóa, vui lòng thử lại sau.";
        break;
      case "auth/network-request-failed":
        message = "Không thể kết nối mạng. Vui lòng kiểm tra Internet.";
        break;
      default:
        message = err.message || message;
    }

    Alert.alert("Đăng nhập thất bại", message);
  } finally {
    setLoading(false);
  }
};

  const handleForgotPassword = async () => {
  if (!email) {
    Alert.alert("Thông báo", "Vui lòng nhập email trước khi đặt lại mật khẩu.");
    return;
  }

  try {
    setLoading(true);
    await sendPasswordResetEmail(auth, email);
    Alert.alert(
      "Gửi thành công",
      "Vui lòng kiểm tra hộp thư để đặt lại mật khẩu."
    );
  } catch (err) {
    console.log("Lỗi khi gửi email đặt lại mật khẩu:", err);
    let message = "Không thể gửi email đặt lại mật khẩu.";

    switch (err.code) {
      case "auth/invalid-email":
        message = "Địa chỉ email không hợp lệ.";
        break;
      case "auth/user-not-found":
        message = "Không tìm thấy tài khoản với email này.";
        break;
    }

    Alert.alert("Thất bại", message);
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
        <View style={styles.card}>
          <Text style={styles.logoIcon}>🧊</Text>
          <Text style={styles.title}>NƯỚC ĐÁ MINH ĐỨC</Text>

          <TextInput
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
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

          {loading ? (
            <ActivityIndicator
              size="large"
              color={BRAND_ACCENT}
              style={{ marginTop: 10, marginBottom: 15 }}
            />
          ) : (
            <>
              <TouchableOpacity style={styles.loginBtn} onPress={handleLogin}>
                <Text style={styles.loginText}>Đăng nhập</Text>
              </TouchableOpacity>

<TouchableOpacity style={styles.forgotPassword} onPress={handleForgotPassword}>
  <Text style={styles.forgotPasswordText}>Quên mật khẩu?</Text>
</TouchableOpacity>

{/* 
              <TouchableOpacity
                style={styles.registerLink}
                onPress={() => navigation.navigate("Register")}
              >
                <Text style={styles.registerText}>
                  Chưa có tài khoản?{" "}
                  <Text style={styles.registerTextHighlight}>Đăng ký ngay</Text>
                </Text>
              </TouchableOpacity> */}
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: {
    flex: 1,
    justifyContent: "center",
  },
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 30,
  },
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
    fontSize: 26,
    fontWeight: "800",
    textAlign: "center",
    color: BRAND_ACCENT,
    marginBottom: 5,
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
  loginBtn: {
    backgroundColor: BRAND_PRIMARY,
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 10,
    marginTop: 10,
    shadowColor: BRAND_PRIMARY,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 5,
    elevation: 5,
  },
  loginText: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
  },
  forgotPassword: {
    alignItems: "flex-end",
    marginBottom: 20,
  },
  forgotPasswordText: {
    color: BRAND_ACCENT,
    fontSize: 14,
    fontWeight: "600",
  },
  registerLink: {
    marginTop: 10,
  },
  // registerText: {
  //   textAlign: "center",
  //   color: "#666",
  //   fontSize: 15,
  // },
  // registerTextHighlight: {
  //   color: BRAND_ACCENT,
  //   fontWeight: "700",
  // },
});
