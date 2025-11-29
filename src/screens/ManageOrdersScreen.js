import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    ActivityIndicator,
    TouchableOpacity,
    Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context"; 
import { useRoute } from "@react-navigation/native";
import { db } from "../firebase/firebase";
import { ref, onValue, off, update } from "firebase/database";
import { Ionicons } from "@expo/vector-icons";

// --- Color & Style Constants ---
const PRIMARY_COLOR = "#3498DB"; // Xanh dương chủ đạo
const PAID_COLOR = "#2ECC71"; // Xanh lá cây (Đã thanh toán)
const UNPAID_COLOR = "#E74C3C"; // Đỏ đậm (Chưa thanh toán)
const ACCENT_COLOR = "#F39C12"; // Cam (Nút Xác nhận)
const BACKGROUND_COLOR = "#F5F8FA"; // Nền sáng
const CARD_BG = "#FFFFFF";

// Hàm định dạng số tiền
const formatCurrency = (amount) => {
    if (typeof amount !== 'number') return "0 VND";
    return amount.toLocaleString('vi-VN', { style: 'currency', currency: 'VND' });
};

// Hàm định dạng ngày
const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    const parts = dateString.split('-');
    if (parts.length === 3) {
        // Giả định dateString là YYYY-MM-DD (từ Firebase)
        return `${parts[2]}/${parts[1]}/${parts[0]}`; // Chuyển sang DD/MM/YYYY
    }
    return dateString;
};

// Hàm lấy icon theo trạng thái giao hàng
const getDeliveryIcon = (status) => {
    switch (status) {
        case "Processing": return { name: "time-outline", color: PRIMARY_COLOR };
        case "Delivering": return { name: "bicycle-outline", color: ACCENT_COLOR };
        case "Delivered": return { name: "cube-outline", color: PAID_COLOR };
        case "Cancelled": return { name: "close-circle-outline", color: UNPAID_COLOR };
        default: return { name: "help-circle-outline", color: '#777' };
    }
}


