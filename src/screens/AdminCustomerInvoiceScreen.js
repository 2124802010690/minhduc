import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    FlatList,
    ActivityIndicator,
    TouchableOpacity,
    StyleSheet,
    Platform,
    Alert, // Import Alert để hiển thị thông báo
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

// 🚨 Cần Import Firebase
// Đảm bảo bạn đã khởi tạo db ở đây hoặc tệp firebase.js
import { db } from "../firebase/firebase"; 
import { ref, update, get } from "firebase/database"; 


// Import InvoiceDetailView đã có sẵn của bạn
import AdminCustomerInvoiceDetailScreen from "./AdminCustomerInvoiceDetailScreen"; // Đảm bảo đường dẫn chính xác

// ==============================================================================
// HÀM TIỆN ÍCH
// ==============================================================================
const formatPeriod = (period) => {
    if (!period) return "N/A";
    const [start, end] = period.split('_to_');
    const formatDate = (dateString) => {
        if (!dateString) return "N/A";
        const [year, month, day] = dateString.split('-');
        return `${day}/${month}/${year}`;
    };
    try {
        return `Từ ${formatDate(start)} đến ${formatDate(end)}`; 
    } catch (e) {
        return period.replace('_to_', ' đến ');
    }
};

const formatCurrency = (amount) => {
    return (amount || 0).toLocaleString() + " đ";
};

// ==============================================================================
// 🌟 HÀM XÁC NHẬN THANH TOÁN TRONG FIREBASE
// ==============================================================================
/**
 * Cập nhật trạng thái thanh toán cho kỳ công nợ và các đơn hàng liên quan.
 * @param {string} customerId ID khách hàng 
 * @param {string} periodKey Khóa kỳ thanh toán 
 * @param {Array<object>} periodOrders Danh sách các đơn hàng trong kỳ
 */
async function handleConfirmPayment(customerId, periodKey, periodOrders) {
    try {
        const updates = {};
        const now = Date.now();
        const totalAmount = periodOrders.reduce((sum, order) => sum + (order.total || 0), 0);
        
        // 1. Cập nhật node payments: Đặt paid: true và paidAt
        // Đường dẫn: payments/{customerId}/{periodKey}
        updates[`payments/${customerId}/${periodKey}/paid`] = true;
        updates[`payments/${customerId}/${periodKey}/paidAt`] = now;

        // Tùy chọn: Đảm bảo trường total được cập nhật chính xác (hoặc bỏ qua nếu đã chắc chắn)
        updates[`payments/${customerId}/${periodKey}/total`] = totalAmount;

        // 2. Cập nhật node orders: Đặt paymentStatus cho TẤT CẢ đơn hàng trong kỳ là 'paid'
        periodOrders.forEach(order => {
            // Giả định order.key là key thực tế trong node /orders
            if (order.key) { 
                updates[`orders/${order.key}/paymentStatus`] = "paid";
            }
        });

        await update(ref(db), updates);

        Alert.alert("✅ Thành công", `Đã xác nhận thanh toán kỳ ${formatPeriod(periodKey)} (Tổng: ${formatCurrency(totalAmount)})`);
        return true;

    } catch (error) {
        console.error("Lỗi khi xác nhận thanh toán:", error);
        Alert.alert("❌ Lỗi", "Không thể xác nhận thanh toán. Vui lòng kiểm tra kết nối.");
        return false;
    }
}


