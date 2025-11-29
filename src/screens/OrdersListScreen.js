import React, { useEffect, useState, useContext } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { ref, get, set } from "firebase/database";
import { db } from "../firebase/firebase";
import { AuthContext } from "../contexts/AuthContext";
import { onValue } from "firebase/database";

const PRIMARY = "#009688";

export default function OrdersListScreen({ navigation }) {
  const { user } = useContext(AuthContext);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  // 🔹 Lấy danh sách đơn hàng


useEffect(() => {
  const ordersRef = ref(db, "orders");

  const unsubscribe = onValue(ordersRef, (snapshot) => {
    if (snapshot.exists()) {
      const data = snapshot.val();
      const myOrders = Object.entries(data)
        .filter(([_, v]) => v.customerId === user.uid)
        .map(([id, v]) => ({ id, ...v }))
        .sort((a, b) => b.createdAt - a.createdAt);
      setOrders(myOrders);
    } else {
      setOrders([]);
    }
    setLoading(false);
  });

  // 🔹 Dọn dẹp listener khi rời màn hình
  return () => unsubscribe();
}, [user.uid]);


  // 🔹 Xử lý xóa đơn hàng
  const handleDeleteOrder = (orderId) => {
    Alert.alert("Xác nhận", "Bạn có chắc muốn xóa đơn hàng này không?", [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: async () => {
          try {
            await set(ref(db, `orders/${orderId}`), null);
            setOrders((prev) => prev.filter((o) => o.id !== orderId));
            Alert.alert("🗑 Đã xóa", "Đơn hàng đã được xóa thành công!");
          } catch (err) {
            console.error(err);
            Alert.alert("Lỗi", "Không thể xóa đơn hàng, vui lòng thử lại.");
          }
        },
      },
    ]);
  };

  // 🔹 Định dạng ngày
  const formatDate = (d) => new Date(d).toLocaleDateString("vi-VN");

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <ActivityIndicator size="large" color={PRIMARY} />
      </View>
    );
  }

  if (orders.length === 0) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <Text>📭 Bạn chưa có đơn hàng nào.</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={orders}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding: 16 }}
      renderItem={({ item }) => (
        <View
          style={{
            borderWidth: 1,
            borderColor: "#ccc",
            borderRadius: 10,
            padding: 12,
            marginBottom: 12,
            backgroundColor: "#f9f9f9",
          }}
        >
          {/* Nhấn để xem chi tiết */}
          <TouchableOpacity
            onPress={() =>
              navigation.navigate("OrderDetailScreen", { order: item })
            }
          >
            <Text style={{ fontWeight: "bold", fontSize: 16 }}>
              Ngày giao: {formatDate(item.deliveryDate)}
            </Text>
            <Text>
              Buổi:{" "}
              {item.deliverySession === "morning"
                ? "Sáng"
                : item.deliverySession === "afternoon"
                ? "Chiều"
                : "Tối"}
            </Text>
            <Text>Trạng thái: {item.status}</Text>
            <Text style={{ color: PRIMARY, marginTop: 4 }}>
              Tổng: {item.total.toLocaleString()} đ
            </Text>
          </TouchableOpacity>

          {/* Nút Sửa / Xóa (chỉ hiện nếu trạng thái là pending) */}
          {item.status === "pending" && (
            <View
              style={{
                flexDirection: "row",
                justifyContent: "flex-end",
                marginTop: 10,
              }}
            >
<TouchableOpacity
  onPress={() => navigation.navigate("EditOrderScreen", { order: item })}
  style={{
    backgroundColor: "#ffcc00",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginRight: 8,
  }}
>
  <Text style={{ color: "#000" }}>✏️ Sửa</Text>
</TouchableOpacity>


              <TouchableOpacity
                onPress={() => handleDeleteOrder(item.id)}
                style={{
                  backgroundColor: "#ff4d4d",
                  paddingVertical: 6,
                  paddingHorizontal: 12,
                  borderRadius: 8,
                }}
              >
                <Text style={{ color: "#fff" }}>🗑 Xóa</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
    />
  );
}