export default function ManageOrdersScreen() {
    const route = useRoute();
    const { customerId, customerName } = route.params || {};

    const [orders, setOrders] = useState([]); // Đã đổi tên state thành orders
    const [loading, setLoading] = useState(true);
    const [debugMessage, setDebugMessage] = useState("Đang tải dữ liệu đơn hàng...");
    
    const displayTitle = customerName ? `Đơn hàng của: ${customerName}` : "Quản lý Đơn hàng";

    // 2. Lắng nghe dữ liệu ĐƠN HÀNG từ Firebase
    useEffect(() => {
        if (!customerId) {
            setDebugMessage("❌ Lỗi: Không tìm thấy ID khách hàng.");
            setLoading(false);
            return;
        }

        setDebugMessage(`Đang tải TOÀN BỘ đơn hàng cho ID: ${customerId}`);
        // 💡 ĐÃ THAY ĐỔI ĐƯỜNG DẪN: Trỏ đến orders/${customerId}
        const ordersRef = ref(db, `orders/${customerId}`); 
        
        const unsubscribe = onValue(
            ordersRef,
            (snapshot) => {
                try {
                    const data = snapshot.val() || {};
                    const fetchedOrders = [];
                    
                    Object.keys(data).forEach((orderKey) => {
                        const order = data[orderKey];
                        
                        // 💡 ĐÃ THAY ĐỔI MAPPING: Lấy orderDate, status thay vì dateStart/dateEnd
                        fetchedOrders.push({
                            id: orderKey, 
                            customerId: customerId,
                            total: order.total || 0,
                            orderDate: order.orderDate || orderKey, // Giả định có orderDate
                            paid: order.paid || false,
                            deliveryStatus: order.deliveryStatus || "Processing", // Giả định có deliveryStatus
                            // Có thể thêm chi tiết sản phẩm nếu cần (products: order.products)
                        });
                    });

                    // Sắp xếp theo ngày đặt hàng mới nhất lên trước
                    fetchedOrders.sort((a, b) => new Date(b.orderDate) - new Date(a.orderDate));

                    setOrders(fetchedOrders);
                    setDebugMessage(`Đã tải tổng cộng ${fetchedOrders.length} đơn hàng.`);
                    setLoading(false);
                } catch (e) {
                    console.error("❌ Lỗi xử lý snapshot đơn hàng:", e);
                    setDebugMessage(`Lỗi xử lý dữ liệu: ${e.message}`);
                    setLoading(false);
                }
            },
            (error) => {
                console.error("❌ Lỗi khi tải dữ liệu đơn hàng từ Firebase:", error);
                setDebugMessage(`LỖI KẾT NỐI: ${error.message}`);
                setLoading(false);
            }
        );

        return () => off(ordersRef, "value", unsubscribe);
    }, [customerId]);

    // 3. Hàm XÁC NHẬN THANH TOÁN
    const handleConfirmPayment = (orderId) => {
        const currentOrder = orders.find(o => o.id === orderId);

        Alert.alert(
            "Xác nhận đã thanh toán",
            `Bạn có chắc chắn khách hàng đã trả tiền cho đơn hàng ngày ${formatDate(currentOrder?.orderDate || orderId)} - ${formatCurrency(currentOrder?.total || 0)} không?`,
            [
                { text: "Hủy", style: "cancel" },
                {
                    text: "Xác nhận",
                    style: "default",
                    onPress: async () => {
                        setDebugMessage(`Đang xác nhận thanh toán cho đơn hàng ${orderId}...`);
                        try {
                            // 💡 ĐÃ THAY ĐỔI ĐƯỜNG DẪN CẬP NHẬT: Trỏ đến orders/${customerId}/${orderId}
                            const orderPath = `orders/${customerId}/${orderId}`;
                            const updates = { paid: true, paidDate: new Date().toISOString().split('T')[0] }; 
                            
                            await update(ref(db, orderPath), updates);
                            
                            Alert.alert("✅ Thành công", "Đã xác nhận thanh toán thành công!");
                            setDebugMessage("Xác nhận thanh toán hoàn tất.");
                        } catch (err) {
                            console.error("❌ Lỗi cập nhật thanh toán:", err);
                            setDebugMessage(`LỖI CẬP NHẬT: ${err.message}`);
                            Alert.alert("❌ Lỗi", "Không thể cập nhật trạng thái thanh toán!");
                        }
                    },
                },
            ]
        );
    };

    // 4. Hiển thị Loading/Error
    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={PRIMARY_COLOR} />
                <Text style={{ marginTop: 10, color: PRIMARY_COLOR }}>{debugMessage}</Text>
            </View>
        );
    }
    
    // 5. Render Item Card (Đã đổi sang hiển thị Đơn hàng)
    const renderOrderCard = ({ item }) => {
        const paymentColor = item.paid ? PAID_COLOR : UNPAID_COLOR;
        const deliveryIcon = getDeliveryIcon(item.deliveryStatus);
        
        return (
            <View style={[styles.orderCard, { borderLeftColor: paymentColor }]}>
                <Text style={styles.orderIdText}>
                    Đơn hàng #**{item.id}**
                </Text>

                <View style={styles.orderInfo}>
                    <Text style={styles.infoLine}>
                        <Ionicons name="calendar-outline" size={16} color={PRIMARY_COLOR} /> Ngày đặt: **{formatDate(item.orderDate)}**
                    </Text>
                    
                    <Text style={[styles.totalText, { color: paymentColor }]}>
                        <Ionicons name="cash-outline" size={18} color={paymentColor} /> Tổng tiền: **{formatCurrency(item.total)}**
                    </Text>
                    
                    <Text style={styles.infoLine}>
                        <Ionicons name={deliveryIcon.name} size={14} color={deliveryIcon.color} /> Giao hàng: **{item.deliveryStatus}**
                    </Text>
                    
                    <Text style={styles.paymentStatusText}>
                        <Ionicons name={item.paid ? "checkmark-circle" : "alert-circle"} size={14} color={paymentColor} /> Thanh toán: **{item.paid ? "ĐÃ THANH TOÁN" : "CHƯA THANH TOÁN"}**
                    </Text>
                </View>

                {/* Nút chỉ hiển thị cho đơn hàng CHƯA THANH TOÁN */}
                {!item.paid && (
                    <TouchableOpacity
                        style={styles.confirmButton}
                        onPress={() => handleConfirmPayment(item.id)}
                    >
                        <Text style={styles.confirmButtonText}>✅ Xác nhận Khách đã trả tiền</Text>
                    </TouchableOpacity>
                )}
            </View>
        );
    };

    // 6. Màn hình chính
    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: BACKGROUND_COLOR }}>
            <View style={styles.mainContainer}>
                <Text style={styles.headerTitle}>📦 {displayTitle}</Text>
                <Text style={styles.subHeader}>
                    Tổng cộng **{orders.length}** đơn hàng đã ghi nhận.
                </Text>
                
                {orders.length === 0 ? (
                    <View style={styles.center}>
                        <Ionicons name="documents-outline" size={50} color={PRIMARY_COLOR} style={{ marginBottom: 10 }} />
                        <Text style={styles.emptyText}>🎉 Không tìm thấy đơn hàng nào.</Text>
                        <Text style={styles.emptyTextDetail}>Khách hàng này chưa có đơn hàng nào được ghi nhận.</Text>
                    </View>
                ) : (
                    <FlatList
                        data={orders}
                        keyExtractor={(item) => item.id}
                        renderItem={renderOrderCard}
                        contentContainerStyle={styles.flatListContent}
                    />
                )}
            </View>
        </SafeAreaView>
    );
}