// ==============================================================================
// MÀN HÌNH DANH SÁCH HÓA ĐƠN THEO KHÁCH HÀNG
// ==============================================================================
export default function AdminCustomerInvoiceScreen({ 
    customerData, 
    setSelectedCustomerData, 
    navigation 
}) {
    // 🚨 Lấy customerId từ customerData
    const { customerName, orders, customerId } = customerData; 
    
    const [selectedPeriod, setSelectedPeriod] = useState(null); 
    const [periods, setPeriods] = useState({});
    const [loading, setLoading] = useState(true);
    const [refreshKey, setRefreshKey] = useState(0); // Key để kích hoạt tải lại dữ liệu sau thanh toán

    
    // 🔥 LOGIC TẢI VÀ GOM NHÓM DỮ LIỆU CÔNG NỢ
    useEffect(() => {
        const loadPeriodsData = async () => {
            if (!customerId) return;

            setLoading(true);
            try {
                // 1. Tải trạng thái thanh toán từ node 'payments'
                const paymentsSnapshot = await get(ref(db, `payments/${customerId}`));
                const paymentsData = paymentsSnapshot.exists() ? paymentsSnapshot.val() : {};

                // 2. Gom nhóm đơn hàng và kết hợp với trạng thái thanh toán
                const groupedPeriods = orders.reduce((acc, order) => {
                    const paymentPeriod = order.paymentPeriod;
                    if (paymentPeriod) {
                        if (!acc[paymentPeriod]) {
                            acc[paymentPeriod] = {
                                orders: [],
                                total: 0,
                                isPaid: false, // Mặc định là chưa thanh toán
                            };
                        }
                        
                        // Lấy trạng thái paid từ node payments (ưu tiên)
                        const paymentStatus = paymentsData[paymentPeriod]?.paid === true;
                        
                        acc[paymentPeriod].orders.push(order);
                        acc[paymentPeriod].total += (order.total || 0);
                        
                        // Cập nhật trạng thái thanh toán (ưu tiên trạng thái từ node payments)
                        if (paymentStatus) {
                            acc[paymentPeriod].isPaid = true;
                        }
                    }
                    return acc;
                }, {});

                setPeriods(groupedPeriods);

            } catch (error) {
                console.error("Lỗi khi tải dữ liệu công nợ:", error);
                Alert.alert("Lỗi", "Không thể tải dữ liệu thanh toán từ Firebase.");
            } finally {
                setLoading(false);
            }
        };

        loadPeriodsData();
    }, [orders, customerId, refreshKey]); // Thêm refreshKey để kích hoạt tải lại

    
    // Hàm gọi xác nhận thanh toán
    const confirmPayment = (periodKey) => {
        const periodData = periods[periodKey];
        if (!periodData) return;
        
        // Đảm bảo đơn hàng có key
        const ordersWithKeys = periodData.orders.map(o => ({
            ...o, 
            key: o.key // Giả định order.key đã được truyền từ màn hình trước
        })); 

        Alert.alert(
            "Xác nhận thanh toán",
            `Bạn có chắc chắn muốn xác nhận KH ${customerName} đã thanh toán ${formatCurrency(periodData.total)} cho kỳ ${formatPeriod(periodKey)}?`,
            [
                { text: "Hủy", style: "cancel" },
                {
                    text: "Xác nhận",
                    onPress: async () => {
                        const success = await handleConfirmPayment(
                            customerId, 
                            periodKey, 
                            ordersWithKeys
                        );
                        if (success) {
                            setRefreshKey(prev => prev + 1); // Kích hoạt tải lại dữ liệu
                        }
                    },
                    style: 'destructive'
                },
            ]
        );
    };

    // Thiết lập Header và nút back (Giữ nguyên)
    useEffect(() => {
        navigation.setOptions({
            title: `   Hóa Đơn của ${customerName}`,
            headerLeft: () => (
                <TouchableOpacity
                    onPress={() => setSelectedCustomerData(null)}
                    style={styles.headerBackContainer}
                >
                    <Ionicons
                        name={Platform.OS === "ios" ? "chevron-back" : "arrow-back"}
                        size={24}
                        color="#007aff"
                    />
                </TouchableOpacity>
            ),
        });

        return () =>
            navigation.setOptions({
                title: "Quản Lý Khách Hàng",
                headerLeft: undefined,
            });
    }, [navigation, customerName, setSelectedCustomerData]);


    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#078d49" />
                <Text style={{marginTop: 10}}>Đang tải dữ liệu công nợ...</Text>
            </View>
        );
    }
    
    // Nếu có kỳ hóa đơn được chọn, hiển thị chi tiết 
    if (selectedPeriod) {
        // Lấy trạng thái isPaid và orders từ periods[selectedPeriod]
        const periodData = periods[selectedPeriod];

        return (
            <AdminCustomerInvoiceDetailScreen 
                periodKey={selectedPeriod} 
                periodOrders={periodData.orders} 
                setSelectedPeriod={setSelectedPeriod} 
                navigation={navigation} 
                confirmPayment={confirmPayment} // Truyền hàm xác nhận
                isPaid={periodData.isPaid} // 🚨 Truyền trạng thái thanh toán
            />
        );
    }
    
    // Nếu không có kỳ hóa đơn
    if (Object.keys(periods).length === 0) {
        return (
            <View style={styles.center}>
                <Text style={styles.noInvoiceText}>
                    Khách hàng này chưa có hóa đơn đã giao theo kỳ.
                </Text>
            </View>
        );
    }

    // Hiển thị danh sách các kỳ hóa đơn
    const periodList = Object.entries(periods)
        .sort(([k1], [k2]) => k2.localeCompare(k1))
        .map(([key, data]) => ({ key, ...data }));

    const renderPeriodItem = ({ item }) => {
        const { key: periodKey, orders: periodOrders, total: totalPeriodAmount, isPaid } = item;
        const totalOrders = periodOrders.length;
        const isUnpaid = !isPaid;
        
        // Thiết lập màu sắc dựa trên trạng thái thanh toán
        const periodStyle = isPaid ? styles.periodButtonPaid : styles.periodButtonUnpaid;

        return (
            <View style={styles.cardContainer}>
                <TouchableOpacity
                    style={[styles.periodButton, periodStyle]}
                    onPress={() => setSelectedPeriod(periodKey)} 
                >
                    <View style={styles.periodTextContainer}>
                        <Text style={styles.periodTitle}>
                            🗓️ {formatPeriod(periodKey)}
                        </Text>
                        <Text style={styles.periodTotal}>
                            Tổng tiền: {formatCurrency(totalPeriodAmount)}
                        </Text>

                    </View>
                    
                    {/* 🌟 CỘT TRẠNG THÁI THANH TOÁN (GIỐNG MÀN HÌNH KHÁCH HÀNG) */}
                    <View style={styles.statusContainer} pointerEvents="none">
                        <Ionicons 
                            name={isPaid ? "checkmark-circle" : "time-outline"} 
                            size={24} 
                            color={isPaid ? '#078d49' : '#d9534f'}
                        />
                        <Text style={[styles.statusText, isPaid ? styles.paidStatusText : styles.unpaidStatusText]}>
                            {isPaid ? "Đã thanh toán" : "Chưa thanh toán"}
                        </Text>
                        <Text style={styles.arrowIcon}>›</Text>
                    </View>
                </TouchableOpacity>
                
                {/* 🌟 NÚT XÁC NHẬN THANH TOÁN CHỈ HIỂN THỊ KHI CHƯA THANH TOÁN */}
                {isUnpaid && (
                    <TouchableOpacity
                        style={styles.confirmPaymentButton}
                        onPress={() => confirmPayment(periodKey)}
                    >
                        <Ionicons name="checkmark-circle" size={20} color="white" />
                        <Text style={styles.confirmPaymentText}>
                            Xác nhận Đã Thanh Toán
                        </Text>
                    </TouchableOpacity>
                )}
            </View>
        );
    };

    return (
        <View style={{ flex: 1, backgroundColor: '#f0f2f5' }}>
            <FlatList
                data={periodList}
                keyExtractor={(item) => item.key}
                contentContainerStyle={styles.flatListContent}
                renderItem={renderPeriodItem}
                ListHeaderComponent={() => (
                    <Text style={styles.listHeader}>
                        Chọn kỳ hóa đơn để xem chi tiết
                    </Text>
                )}
            />
        </View>
    );
}

