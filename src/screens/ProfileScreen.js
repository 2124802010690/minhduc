import React, { useContext, useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { AuthContext } from "../contexts/AuthContext";
import { auth, db, storage } from "../firebase/firebase";
import { ref, get, update } from "firebase/database";
import { updateEmail, sendPasswordResetEmail } from "firebase/auth";
import { ref as sRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { Ionicons } from "@expo/vector-icons";

const PRIMARY = "#009688";
// 🌥️ Upload ảnh lên Cloudinary và trả về URL
const uploadToCloudinary = async (uri) => {
  const cloudName = "dvpwmvmrf"; // 🔹 ví dụ: "myapp123"
  const uploadPreset = "nmnd_preset"; // 🔹 preset bạn tạo trong Cloudinary

  const data = new FormData();
  data.append("file", {
    uri,
    type: "image/jpeg",
    name: "avatar.jpg",
  });
  data.append("upload_preset", uploadPreset);

  try {
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: "POST",
      body: data,
    });

    const result = await res.json();
    if (result.secure_url) {
      return result.secure_url; // ✅ link ảnh Cloudinary
    } else {
      throw new Error("Upload thất bại");
    }
  } catch (err) {
    console.error("❌ Lỗi upload Cloudinary:", err);
    throw err;
  }
};


