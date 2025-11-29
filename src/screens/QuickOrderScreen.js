import React, { useState, useMemo } from "react";
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    Alert,
    ScrollView,
    TextInput,
    // Đã loại bỏ SafeAreaView khỏi react-native
} from "react-native";
// 🚨 Dùng SafeAreaView từ thư viện react-native-safe-area-context
import { SafeAreaView } from 'react-native-safe-area-context'; 
import { useRoute, useNavigation } from "@react-navigation/native";
import { db } from "../firebase/firebase";
import { ref, update, push, set, get, runTransaction } from "firebase/database";

// =========================================================
// 🧩 CÁC HÀM XỬ LÝ ĐẶT ĐƠN (Giữ nguyên)
// =========================================================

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
    const end = `${y}-${m}-${String(Math.min(endDay, 31)).padStart(2, "0")}`; 
    const start = `${y}-${m}-${String(startDay).padStart(2, "0")}`;
    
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

// 🔹 Map buổi giao sang giờ cụ thể
const getDeliveryTime = (date, session) => {
    const d = new Date(date).toISOString().split("T")[0];
    if (session === "morning") return `${d} 07:00:00`;
    if (session === "afternoon") return `${d} 15:00:00`;
    if (session === "evening") return `${d} 23:00:00`;
};

// 🕒 Các buổi giao hàng
const SESSIONS = [
    { key: "morning", label: "Sáng (7:00)", hour: 7, time: "07:00:00" },
    { key: "afternoon", label: "Chiều (15:00)", hour: 15, time: "15:00:00" },
    { key: "evening", label: "Tối (23:00)", hour: 23, time: "23:00:00" },
];

// 🎨 KHAI BÁO HẰNG SỐ MÀU SẮC
const PRIMARY_COLOR = "#009688";
const SECONDARY_COLOR = "#00796B";
const NO_ORDER_COLOR = "#FF5722"; 
const ORANGE_COLOR = "#FF9800";


// =========================================================
// 🚀 MÀN HÌNH ĐẶT ĐƠN NHANH (QUICK ORDER SCREEN)
// =========================================================