// ==============================================================================
// STYLES (ĐÃ CẬP NHẬT CHO GIAO DIỆN MỚI)
// ==============================================================================
const styles = StyleSheet.create({
    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: '#f0f2f5', 
    },
    headerBackContainer: {
        marginLeft: 10,
        flexDirection: "row",
        alignItems: "center",
    },
    listHeader: {
        fontSize: 16,
        fontWeight: '600',
        color: '#666',
        paddingVertical: 10,
        textAlign: 'center',
    },
    noInvoiceText: {
        fontSize: 16, 
        color: '#666'
    },
    flatListContent: {
        padding: 10,
    },
    // THẺ CHỨA KỲ THANH TOÁN
    cardContainer: {
        marginBottom: 10,
        borderRadius: 10,
        backgroundColor: 'white',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 3,
    },
    // NÚT KỲ HÓA ĐƠN
    periodButton: {
        padding: 15,
        borderTopLeftRadius: 10,
        borderTopRightRadius: 10,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: 'white',
    },
    periodButtonUnpaid: {
        borderLeftWidth: 6,
        borderLeftColor: '#f0ad4e', // Màu vàng/cam cho Chưa Thanh Toán
    },
    periodButtonPaid: {
        borderLeftWidth: 6,
        borderLeftColor: '#5cb85c', // Màu xanh lá cho Đã Thanh Toán
        backgroundColor: '#f9fff9', // Nền nhạt hơn
    },
    periodTextContainer: {
        flex: 1,
    },
    periodTitle: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
        marginBottom: 3,
    },
    periodTotal: {
        fontSize: 16, 
        fontWeight: "bold",
        color: "#d9534f", // Màu đỏ cho tổng tiền
        marginTop: 4,
    },

    // 🚨 STYLE TRẠNG THÁI MỚI (GIỐNG MÀN HÌNH KHÁCH HÀNG)
    statusContainer: {
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: 15,
        minWidth: 90, 
    },
    statusText: {
        fontSize: 11,
        fontWeight: 'bold',
        marginTop: 4,
        textAlign: 'center',
    },
    paidStatusText: {
        color: '#078d49', // Xanh lá
    },
    unpaidStatusText: {
        color: '#d9534f', // Đỏ
    },
    arrowIcon: {
        fontSize: 20,
        color: '#ccc', // Mũi tên mờ
        fontWeight: 'bold',
        position: 'absolute', // Đặt mũi tên ở góc
        right: 0,
        top: 0,
        bottom: 0,
        lineHeight: 80, // Căn giữa theo chiều dọc
    },
    // NÚT XÁC NHẬN RIÊNG
    confirmPaymentButton: {
        backgroundColor: '#078d49', // Màu xanh đậm
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        // Chỉ làm tròn dưới để kết hợp với periodButton
        borderBottomLeftRadius: 10, 
        borderBottomRightRadius: 10,
        borderTopWidth: 1, // Đường kẻ nhỏ để tách biệt
        borderTopColor: '#f0f2f5', 
    },
    confirmPaymentText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: 15,
        marginLeft: 8,
    },
});