export default function ProfileScreen() {
  const { user, signOut } = useContext(AuthContext);
  const [userData, setUserData] = useState(null);
  const [avatar, setAvatar] = useState(null);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  

  // 🔹 Lấy dữ liệu người dùng từ Firebase
  useEffect(() => {
    const fetchUserData = async () => {
      if (!user?.uid) return;

      try {
        const userRef = ref(db, "users/" + user.uid);
        const snapshot = await get(userRef);
        if (snapshot.exists()) {
          const data = snapshot.val();
          setUserData(data);
          setAvatar(data.avatar || null);
          setName(data.name || "");
          setPhone(data.phone || "");
          setEmail(data.email || user.email || "");
          setAddress(data.address || "");
        } else {
          Alert.alert("⚠️ Không tìm thấy thông tin người dùng!");
        }
      } catch (err) {
        console.error("Lỗi khi tải dữ liệu người dùng:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [user]);

  // 📷 Chọn ảnh đại diện
  const pickAvatar = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      return Alert.alert("⚠️ Không có quyền", "Vui lòng cấp quyền truy cập ảnh.");
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets?.length > 0) {
      setAvatar(result.assets[0].uri);
    }
  };



  // 💾 Cập nhật dữ liệu lên Firebase
  const saveDataToFirebase = async () => {
    if (!name || !phone || !email) {
      Alert.alert("⚠️ Vui lòng nhập đầy đủ họ tên, số điện thoại và email!");
      return;
    }

    try {
      setLoading(true);

        let avatarUrl = avatar;
        if (avatar && !avatar.startsWith("https")) {
          avatarUrl = await uploadToCloudinary(avatar);
        }

      await update(ref(db, "users/" + user.uid), {
        avatar: avatarUrl,
        name,
        phone,
        email,
        address,
      });

      // ✅ Cập nhật email trong Auth (nếu có thay đổi)
      if (email !== user.email) {
        try {
          await updateEmail(auth.currentUser, email);
        } catch (e) {
          console.log("⚠️ Không thể cập nhật email:", e.message);
          Alert.alert(
            "❗ Lưu ý",
            "Email trong tài khoản xác thực không thay đổi được nếu bạn chưa đăng nhập lại gần đây."
          );
        }
      }

      setUserData({ ...userData, avatar: avatarUrl, name, phone, email, address });
      Alert.alert("✅ Thành công", "Thông tin đã được cập nhật!");
    } catch (error) {
      console.error(error);
      Alert.alert("❌ Lỗi", error.message);
    } finally {
      setLoading(false);
    }
  };

  // 🧩 Hỏi xác nhận trước khi lưu
  const handleSave = () => {
    Alert.alert(
      "💾 Xác nhận lưu thay đổi",
      "Bạn có chắc chắn muốn cập nhật thông tin cá nhân không?",
      [
        { text: "❌ Hủy", style: "cancel" },
        { text: "✅ Xác nhận", onPress: saveDataToFirebase },
      ]
    );
  };

  // 🔒 Gửi email đặt lại mật khẩu
  const handleForgotPassword = async () => {
    if (!email) {
      Alert.alert("⚠️ Thông báo", "Không tìm thấy email của bạn.");
      return;
    }

    try {
      setLoading(true);
      await sendPasswordResetEmail(auth, email);
      Alert.alert(
        "✅ Gửi thành công",
        "Vui lòng kiểm tra hộp thư của bạn để đặt lại mật khẩu."
      );
    } catch (err) {
      console.log("Lỗi khi gửi email đặt lại mật khẩu:", err);
      let message = "Không thể gửi email đặt lại mật khẩu.";
      if (err.code === "auth/invalid-email") message = "Địa chỉ email không hợp lệ.";
      if (err.code === "auth/user-not-found") message = "Không tìm thấy tài khoản với email này.";
      Alert.alert("❌ Thất bại", message);
    } finally {
      setLoading(false);
    }
  };

  // 🚪 Xác nhận trước khi đăng xuất
  const handleLogout = () => {
    Alert.alert(
      "🚪 Đăng xuất",
      "Bạn có chắc chắn muốn đăng xuất khỏi tài khoản này?",
      [
        { text: "❌ Hủy", style: "cancel" },
        { text: "✅ Đăng xuất", onPress: signOut },
      ]
    );
  };

  if (loading)
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color={PRIMARY} />
      </View>
    );

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* 🔝 Nút đăng xuất */}
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Ionicons name="log-out-outline" size={22} color="#fff" />
        <Text style={styles.logoutText}>Đăng xuất</Text>
      </TouchableOpacity>

      {/* Ảnh đại diện */}
      <TouchableOpacity onPress={pickAvatar}>
        <Image
          source={
            avatar
              ? { uri: avatar }
              : require("../../assets/image/avatar.jpg")
          }
          style={styles.avatar}
        />
        <Text style={styles.changeAvatar}>📸 Chọn ảnh đại diện</Text>
      </TouchableOpacity>

      {/* Form nhập thông tin */}
      <Text style={styles.label}>Họ và tên</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="Nhập họ và tên"
      />

      <Text style={styles.label}>Số điện thoại</Text>
      <TextInput
        style={styles.input}
        value={phone}
        onChangeText={setPhone}
        placeholder="Nhập số điện thoại"
        keyboardType="phone-pad"
      />

<Text style={styles.label}>Email</Text>
<TextInput
  style={styles.inputDisabled}
  value={email}
  editable={false}
/>

      <Text style={styles.label}>Địa chỉ</Text>
      <TextInput
        style={styles.input}
        value={address}
        onChangeText={setAddress}
        placeholder="Nhập địa chỉ của bạn"
      />



      {/* Nút lưu */}
      <TouchableOpacity
        style={[styles.btn, { backgroundColor: PRIMARY }]}
        onPress={handleSave}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.btnText}>💾 Lưu thay đổi</Text>
        )}
      </TouchableOpacity>

      {/* Nút gửi email đặt lại mật khẩu */}
      <TouchableOpacity
        style={[styles.btn, { backgroundColor: "#E67E22", marginTop: 15 }]}
        onPress={handleForgotPassword}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.btnText}>📧 Gửi email đặt lại mật khẩu</Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#E6FFFA",
    padding: 20,
  },
  logoutBtn: {
    position: "absolute",
    top: 15,
    right: 15,
    backgroundColor: "#E74C3C",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    zIndex: 10,
    elevation: 3,
  },
  logoutText: {
    color: "#fff",
    fontWeight: "700",
    marginLeft: 4,
    fontSize: 13,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignSelf: "center",
    borderWidth: 3,
    borderColor: PRIMARY,
    marginTop: 40,
    marginBottom: 8,
  },
  changeAvatar: {
    color: PRIMARY,
    textAlign: "center",
    marginBottom: 20,
    fontWeight: "600",
  },
  label: {
    fontWeight: "600",
    color: "#004D40",
    marginBottom: 5,
  },
  input: {
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#B2DFDB",
  },
  inputDisabled: {
    backgroundColor: "#f2f2f2",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 10,
    color: "#555",
    marginBottom: 12,
  },
  btn: {
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
    marginBottom: 10,
  },
  btnText: {
    color: "#fff",
    fontWeight: "700",
  },
});