// 💅 Styles
const styles = StyleSheet.create({
    mainContainer: { 
        flex: 1, 
        paddingHorizontal: 20,
        paddingTop: 10,
    },
    center: { 
        flex: 1, 
        justifyContent: "center", 
        alignItems: "center",
        padding: 20,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: "bold",
        color: PRIMARY_COLOR,
        marginBottom: 8,
        textAlign: 'center',
    },
    subHeader: {
        fontSize: 14,
        color: '#607D8B',
        textAlign: 'center',
        marginBottom: 20,
        fontWeight: '500',
    },
    flatListContent: {
        paddingBottom: 20,
    },
    orderCard: { // Đổi tên từ invoiceCard sang orderCard
        backgroundColor: CARD_BG,
        borderRadius: 15,
        marginBottom: 15,
        padding: 20,
        borderLeftWidth: 6, 
        elevation: 3,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
    },
    orderIdText: {
        fontSize: 18,
        fontWeight: "bold",
        color: PRIMARY_COLOR,
        marginBottom: 10,
    },
    orderInfo: {
        marginBottom: 15,
        borderBottomWidth: 1,
        borderBottomColor: BACKGROUND_COLOR,
        paddingBottom: 10,
    },
    infoLine: {
        fontSize: 15, 
        fontWeight: "600", 
        marginBottom: 5,
        color: '#555',
    },
    totalText: {
        fontSize: 18,
        fontWeight: "bold",
        marginBottom: 8,
    },
    paymentStatusText: {
        fontSize: 14,
        fontWeight: "700",
        marginTop: 5,
    },
    confirmButton: {
        backgroundColor: ACCENT_COLOR, 
        padding: 14,
        borderRadius: 10,
        alignItems: "center",
        elevation: 2,
    },
    confirmButtonText: {
        color: "#fff",
        fontWeight: "bold",
        fontSize: 15,
    },
    emptyText: {
        fontSize: 18,
        color: PRIMARY_COLOR,
        textAlign: 'center',
        fontWeight: 'bold',
        marginBottom: 5,
    },
    emptyTextDetail: {
        fontSize: 14,
        color: '#607D8B',
        textAlign: 'center',
    },
});