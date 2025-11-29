// src/screens/Auth/ManageDeliveriesScreen.js

import React, { useEffect, useState, useMemo } from "react";
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    Alert,
    ScrollView,
    Linking,
} from "react-native";
import { db } from "../firebase/firebase";
import { ref, onValue, update, runTransaction } from "firebase/database";

// =========================================================
// 🧩 CÁC HÀM XỬ LÝ ĐẶT ĐƠN (Giữ lại các hàm Firebase cần thiết)
// =========================================================

// 🔹 Hàm chia kỳ thanh toán 10 ngày (GIỮ NGUYÊN)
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
    const end = `${y}-${m}-${String(Math.min(endDay, 31)).padStart(2, "0")}`; 
    const start = `${y}-${m}-${String(startDay).padStart(2, "0")}`;
    
    return `${start}_to_${end}`;
}

// 🔹 Cập nhật công nợ (kỳ thanh toán) (GIỮ NGUYÊN)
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

// 🔹 Map buổi giao sang giờ cụ thể (GIỮ NGUYÊN)
const getDeliveryTime = (date, session) => {
    const d = new Date(date).toISOString().split("T")[0];
    if (session === "morning") return `${d} 07:00:00`;
    if (session === "afternoon") return `${d} 15:00:00`;
    if (session === "evening") return `${d} 23:00:00`;
};

// 🕒 Các buổi giao hàng (GIỮ NGUYÊN)
const SESSIONS = [
    { key: "morning", label: "Sáng (7:00)", hour: 7, time: "07:00:00" },
    { key: "afternoon", label: "Chiều (15:00)", hour: 15, time: "15:00:00" },
    { key: "evening", label: "Tối (23:00)", hour: 23, time: "23:00:00" },
];

const TIME_PROXIMITY_HOURS = 4;

// 📍 Các khu vực (GIỮ NGUYÊN)
const ZONES = ["Dĩ An", "Thuận An", "Thủ Dầu Một", "Thủ Đức", "Khu vực khác"];

// 🎨 KHAI BÁO HẰNG SỐ MÀU SẮC (GIỮ NGUYÊN)
const PRIMARY_COLOR = "#009688";
const SECONDARY_COLOR = "#00796B";
const NO_ORDER_COLOR = "#FF5722"; 
const HAS_ORDER_COLOR = "#4CAF50"; 
const ORANGE_COLOR = "#FF9800";


// =========================================================
// 🚀 COMPONENTS (MODIFIED)
// =========================================================
const OrderCard = React.memo(({ item, handleConfirmDelivery, styles }) => {
    // 💡 NEW: Kiểm tra trạng thái giao hàng
    const isDelivered = item.status === "delivered";

    return (
        <View style={[styles.orderCard, isDelivered && styles.deliveredCard]}>
            <Text style={styles.customerName}>
                👤 {item.customerName || "Không tên"}
            </Text>
            <Text style={styles.text}>📞 {item.phone}</Text>
            <Text style={styles.text}>🏠 {item.address}</Text>
            {/* HIỂN THỊ ĐA SẢN PHẨM */}
            <Text style={styles.text}>
                📦{" "}
                {Object.values(item.items || {})
                    .map((p) => `${p.name} x${p.quantity}`)
                    .join(", ")}
            </Text>
            <Text style={styles.text}>
                💰 Tổng: {item.total?.toLocaleString()}₫
            </Text>

            {/* 💡 NEW: Hiển thị nút Xác nhận hay trạng thái Đã giao */}
            {isDelivered ? (
                <View style={styles.deliveredButton}>
                    <Text style={styles.deliveredText}>✅ Đã Giao Hàng</Text>
                </View>
            ) : (
                <TouchableOpacity
                    style={styles.confirmButton}
                    onPress={() => handleConfirmDelivery(item.id)}
                >
                    <Text style={styles.confirmText}>
                        🚚 Xác nhận giao
                    </Text>
                </TouchableOpacity>
            )}
        </View>
    );
});


