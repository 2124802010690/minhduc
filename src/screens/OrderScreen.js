import React, { useContext, useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  Platform,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { ref, get, push, set, runTransaction } from "firebase/database";
import { db } from "../firebase/firebase";
import { AuthContext } from "../contexts/AuthContext";

const PRIMARY = "#009688";

// 🔹 Hàm chia kỳ thanh toán 10 ngày
function getPaymentPeriod(date = new Date()) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = d.getDate();

  let startDay;
  if (day <= 10) startDay = 1;
  else if (day <= 20) startDay = 11;
  else startDay = 21;

  const endDay = startDay + 9;
  const start = `${y}-${m}-${String(startDay).padStart(2, "0")}`;
  const end = `${y}-${m}-${String(endDay).padStart(2, "0")}`;
  return `${start}_to_${end}`;
}

// 🔹 Cập nhật công nợ (kỳ thanh toán)
async function updatePaymentForOrder(customerId, periodKey, orderId, amount) {
  const paymentRef = ref(db, `payments/${customerId}/${periodKey}`);

  await runTransaction(paymentRef, (current) => {
    if (current === null) {
      return {
        total: amount,
        paid: false,
        orders: { [orderId]: true },
        createdAt: Date.now(),
      };
    } else {
      const orders = current.orders || {};
      orders[orderId] = true;
      return {
        ...current,
        total: (current.total || 0) + amount,
        orders,
      };
    }
  });
}