export default function QuickOrderScreen() {
    const route = useRoute();
    const navigation = useNavigation();

    // Lấy dữ liệu từ params
    const customer = route.params?.customer;
    const products = route.params?.products || [];

    // --- State cho Quick Order ---
    const [quickOrderSession, setQuickOrderSession] = useState(SESSIONS.find(s => s.hour > new Date().getHours())?.key || SESSIONS[0].key);
    const [quickOrderCart, setQuickOrderCart] = useState({}); 

    if (!customer) {
        Alert.alert("Lỗi", "Không tìm thấy thông tin khách hàng.");
        navigation.goBack();
        return null;
    }
    
    // --------------------------------------------------
    // 💡 LOGIC GIỎ HÀNG NHANH (ĐA SẢN PHẨM)
    // --------------------------------------------------
    
    // Hàm này cho phép cập nhật số lượng của TỪNG sản phẩm trong giỏ hàng
    const updateQuickCart = (productId, changeOrNewQty, isAbsolute = false) => {
        setQuickOrderCart(prevCart => {
            const currentQty = prevCart[productId] || 0;
            let newQty;

            if (isAbsolute) {
                newQty = Math.max(0, changeOrNewQty); 
            } else {
                newQty = Math.max(0, currentQty + changeOrNewQty);
            }
            
            if (newQty === 0) {
                const { [productId]: _, ...rest } = prevCart;
                return rest;
            }
            return { ...prevCart, [productId]: newQty };
        });
    };

    // Hàm tính tổng tiền
    const calculateCartTotal = () => {
        let total = 0;
        Object.keys(quickOrderCart).forEach(productId => {
            const product = products.find(p => p.id === productId);
            const quantity = quickOrderCart[productId];
            if (product && quantity > 0) {
                total += product.price * quantity;
            }
        });
        return total;
    };
    
    const total = calculateCartTotal(); 
    const hasItemsInCart = Object.keys(quickOrderCart).length > 0;


    // 🚀 Xử lý Đặt Đơn Hàng Nhanh
    const handleQuickPlaceOrder = async () => {
        // 1. TẠO DANH SÁCH ITEMS VÀ TỔNG TIỀN TỪ CART
        const items = [];
        let totalAmount = 0;
        
        Object.keys(quickOrderCart).forEach((productId) => {
            const qty = quickOrderCart[productId];
            if (qty > 0) {
                const product = products.find(p => p.id === productId);
                if (product) {
                    const itemTotal = qty * product.price;
                    totalAmount += itemTotal;
                    items.push({
                        name: product.name,
                        price: product.price,
                        productId: product.id,
                        quantity: qty,
                        total: itemTotal,
                    });
                }
            }
        });

        if (items.length === 0) { 
            Alert.alert("Lỗi", "Vui lòng chọn ít nhất một sản phẩm.");
            return;
        }

        const firebaseItems = items.reduce((acc, item, index) => {
            acc[index] = item;
            return acc;
        }, {});


        const session = SESSIONS.find(s => s.key === quickOrderSession);
        const now = new Date();
        const today = now.toISOString().split("T")[0];

        try {
            // 2. Kiểm tra trùng lặp đơn hàng (Giữ nguyên)
            const ordersRef = ref(db, "orders");
            const snapshot = await get(ordersRef);

            if (snapshot.exists()) {
                const allOrders = snapshot.val();
                const existingOrder = Object.values(allOrders).find(
                    (o) =>
                        o.customerId === customer.id &&
                        o.deliveryDate === today &&
                        o.deliverySession === quickOrderSession
                );

                if (existingOrder) {
                    const formattedDate = today.split("-").reverse().join("-");
                    Alert.alert(
                        "⚠️ Khách đã có đơn hàng",
                        `${customer.name} đã đặt đơn giao ${
                            session.label.split(' ')[0].toLowerCase()
                        } vào ngày hôm nay (${formattedDate}).`
                    );
                    return;
                }
            }

            // 3. Tạo đơn hàng mới
            const orderDate = today;
            const paymentPeriod = getPaymentPeriod(now);

            const newOrder = {
                address: customer.address || "Địa chỉ không xác định",
                createdAt: Date.now(),
                customerId: customer.id,
                customerName: customer.name,
                deliveryDate: today, 
                deliverySession: quickOrderSession,
                deliveryTime: getDeliveryTime(now, quickOrderSession),
                phone: customer.phone,
                total: totalAmount, 
                status: "pending",
                paymentStatus: "unpaid",
                orderDate: orderDate, 
                paymentPeriod: paymentPeriod,
                items: firebaseItems, 
            };

            const newRef = push(ref(db, "orders"));
            await set(newRef, newOrder);
            const orderId = newRef.key;

            // 4. Cập nhật công nợ 
            await updatePaymentForOrder(customer.id, paymentPeriod, orderId, totalAmount);

            Alert.alert("✅ Thành công", `Đã tạo đơn hàng nhanh cho ${customer.name} (Tổng ${items.length} loại sản phẩm).`);
            
            // Quay về màn hình trước
            navigation.goBack(); 

        } catch (error) {
            Alert.alert("❌ Lỗi", "Không thể tạo đơn hàng. Vui lòng thử lại.");
            console.error(error);
        }
    };


    // --- RENDER UI ---
    return (
        // 🚨 Sử dụng SafeAreaView từ 'react-native-safe-area-context'
        <SafeAreaView style={styles.container}> 
            <ScrollView contentContainerStyle={styles.scrollContent}>
             
                <Text style={styles.customerInfo}>
                    Khách hàng: <Text style={styles.customerNameValue}>{customer.name}</Text>
                </Text>
                <Text style={styles.customerInfo}>
                    Địa chỉ: {customer.address}
                </Text>
                        
                {/* CHỌN SẢN PHẨM (GIỎ HÀNG ĐA SẢN PHẨM) */}
                <Text style={styles.label}>Chọn số lượng sản phẩm:</Text>
                
                <View style={styles.productSelectionContainer}>
                    {products.map((p) => {
                        const currentQty = quickOrderCart[p.id] || 0;

                        return (
                            <View key={p.id} style={styles.cartItemRow}>
                                {/* Tên sản phẩm */}
                                <Text style={styles.cartItemName}>
                                    {p.name} ({p.price.toLocaleString()}₫/bao)
                                </Text>

                                {/* Điều khiển số lượng */}
                                <View style={styles.quantityControl}>
                                    <TouchableOpacity
                                        style={styles.qtyButton}
                                        onPress={() => updateQuickCart(p.id, -1)}
                                        disabled={currentQty === 0}
                                    >
                                        <Text style={styles.qtyButtonText}>-</Text>
                                    </TouchableOpacity>
                                    
                                    <TextInput
                                        style={styles.qtyInput}
                                        keyboardType="numeric"
                                        value={String(currentQty)} 
                                        onChangeText={(text) => {
                                            const num = parseInt(text.replace(/[^0-9]/g, '')) || 0;
                                            updateQuickCart(p.id, num, true);
                                        }}
                                        placeholder="0"
                                        maxLength={3}
                                    />
                                    
                                    <TouchableOpacity
                                        style={[styles.qtyButton, styles.qtyButtonPlus]}
                                        onPress={() => updateQuickCart(p.id, 1)}
                                    >
                                        <Text style={[styles.qtyButtonText, styles.qtyButtonPlusText]}>+</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        );
                    })}
                </View>
                        
                {/* CHỌN BUỔI GIAO */}
                <Text style={styles.label}>Buổi giao hàng (Hôm nay):</Text>
                <View style={styles.sessionContainer}>
                    {SESSIONS.map(session => {
                        const isToday = new Date().toISOString().split("T")[0] === new Date().toISOString().split("T")[0];
                        const isPast = isToday && session.hour <= new Date().getHours();
                        if (isPast) return null;

                        return (
                            <TouchableOpacity
                                key={session.key}
                                style={[
                                    styles.sessionButton,
                                    quickOrderSession === session.key && styles.sessionButtonSelected,
                                ]}
                                onPress={() => setQuickOrderSession(session.key)}
                            >
                                <Text
                                    style={[
                                        styles.sessionText,
                                        quickOrderSession === session.key && styles.sessionTextSelected,
                                    ]}
                                >
                                    {session.label}
                                </Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>

                {/* TỔNG KẾT */}
                <View style={styles.totalBox}>
                    <Text style={styles.totalText}>Tổng tiền: </Text>
                    <Text style={styles.totalValue}>{total.toLocaleString()}₫</Text>
                </View>

                {/* NÚT XÁC NHẬN */}
                <TouchableOpacity
                    style={[styles.actionButton, styles.confirmButton]}
                    onPress={handleQuickPlaceOrder}
                    disabled={!hasItemsInCart} 
                >
                    <Text style={styles.buttonText}>
                        Xác nhận đặt đơn ({hasItemsInCart ? Object.keys(quickOrderCart).length : 0} loại)
                    </Text>
                </TouchableOpacity>

                {/* NÚT HỦY */}
                <TouchableOpacity
                    style={[styles.actionButton, styles.cancelButton]}
                    onPress={() => navigation.goBack()}
                >
                    <Text style={styles.buttonText}>Hủy và Quay lại</Text>
                </TouchableOpacity>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#E0F2F1",
    },
    scrollContent: {
        padding: 15,
    },
  
    customerInfo: {
        fontSize: 15,
        color: '#555',
        marginBottom: 5,
        borderBottomWidth: 1,
        borderBottomColor: '#ddd',
        paddingBottom: 5,
    },
    customerNameValue: {
        fontWeight: 'bold',
        color: SECONDARY_COLOR,
    },
    label: {
        fontSize: 16,
        fontWeight: '700',
        color: '#333',
        marginTop: 20,
        marginBottom: 10,
    },
    productSelectionContainer: {
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        padding: 5,
        backgroundColor: '#F5F5F5',
    },
    cartItemRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 10,
        paddingHorizontal: 8,
        marginBottom: 4,
        backgroundColor: 'white',
        borderRadius: 6,
        elevation: 0.5,
        borderWidth: 1,
        borderColor: '#eee',
    },
    cartItemName: {
        fontSize: 15, 
        fontWeight: '600',
        color: '#333',
        flex: 1,
        paddingRight: 10,
    },
    quantityControl: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    qtyButton: {
        backgroundColor: SECONDARY_COLOR,
        paddingHorizontal: 15, 
        paddingVertical: 8, 
        borderRadius: 8,
    },
    qtyButtonPlus: {
        backgroundColor: PRIMARY_COLOR,
    },
    qtyButtonText: {
        fontSize: 18, 
        fontWeight: 'bold',
        color: '#fff',
    },
    qtyInput: {
        borderWidth: 1,
        borderColor: '#ccc',
        borderRadius: 4,
        width: 45,
        textAlign: 'center',
        marginHorizontal: 8,
        paddingVertical: 3,
        fontSize: 16, 
        backgroundColor: '#fff',
    },
    sessionContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        flexWrap: 'wrap',
    },
    sessionButton: {
        padding: 10,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: PRIMARY_COLOR,
        backgroundColor: '#fff',
        flex: 1,
        marginHorizontal: 4,
        marginBottom: 5,
        alignItems: 'center',
        minWidth: '30%',
    },
    sessionButtonSelected: {
        backgroundColor: SECONDARY_COLOR,
        borderColor: SECONDARY_COLOR,
    },
    sessionText: {
        fontSize: 14,
        color: PRIMARY_COLOR,
        textAlign: 'center',
        fontWeight: '600',
    },
    sessionTextSelected: {
        color: '#fff',
        fontWeight: 'bold',
    },
    totalBox: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: 15,
        backgroundColor: ORANGE_COLOR, 
        borderRadius: 10,
        marginTop: 30,
        marginBottom: 15,
        elevation: 3,
    },
    totalText: {
        fontSize: 18, 
        fontWeight: 'bold',
        color: '#fff',
    },
    totalValue: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#fff',
    },
    actionButton: {
        padding: 15,
        borderRadius: 10,
        marginTop: 10,
        alignItems: 'center',
    },
    confirmButton: {
        backgroundColor: PRIMARY_COLOR,
    },
    cancelButton: {
        backgroundColor: '#9E9E9E', 
    },
    buttonText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: 16,
    },
});