const NoOrderCustomerCard = React.memo(({ item, handleContact, handleAddOrder, styles }) => {
    return (
        <View style={styles.noOrderCard}>
            <Text style={styles.noOrderName}>👤 {item.name || "Khách hàng ẩn danh"}</Text>
            {item.email && <Text style={styles.noOrderText}>📧 {item.email}</Text>}
            <Text style={styles.noOrderText}>📞 {item.phone || "Không có SĐT"}</Text>
            <Text style={styles.noOrderText}>🏠 {item.address || "Chưa có địa chỉ"}</Text>

            <TouchableOpacity 
                style={styles.contactButton}
                onPress={() => handleContact(item.phone)}
            >
                <Text style={styles.contactButtonText}>📞 Liên hệ</Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={[styles.contactButton, { backgroundColor: ORANGE_COLOR, marginTop: 6 }]}
                onPress={() => handleAddOrder(item)}
            >
                <Text style={styles.contactButtonText}>➕ Thêm đơn hàng</Text>
            </TouchableOpacity>
        </View>
    );
});


// 🚨 THÊM navigation VÀO PROP (Quan trọng!)
export default function ManageDeliveriesScreen({ navigation }) { 
    const [orders, setOrders] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [products, setProducts] = useState([]); 
    const [loading, setLoading] = useState(true);

    // 💡 STATE MỚI: Buổi giao hàng đang được chọn để hiển thị
    const [selectedSessionKey, setSelectedSessionKey] = useState(SESSIONS[0].key);
    
    // 1. 🔹 Lấy dữ liệu từ Firebase (GIỮ NGUYÊN)
    useEffect(() => {
        let orderUnsubscribe, userUnsubscribe, productUnsubscribe;

        const loadOrders = new Promise((resolve, reject) => {
            const ordersRef = ref(db, "orders");
            orderUnsubscribe = onValue(ordersRef, (snapshot) => {
                const data = snapshot.val();
                const list = data ? Object.entries(data).map(([id, value]) => ({ id, ...value })) : [];
                setOrders(list);
                resolve();
            }, reject);
        });

        const loadCustomers = new Promise((resolve, reject) => {
            const usersRef = ref(db, "users");
            userUnsubscribe = onValue(usersRef, (snapshot) => {
                const data = snapshot.val();
                const list = data 
                    ? Object.entries(data).map(([id, value]) => ({ id, ...value }))
                    : []; 
                setCustomers(list);
                resolve();
            }, reject);
        });
        
        // 🔹 Logic tải Sản phẩm (GIỮ NGUYÊN)
        const loadProducts = new Promise((resolve, reject) => {
            const productsRef = ref(db, "products"); 
            productUnsubscribe = onValue(productsRef, (snapshot) => {
                const data = snapshot.val();
                let productList = [];
                if (data) {
                    productList = Object.entries(data).map(([id, value]) => ({ id, ...value }));
                }
                setProducts(productList);
                resolve();
            }, reject);
        });


        Promise.all([loadOrders, loadCustomers, loadProducts]) 
            .then(() => setLoading(false))
            .catch((error) => {
                console.error("❌ Lỗi Firebase:", error);
                setLoading(false);
            });

        return () => {
            if (orderUnsubscribe) orderUnsubscribe();
            if (userUnsubscribe) userUnsubscribe();
            if (productUnsubscribe) productUnsubscribe(); 
        };
    }, []); 
    
    // --------------------------------------------------
    // 💡 LOGIC ĐIỀU HƯỚNG MỚI (GIỮ NGUYÊN)
    // --------------------------------------------------
    
    // ➕ Xử lý Chuyển sang Màn hình Đặt Đơn Nhanh
    const handleAddOrder = (customer) => {
        if (products.length === 0) {
            Alert.alert("Lỗi", "Chưa tải xong dữ liệu sản phẩm. Vui lòng thử lại.");
            return;
        }
        
        // 🚀 Điều hướng sang màn hình mới, truyền dữ liệu khách hàng và sản phẩm
        navigation.navigate('QuickOrders', { 
            customer: customer, 
            products: products 
        });
    };
    
    // --------------------------------------------------
    // CÁC LOGIC KHÁC (GIỮ NGUYÊN)
    // --------------------------------------------------
    
    // Logic này vẫn giữ nguyên là chỉ lọc đơn PENDING để xác định buổi giao "GẦN NHẤT"
    const filterOrdersByProximity = () => {
        const now = new Date();
        const currentHour = now.getHours();
        const today = now.toISOString().split("T")[0];

        const relevantSessions = SESSIONS.filter(session => {
            const minHour = session.hour - TIME_PROXIMITY_HOURS;
            const maxHour = session.hour + TIME_PROXIMITY_HOURS;
            const isInProximity = currentHour >= minHour && currentHour < maxHour;

            return today === new Date().toISOString().split("T")[0] && isInProximity;

        }).sort((a, b) => a.hour - b.hour); 

        return relevantSessions.map(session => ({
            ...session,
            orders: orders.filter(
                o => o.deliveryDate === today && 
                     o.deliverySession === session.key && 
                     o.status === "pending" 
            )
        })).filter(session => session.orders.length > 0);
    };

    const sessionsWithOrdersInProximity = useMemo(filterOrdersByProximity, [orders, SESSIONS, TIME_PROXIMITY_HOURS]);

    // 💡 useEffect để set buổi mặc định là buổi gần nhất
    useEffect(() => {
        if (!loading && sessionsWithOrdersInProximity.length > 0) {
            setSelectedSessionKey(sessionsWithOrdersInProximity[0].key);
        }
    }, [loading, sessionsWithOrdersInProximity]);


    // 💡 HÀM TÍNH TỔNG SẢN PHẨM CHO MỘT DANH SÁCH ĐƠN HÀNG (DÙNG CHUNG)
    const calculateProductTotals = (ordersList) => {
        const totals = {};
        ordersList.forEach(order => {
            if (order.items) {
                Object.values(order.items).forEach(item => { 
                    const name = item.name;
                    const quantity = item.quantity || 0;
                    totals[name] = (totals[name] || 0) + quantity;
                });
            }
        });
        return totals;
    };
    
    
    // =======================================================
    // 💡 LOGIC LỌC ĐƠN HÀNG VÀ TÍNH TỔNG CHO BUỔI ĐANG CHỌN (MODIFIED)
    // =======================================================
    const currentDeliverySessionData = useMemo(() => {
        if (!selectedSessionKey) return null;

        const today = new Date().toISOString().split("T")[0];
        const session = SESSIONS.find(s => s.key === selectedSessionKey);
        
        if (!session) return null;

        // Lọc TẤT CẢ đơn hàng cho buổi đã chọn (pending HOẶC delivered)
        const ordersForSelectedSession = orders.filter(
            o => o.deliveryDate === today && 
                 o.deliverySession === selectedSessionKey && 
                 (o.status === "pending" || o.status === "delivered") // MODIFIED HERE
        ).sort((a, b) => { // Sắp xếp: Pending lên đầu, Delivered xuống dưới
            if (a.status === "pending" && b.status === "delivered") return -1;
            if (a.status === "delivered" && b.status === "pending") return 1;
            // Giữ nguyên thứ tự nếu cùng status
            return 0;
        });

        const totals = calculateProductTotals(ordersForSelectedSession);
        
        return {
            ...session,
            orders: ordersForSelectedSession,
            totals: totals
        };
    }, [orders, selectedSessionKey, SESSIONS]);


    // =======================================================
    // 💡 LOGIC LỌC KHÁCH HÀNG CHƯA ĐẶT ĐƠN (Dựa trên Buổi đang chọn) (MODIFIED)
    // =======================================================
    const customersWithoutOrderInCurrentSession = useMemo(() => {
        const today = new Date().toISOString().split("T")[0];
        
        if (!selectedSessionKey) {
             return [];
        }

        const sessionKey = selectedSessionKey;

        // 2. Lấy ID của các khách hàng ĐÃ đặt đơn cho buổi này (Pending HOẶC Delivered)
        const customersWithOrderInSession = new Set();
        orders.forEach(order => {
            if (
                order.deliveryDate === today && 
                order.deliverySession === sessionKey &&
                (order.status === "pending" || order.status === "delivered") // MODIFIED HERE: Bao gồm cả đơn đã giao
            ) {
                customersWithOrderInSession.add(order.customerId);
            }
        });

        // 3. Lọc danh sách khách hàng chung (chỉ lấy role "customer")
        return customers.filter(
            (customer) => 
                customer.role === "customer" && 
                !customersWithOrderInSession.has(customer.id)
        );
        
    }, [customers, orders, selectedSessionKey]);


    const handleContact = (phone) => {
        if (phone) {
            Linking.openURL(`tel:${phone}`).catch((err) =>
                Alert.alert("Lỗi", "Không thể thực hiện cuộc gọi.")
            );
        } else {
            Alert.alert("Lỗi", "Không có số điện thoại để liên hệ.");
        }
    };
    
    const handleConfirmDelivery = async (orderId) => {
        Alert.alert(
            "Xác nhận giao hàng",
            "Bạn có chắc chắn muốn xác nhận đơn hàng này đã được giao?",
            [
                {
                    text: "Hủy",
                    style: "cancel",
                },
                {
                    text: "Xác nhận",
                    onPress: async () => {
                        try {
                            const orderRef = ref(db, `orders/${orderId}`);
                            
                            // 1. Lấy thông tin đơn hàng để cập nhật công nợ
                            const orderToUpdate = orders.find(o => o.id === orderId);
                            
                            if (!orderToUpdate) {
                                Alert.alert("Lỗi", "Không tìm thấy thông tin đơn hàng.");
                                return;
                            }
                            
                            // 2. Cập nhật trạng thái
                            await update(orderRef, { status: "delivered" });
                            
                            // 3. Cập nhật công nợ (Nợ = total, kỳ = ngày giao)
                            const deliveryDate = new Date(orderToUpdate.deliveryDate);
                            const periodKey = getPaymentPeriod(deliveryDate);

                            await updatePaymentForOrder(
                                orderToUpdate.customerId, 
                                periodKey, 
                                orderId, 
                                orderToUpdate.total || 0
                            );

                            Alert.alert("Thành công", "Đơn hàng đã được cập nhật là Đã giao và Công nợ đã được ghi nhận.");
                        } catch (error) {
                            Alert.alert("Lỗi", "Không thể cập nhật trạng thái hoặc công nợ đơn hàng.");
                            console.error("Lỗi cập nhật trạng thái:", error);
                        }
                    },
                },
            ],
            { cancelable: false }
        );
    };


    // --- RENDER COMPONENTS ---

    // 🔸 Render Khách hàng Chưa Đặt Đơn (GIỮ NGUYÊN)
    const renderNoOrderCustomer = ({ item }) => (
        <NoOrderCustomerCard 
            item={item} 
            handleContact={handleContact} 
            handleAddOrder={handleAddOrder} // Sẽ gọi hàm điều hướng mới
            styles={styles} 
        />
    );

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={PRIMARY_COLOR} />
                <Text>Đang tải dữ liệu...</Text>
            </View>
        );
    }
    
    const currentSessionLabel = currentDeliverySessionData?.label || SESSIONS.find(s => s.key === selectedSessionKey)?.label || "Hôm nay";
    const today = new Date().toISOString().split("T")[0];


    return (
        <ScrollView style={styles.container}>
            
            {/* 💡 Bộ chọn buổi giao hàng */}
            <View style={styles.sessionSelectorContainer}>
                <Text style={styles.sessionSelectorTitle}>Chọn Buổi Giao Hàng (Ngày {today}):</Text>
                <View style={styles.sessionButtonsGroup}>
                    {SESSIONS.map(session => (
                        <TouchableOpacity
                            key={session.key}
                            style={[
                                styles.sessionButton,
                                selectedSessionKey === session.key && styles.selectedSessionButton,
                            ]}
                            onPress={() => setSelectedSessionKey(session.key)}
                        >
                            <Text
                                style={[
                                    styles.sessionButtonText,
                                    selectedSessionKey === session.key && styles.selectedSessionText,
                                ]}
                            >
                                {session.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </View>
            </View>

            {/* --- PHẦN 1: ĐƠN HÀNG CẦN GIAO (Dựa trên buổi đã chọn) --- */}
            <Text style={styles.mainTitle}>
                🗓️ Đơn hàng Chi tiết {currentSessionLabel}
            </Text>

            {currentDeliverySessionData && (
                <View style={styles.sessionContainer}>
                    <Text style={styles.sessionTitle}>
                        Đơn hàng buổi {currentDeliverySessionData.label} ({currentDeliverySessionData.orders.length} đơn)
                        {sessionsWithOrdersInProximity.some(s => s.key === selectedSessionKey) && (
                            <Text style={{color: PRIMARY_COLOR}}> (Đang trong khoảng giờ giao gần nhất)</Text>
                        )}
                    </Text>

                    {currentDeliverySessionData.orders.length > 0 ? (
                        <View>
                            {/* Tổng sản phẩm CHUNG cho toàn bộ buổi */}
                            <View style={styles.totalsBox}>
                                <Text style={styles.totalTitle}>Tổng sản phẩm cần chuẩn bị (Buổi {currentDeliverySessionData.label}):</Text>
                                {Object.keys(currentDeliverySessionData.totals).map((name) => (
                                    <Text key={name} style={styles.totalItem}>
                                        • {name}: <Text style={{ fontWeight: "bold" }}>{currentDeliverySessionData.totals[name]}</Text> bao
                                    </Text>
                                ))}
                            </View>

                            {/* Vòng lặp qua các khu vực */}
                            {ZONES.map((zone) => {
                                const zoneOrders = currentDeliverySessionData.orders.filter(
                                    (o) => o?.address && o.address.includes(zone)
                                );
                                if (zoneOrders.length === 0) return null;

                                const zoneTotals = calculateProductTotals(zoneOrders);

                                return (
                                    <View key={zone} style={styles.zoneBlock}>
                                        <Text style={styles.zoneTitle}>📍 {zone} ({zoneOrders.length} đơn)</Text>

                                        {/* HIỂN THỊ TỔNG SẢN PHẨM CỦA KHU VỰC */}
                                        <View style={[styles.totalsBox, styles.zoneTotalsBox]}>
                                            <Text style={styles.totalTitle}>Tổng sản phẩm cần giao tại **{zone}**:</Text>
                                            {Object.keys(zoneTotals).map((name) => (
                                                <Text key={name} style={styles.totalItem}>
                                                    • {name}: <Text style={{ fontWeight: "bold" }}>{zoneTotals[name]}</Text> bao
                                                </Text>
                                            ))}
                                        </View>
                                        
                                        <FlatList
                                            data={zoneOrders}
                                            keyExtractor={(item) => item.id}
                                            scrollEnabled={false}
                                            renderItem={({ item }) => (
                                                <OrderCard
                                                    item={item}
                                                    handleConfirmDelivery={handleConfirmDelivery}
                                                    styles={styles}
                                                />
                                            )}
                                        />
                                    </View>
                                );
                            })}
                        </View>
                    ) : (
                        <Text style={styles.noOrdersText}>
                            🎉 Buổi {currentDeliverySessionData.label} hôm nay không có đơn hàng nào cần giao (hoặc đã giao).
                        </Text>
                    )}
                </View>
            )}

            
            {/* --- PHẦN 2: KHÁCH HÀNG CHƯA ĐẶT ĐƠN HÀNG TRONG BUỔI ĐÃ CHỌN --- */}
            <View style={styles.noOrderSection}>
                <Text style={styles.noOrderSectionTitle}>
                    🔔 Khách chưa đặt đơn cho **{currentSessionLabel}** ({customersWithoutOrderInCurrentSession.length})
                </Text>
                
                {customersWithoutOrderInCurrentSession.length > 0 ? (
                    <FlatList
                        data={customersWithoutOrderInCurrentSession}
                        keyExtractor={(item) => item.id}
                        scrollEnabled={false}
                        numColumns={2}
                        columnWrapperStyle={styles.columnWrapper}
                        renderItem={renderNoOrderCustomer} 
                    />
                ) : (
                    <Text style={styles.allOrderedText}>
                        Tất cả khách hàng đã đặt đơn cho buổi {currentSessionLabel}! Tuyệt vời!
                    </Text>
                )}
            </View>
        </ScrollView>
    );
}

// 💡 CẬP NHẬT STYLE THÊM PHẦN CHỌN BUỔI & ĐƠN ĐÃ GIAO
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#E0F2F1", padding: 10 },
    center: { flex: 1, justifyContent: "center", alignItems: "center" },
    
    // NEW: Session Selector Styles
    sessionSelectorContainer: {
        backgroundColor: '#fff',
        padding: 10,
        borderRadius: 10,
        marginBottom: 15,
        borderWidth: 1,
        borderColor: PRIMARY_COLOR,
    },
    sessionSelectorTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: SECONDARY_COLOR,
        marginBottom: 8,
    },
    sessionButtonsGroup: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    sessionButton: {
        flex: 1,
        paddingVertical: 10,
        marginHorizontal: 4,
        borderRadius: 8,
        backgroundColor: '#E8F5E9', // Light green background
        borderWidth: 1,
        borderColor: '#ccc',
    },
    selectedSessionButton: {
        backgroundColor: PRIMARY_COLOR, // Selected background color
        borderColor: SECONDARY_COLOR,
    },
    sessionButtonText: {
        textAlign: 'center',
        fontWeight: '600',
        fontSize: 13,
        color: PRIMARY_COLOR, // Default text color
    },
    selectedSessionText: {
        color: '#fff', // Selected text color
    },

    mainTitle: {
        fontSize: 22,
        fontWeight: "bold",
        color: PRIMARY_COLOR,
        textAlign: 'center',
        marginVertical: 10,
    },
    subtitle: {
        fontSize: 14,
        color: '#555',
        textAlign: 'center',
        marginBottom: 15,
        fontStyle: 'italic',
    },
    
    // Phần 1: Đơn hàng cần giao
    sessionContainer: {
        backgroundColor: "#F7F7F7",
        borderRadius: 10,
        marginBottom: 12,
        padding: 10,
        borderLeftWidth: 5,
        borderLeftColor: SECONDARY_COLOR,
        elevation: 1,
    },
    sessionTitle: {
        fontSize: 16,
        fontWeight: "700",
        color: "#004D40",
        marginBottom: 8,
    },
    totalsBox: {
        backgroundColor: "#E0F7FA",
        borderRadius: 8,
        padding: 8,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: PRIMARY_COLOR,
    },
    // Style mới cho tổng theo khu vực
    zoneTotalsBox: {
        backgroundColor: "#F1F8E9", 
        borderColor: HAS_ORDER_COLOR,
        marginTop: 5,
        marginBottom: 10,
    },
    totalTitle: { fontWeight: "600", fontSize: 14, color: "#00695C", marginBottom: 4 },
    totalItem: { fontSize: 13, color: "#333", marginVertical: 1 },
    zoneBlock: { marginBottom: 10, paddingLeft: 5, borderLeftWidth: 2, borderLeftColor: '#ccc' },
    zoneTitle: { fontSize: 15, fontWeight: "600", color: "#00796B", marginBottom: 6, marginTop: 4 },
    orderCard: {
        backgroundColor: "#FAFAFA",
        borderRadius: 8,
        padding: 10,
        marginBottom: 6,
        borderLeftWidth: 3,
        borderLeftColor: PRIMARY_COLOR,
    },
    // NEW: Style cho đơn hàng đã giao
    deliveredCard: {
        borderLeftColor: HAS_ORDER_COLOR, // Green border
        opacity: 0.7, // Gray out slightly
    },
    customerName: { fontSize: 15, fontWeight: "600", color: "#004D40" },
    text: { fontSize: 13, color: "#333", marginTop: 2 },
    confirmButton: {
        marginTop: 8,
        backgroundColor: PRIMARY_COLOR,
        paddingVertical: 8,
        borderRadius: 8,
    },
    // NEW: Style cho nút trạng thái Đã giao
    deliveredButton: {
        marginTop: 8,
        backgroundColor: HAS_ORDER_COLOR, 
        paddingVertical: 8,
        borderRadius: 8,
        alignItems: 'center',
    },
    confirmText: { color: "#fff", textAlign: "center", fontWeight: "600" },
    deliveredText: { 
        color: "#fff", 
        textAlign: "center", 
        fontWeight: "600" 
    },
    noOrdersText: { textAlign: "center", marginTop: 10, marginBottom: 10, fontSize: 16, color: "#555" },

    // Phần 2: Khách hàng Chưa Đặt Đơn (Upsell/Reminder)
    noOrderSection: {
        marginTop: 20,
        backgroundColor: "#fff",
        borderRadius: 14,
        padding: 12,
        shadowColor: "#000",
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
        borderTopWidth: 4,
        borderTopColor: NO_ORDER_COLOR, 
    },
    noOrderSectionTitle: {
        fontSize: 18,
        fontWeight: "700",
        color: NO_ORDER_COLOR,
        marginBottom: 10,
        textAlign: 'center',
    },
    allOrderedText: {
        textAlign: 'center',
        padding: 10,
        fontSize: 15,
        color: HAS_ORDER_COLOR,
        fontWeight: 'bold',
    },
    columnWrapper: {
        justifyContent: 'space-between',
    },
    noOrderCard: {
        backgroundColor: "#FFF3E0", 
        borderRadius: 8,
        padding: 10,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: NO_ORDER_COLOR,
        flex: 0.48, 
    },
    noOrderName: {
        fontSize: 15,
        fontWeight: "700",
        color: NO_ORDER_COLOR,
    },
    noOrderText: {
        fontSize: 12,
        color: "#555",
        marginTop: 2,
    },
    contactButton: {
        marginTop: 6,
        backgroundColor: PRIMARY_COLOR,
        paddingVertical: 6,
        borderRadius: 5,
        alignItems: 'center',
    },
    contactButtonText: {
        color: "#fff",
        fontWeight: "600",
        fontSize: 13,
    },
});