export default function OrderScreen({ navigation }) {
  const { user } = useContext(AuthContext);
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState({});
  const [loading, setLoading] = useState(true);
  const [address, setAddress] = useState(user?.address || "");
  const [deliverySession, setDeliverySession] = useState("morning");
  const [deliveryDate, setDeliveryDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);

  // 🔹 Lấy danh sách sản phẩm
  useEffect(() => {
    const fetchProducts = async () => {
      const snapshot = await get(ref(db, "products"));
      if (snapshot.exists()) {
        const data = snapshot.val();
        const productList = Object.entries(data).map(([id, value]) => ({
          id,
          ...value,
        }));
        setProducts(productList);
      }
      setLoading(false);
    };
    fetchProducts();
  }, []);

  // 🔹 Cập nhật số lượng
  const handleQuantityChange = (id, text) => {
    const qty = parseInt(text) || 0;
    setCart({ ...cart, [id]: qty });
  };

  // 🔹 Tổng tiền
  const totalPrice = products.reduce((sum, p) => {
    const qty = cart[p.id] || 0;
    return sum + p.price * qty;
  }, 0);

  // 🔹 Map buổi giao sang giờ cụ thể
  const getDeliveryTime = (date, session) => {
    const d = new Date(date).toISOString().split("T")[0];
    if (session === "morning") return `${d} 08:00`;
    if (session === "afternoon") return `${d} 14:00`;
    if (session === "evening") return `${d} 18:00`;
  };

  // 🔹 Gửi đơn hàng
// 🔹 Gửi đơn hàng (có kiểm tra trùng ngày + buổi)
const handlePlaceOrder = async () => {
  const items = products
    .filter((p) => (cart[p.id] || 0) > 0)
    .map((p) => ({
      productId: p.id,
      name: p.name,
      price: p.price,
      quantity: cart[p.id],
      total: p.price * cart[p.id],
    }));

  if (items.length === 0) {
    Alert.alert("Chưa chọn sản phẩm", "Vui lòng nhập số lượng ít nhất 1 loại đá.");
    return;
  }

  const orderDate = new Date().toISOString().split("T")[0];
  const selectedDate = deliveryDate.toISOString().split("T")[0];
  const paymentPeriod = getPaymentPeriod();

  try {
    // 🧩 Bước 1: Kiểm tra xem người dùng đã có đơn trong ngày & buổi đó chưa
    const ordersRef = ref(db, "orders");
    const snapshot = await get(ordersRef);

    if (snapshot.exists()) {
      const allOrders = snapshot.val();
      const existingOrder = Object.values(allOrders).find(
        (o) =>
          o.customerId === user.uid &&
          o.deliveryDate === selectedDate &&
          o.deliverySession === deliverySession
      );

      if (existingOrder) {
const formattedDate = selectedDate.split("-").reverse().join("-");
Alert.alert(
  "⚠️ Bạn đã có đơn hàng",
  `Bạn đã đặt đơn giao ${
    existingOrder.deliverySession === "morning"
      ? "buổi sáng"
      : existingOrder.deliverySession === "afternoon"
      ? "buổi chiều"
      : "buổi tối"
  } vào ngày ${formattedDate}. Vui lòng chỉnh sửa hoặc chờ giao trước khi đặt thêm.`
);
        return;
      }
    }

    // 🧩 Bước 2: Nếu chưa có, tiến hành tạo đơn mới
    const newOrder = {
      customerId: user.uid,
      customerName: user.name || user.email,
      address: address || user.address || "",
      phone: user.phone || "",
      orderDate,
      deliveryDate: selectedDate,
      deliverySession,
      deliveryTime: getDeliveryTime(deliveryDate, deliverySession),
      items,
      total: totalPrice,
      status: "pending",
      paymentStatus: "unpaid",
      paymentPeriod,
      createdAt: Date.now(),
    };

    const newRef = push(ref(db, "orders"));
    await set(newRef, newOrder);
    const orderId = newRef.key;
    await updatePaymentForOrder(user.uid, paymentPeriod, orderId, totalPrice);

    Alert.alert("✅ Thành công", "Đơn hàng của bạn đã được gửi!", [
      { text: "Xem đơn hàng", onPress: () => navigation.navigate("OrdersListScreen") },
    ]);
    setCart({});
  } catch (error) {
    console.error(error);
    Alert.alert("Lỗi", "Không thể gửi đơn hàng.");
  }
};


  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("vi-VN", {
      weekday: "long",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <ActivityIndicator size="large" color={PRIMARY} />
      </View>
    );
  }

return (
  <ScrollView style={{ flex: 1, backgroundColor: "#f9f9f9" }}>
    <View style={{ padding: 20 }}>
      <Text style={{ fontSize: 26, fontWeight: "700", color: PRIMARY, marginBottom: 10 }}>
        🧊 Đặt đá giao hàng
      </Text>

      {/* Địa chỉ */}
      <View style={{ marginBottom: 15 }}>
        <Text style={{ fontWeight: "bold", marginBottom: 6, color: "#333" }}>
          Địa chỉ giao hàng:
        </Text>
        <TextInput
          value={address}
          onChangeText={setAddress}
          placeholder="Nhập địa chỉ giao (nếu khác)"
          style={{
            backgroundColor: "#fff",
            borderRadius: 10,
            borderWidth: 1,
            borderColor: "#ddd",
            padding: 12,
            fontSize: 16,
          }}
        />
      </View>

      {/* Ngày giao */}
      <View style={{ marginBottom: 20 }}>
        <Text style={{ fontWeight: "bold", marginBottom: 8, color: "#333" }}>
          Ngày giao hàng:
        </Text>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <TouchableOpacity
            onPress={() => setDeliveryDate(new Date())}
            style={{
              flex: 1,
              marginHorizontal: 4,
              backgroundColor: "#e0f2f1",
              padding: 10,
              borderRadius: 10,
              alignItems: "center",
            }}
          >
            <Text>Hôm nay</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              const tomorrow = new Date();
              tomorrow.setDate(tomorrow.getDate() + 1);
              setDeliveryDate(tomorrow);
            }}
            style={{
              flex: 1,
              marginHorizontal: 4,
              backgroundColor: "#e0f2f1",
              padding: 10,
              borderRadius: 10,
              alignItems: "center",
            }}
          >
            <Text>Ngày mai</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setShowPicker(true)}
            style={{
              flex: 1,
              marginHorizontal: 4,
              backgroundColor: "#e6f0ff",
              padding: 10,
              borderRadius: 10,
              alignItems: "center",
            }}
          >
            <Text>Chọn ngày khác</Text>
          </TouchableOpacity>
        </View>

        <Text style={{ marginTop: 10, color: "#555", fontSize: 15 }}>
          📅 {formatDate(deliveryDate)}
        </Text>

        {showPicker && (
          <DateTimePicker
            value={deliveryDate}
            mode="date"
            display={Platform.OS === "ios" ? "spinner" : "default"}
            onChange={(event, selectedDate) => {
              setShowPicker(false);
              if (selectedDate) setDeliveryDate(selectedDate);
            }}
            minimumDate={new Date()}
          />
        )}
      </View>

      {/* Buổi giao */}
      <View style={{ marginBottom: 20 }}>
        <Text style={{ fontWeight: "bold", marginBottom: 8, color: "#333" }}>
          Buổi giao hàng:
        </Text>

        {(() => {
          const now = new Date();
          const isToday = deliveryDate?.toDateString?.() === now.toDateString();
          const currentHour = now.getHours();

          const availableSessions = [
            { key: "morning", label: "Sáng (7:00)", hour: 8 },
            { key: "afternoon", label: "Chiều (15:00)", hour: 15 },
            { key: "evening", label: "Tối (23:00)", hour: 23 },
          ].filter((s) => !isToday || s.hour > currentHour);

          if (isToday && availableSessions.length === 0) {
            return (
              <Text style={{ color: "red" }}>
                Hôm nay đã qua, vui lòng chọn ngày mai.
              </Text>
            );
          }

          return (
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              {availableSessions.map((s) => (
                <TouchableOpacity
                  key={s.key}
                  onPress={() => setDeliverySession(s.key)}
                  style={{
                    flex: 1,
                    marginHorizontal: 4,
                    padding: 12,
                    borderRadius: 10,
                    borderWidth: 1.5,
                    borderColor: deliverySession === s.key ? PRIMARY : "#ccc",
                    backgroundColor:
                      deliverySession === s.key ? PRIMARY : "#fff",
                    alignItems: "center",
                  }}
                >
                  <Text
                    style={{
                      color: deliverySession === s.key ? "#fff" : "#333",
                      fontWeight: "600",
                    }}
                  >
                    {s.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          );
        })()}
      </View>

      {/* Sản phẩm */}
      <View>
        <Text style={{ fontSize: 18, fontWeight: "700", color: "#333", marginBottom: 10 }}>
          Chọn loại đá & số lượng:
        </Text>

        {products.map((item) => (
          <View
            key={item.id}
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              backgroundColor: "#fff",
              borderRadius: 10,
              padding: 12,
              marginBottom: 8,
              shadowColor: "#000",
              shadowOpacity: 0.05,
              shadowOffset: { width: 0, height: 2 },
              shadowRadius: 4,
              elevation: 1,
            }}
          >
            <View>
              <Text style={{ fontWeight: "600", fontSize: 16 }}>{item.name}</Text>
              <Text style={{ color: "#777" }}>
                {item.price.toLocaleString()} đ
              </Text>
            </View>

            <TextInput
              value={cart[item.id]?.toString() || ""}
              onChangeText={(t) => handleQuantityChange(item.id, t)}
              keyboardType="numeric"
              placeholder="SL"
              style={{
                borderWidth: 1,
                borderColor: "#ccc",
                borderRadius: 8,
                padding: 6,
                width: 60,
                textAlign: "center",
                backgroundColor: "#f6f6f6",
              }}
            />
          </View>
        ))}
      </View>

      {/* Tổng cộng */}
      <View
        style={{
          marginTop: 20,
          backgroundColor: "#fff",
          padding: 16,
          borderRadius: 12,
          shadowColor: "#000",
          shadowOpacity: 0.08,
          shadowOffset: { width: 0, height: 2 },
          shadowRadius: 5,
          elevation: 2,
        }}
      >
        <Text style={{ fontSize: 18, fontWeight: "700", color: PRIMARY }}>
          Tổng cộng: {totalPrice.toLocaleString()} đ
        </Text>
      </View>

      {/* Nút đặt hàng */}
      <TouchableOpacity
        onPress={handlePlaceOrder}
        style={{
          backgroundColor: PRIMARY,
          padding: 16,
          borderRadius: 12,
          alignItems: "center",
          marginTop: 25,
          shadowColor: "#000",
          shadowOpacity: 0.15,
          shadowOffset: { width: 0, height: 3 },
          shadowRadius: 6,
          elevation: 3,
        }}
      >
        <Text style={{ color: "#fff", fontSize: 18, fontWeight: "700" }}>
          📦 Đặt hàng ngay
        </Text>
      </TouchableOpacity>
    </View>
  </ScrollView>
);

}
