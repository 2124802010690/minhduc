import React from "react";
import { View, Text, FlatList } from "react-native";

const PRIMARY = "#009688";

export default function OrderDetailScreen({ route }) {
  const { order } = route.params;

  return (
    <View style={{ flex: 1, padding: 20 }}>
      <Text style={{ fontSize: 22, fontWeight: "700", color: PRIMARY, marginBottom: 10 }}>
        🧊 Chi tiết đơn hàng
      </Text>

      <Text>Ngày giao: {new Date(order.deliveryDate).toLocaleDateString("vi-VN")}</Text>
      <Text>
        Buổi:{" "}
        {order.deliverySession === "morning"
          ? "Sáng (8:00)"
          : order.deliverySession === "afternoon"
          ? "Chiều (14:00)"
          : "Tối (18:00)"}
      </Text>
      <Text>Địa chỉ giao: {order.address}</Text>
      <Text>Trạng thái: {order.status}</Text>
      <Text>Tổng cộng: {order.total.toLocaleString()} đ</Text>

      <Text style={{ marginTop: 15, fontWeight: "bold" }}>📦 Sản phẩm đặt:</Text>

      <FlatList
        data={order.items}
        keyExtractor={(item, index) => index.toString()}
        renderItem={({ item }) => (
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              paddingVertical: 4,
              borderBottomWidth: 0.5,
              borderColor: "#ddd",
            }}
          >
            <Text>{item.name}</Text>
            <Text>
              {item.quantity} × {item.price.toLocaleString()} đ
            </Text>
          </View>
        )}
      />
    </View>
  );
}
