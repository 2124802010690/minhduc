import React, { useEffect, useState, useContext } from "react";
import {
    View,
    Text,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
} from "react-native";
import { ref, set, onValue } from "firebase/database";
import { db } from "../firebase/firebase";
import { AuthContext } from "../contexts/AuthContext";

const PRIMARY = "#009688";

// --- ÁNH XẠ TRẠNG THÁI VÀ BUỔI GIAO HÀNG SANG TIẾNG VIỆT ---

// 1. Dịch trạng thái (status)
const STATUS_MAP = {
    pending: "Chưa giao", 
    delivered: "Đã giao", 
    preparing: "Đang chuẩn bị",
    delivering: "Đang trên đường giao",
    cancelled: "Đã hủy",
};

// 2. Dịch buổi giao hàng (deliverySession)
const SESSION_MAP = {
    morning: "Sáng",
    afternoon: "Chiều",
    evening: "Tối",
};

// --- COMPONENT CHÍNH ---

export default function OrdersListScreen({ navigation }) {
    const { user } = useContext(AuthContext);
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);

    // 🔹 Lấy danh sách đơn hàng và cập nhật Realtime
    useEffect(() => {
        const ordersRef = ref(db, "orders");

        const unsubscribe = onValue(ordersRef, (snapshot) => {
            if (snapshot.exists()) {
                const data = snapshot.val();
                // Lọc đơn hàng theo customerId của người dùng hiện tại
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
                        // Xóa đơn hàng bằng cách set giá trị là null
                        await set(ref(db, `orders/${orderId}`), null);
                        // Cập nhật state (mặc dù onValue đã làm việc này, nhưng thêm vào để đảm bảo)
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
            renderItem={({ item }) => {
                const statusText = STATUS_MAP[item.status] || item.status;
                const sessionText = SESSION_MAP[item.deliverySession] || item.deliverySession;
                
                // Chỉ cho phép Sửa/Xóa nếu trạng thái là 'pending' (Chưa giao)
                const isEditable = item.status === "pending"; 

                return (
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
                                Buổi: {sessionText}
                            </Text>
                            <Text>Trạng thái: {statusText}</Text>
                            <Text style={{ color: PRIMARY, marginTop: 4 }}>
                                Tổng: {item.total.toLocaleString()} đ
                            </Text>
                        </TouchableOpacity>

                        {/* Nút Sửa / Xóa (chỉ hiện nếu trạng thái là pending/Chưa giao) */}
                        {isEditable && (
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
                );
            }}
        />
    );
}