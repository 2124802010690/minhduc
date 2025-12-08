import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    Platform,
    ActivityIndicator,
    Alert
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

// 🚨 Cần Import Firebase
import { ref as dbRef, update } from "firebase/database"; 
import { db } from "../firebase/firebase"; // Đảm bảo đường dẫn chính xác

// ======================================================================
// FORMAT & UTILS
// ======================================================================
const formatPeriod = (period) => {
    if (!period) return "N/A";
    const [start, end] = period.split("_to_");
    const fx = (d) =>
        d ? `${d.split("-")[2]}/${d.split("-")[1]}/${d.split("-")[0]}` : d;
    return `Từ ngày ${fx(start)} đến ngày ${fx(end)}`;
};

const formatDayAndMonth = (dateString) => {
    if (!dateString) return "N/A";
    const p = dateString.split("-");
    return `${p[2]}/${p[1]}`;
};

const formatCurrency = (amount) => {
    return (amount || 0).toLocaleString() + " đ";
};

// Hàm này cần được truyền từ màn hình Admin nếu bạn muốn dùng
// để tự động tính Period Key dựa trên ngày giao hàng (nếu bạn không truyền periodKey)
const getPeriodKeyFromDeliveryDate = (dateString) => {
    if (!dateString) return null;
    const [year, month, day] = dateString.split("-").map(Number);
    let periodStart, periodEnd;
    if (day >= 1 && day <= 10) {
        periodStart = `${year}-${String(month).padStart(2, "0")}-01`;
        periodEnd   = `${year}-${String(month).padStart(2, "0")}-10`;
    } 
    else if (day >= 11 && day <= 20) {
        periodStart = `${year}-${String(month).padStart(2, "0")}-11`;
        periodEnd   = `${year}-${String(month).padStart(2, "0")}-20`;
    } 
    else {
        const lastDay = new Date(year, month, 0).getDate();
        periodStart = `${year}-${String(month).padStart(2, "0")}-21`;
        periodEnd   = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
    }
    return `${periodStart}_to_${periodEnd}`;
};

const calculateItemSummary = (orders) => {
    const summary = {};
    orders.forEach((order) => {
        if (!Array.isArray(order.items)) return;
        order.items.forEach((item) => {
            const q = item.quantity || 0;
            const p = item.price || 0;
            const t = q * p;
            if (!item.name) return;
            const itemKey = `${item.name}-${p}`;
            if (!summary[itemKey]) {
                summary[itemKey] = {
                    name: item.name,
                    quantity: 0,
                    total: 0,
                    price: p,
                };
            }
            summary[itemKey].quantity += q;
            summary[itemKey].total += t;
        });
    });
    const calculatedGrandTotal = Object.values(summary).reduce(
        (s, d) => s + d.total, 0
    );
    return {
        summary: Object.values(summary).map(d => [d.name, d]),
        calculatedGrandTotal,
    };
};

const calculateDailySummary = (orders) => {
    const daily = {};
    orders.forEach((order) => {
        const date = formatDayAndMonth(order.deliveryDate);
        if (!daily[date]) {
            daily[date] = {};
        }
        order.items.forEach((item) => {
            const name = item.name;
            const qty = item.quantity || 0;
            if (!daily[date][name]) {
                daily[date][name] = 0;
            }
            daily[date][name] += qty;
        });
    });
    return daily;
};


// ======================================================================
// COMPONENT
// ======================================================================

const InvoiceDetailView = ({
    periodOrders,
    navigation,
    setSelectedPeriod, // Cho Khách hàng & Admin
    setSelectedCustomerData, // Dùng để xác định chế độ Admin
    periodKey: propPeriodKey, // Key kỳ được truyền vào (ưu tiên)
}) => {
    const [isPaid, setIsPaid] = useState(false);
    const [isUpdating, setIsUpdating] = useState(false);
    
    // TÍNH TOÁN
    const { summary: itemSummary, calculatedGrandTotal } =
        calculateItemSummary(periodOrders || []);

    const dailySummary = calculateDailySummary(periodOrders || []);
    
    // Sử dụng propPeriodKey nếu có, nếu không thì tự tính từ đơn hàng đầu tiên
    const finalPeriodKey = propPeriodKey || (periodOrders?.length ? getPeriodKeyFromDeliveryDate(periodOrders[0].deliveryDate) : null);
    
    const isCustomerMode = !setSelectedCustomerData; // Nếu không có hàm set Customer Data -> Chế độ khách hàng

    // 1. KIỂM TRA TRẠNG THÁI THANH TOÁN 
    useEffect(() => {
        if (periodOrders && periodOrders.length > 0) {
            // Lấy trạng thái isPaid từ đơn hàng đầu tiên (giả định tất cả đơn hàng trong kỳ có cùng trạng thái)
            // Trong Admin, trạng thái thực tế nên được đọc từ node /payments (như code tôi đã cung cấp trước đó)
            // nhưng ở đây, chúng ta sẽ dựa vào prop periodOrders để đơn giản hóa.
            const paidStatus = periodOrders[0].isPaid === true || periodOrders[0].paymentStatus === 'paid';
            setIsPaid(paidStatus);
        }
    }, [periodOrders]);


    // 2. CHỨC NĂNG XÁC NHẬN THANH TOÁN (Chỉ dành cho Admin)
    const handlePaymentConfirmation = async () => {
        if (isPaid || isUpdating || !finalPeriodKey) return;

        Alert.alert(
            "Xác nhận Thanh toán",
            `Bạn có chắc chắn muốn xác nhận KH ${periodOrders[0]?.customerName || 'này'} đã thanh toán tổng cộng ${calculatedGrandTotal.toLocaleString()} đ cho kỳ ${formatPeriod(finalPeriodKey)}?`,
            [
                { text: "Hủy", style: "cancel" },
                { 
                    text: "Xác nhận", 
                    onPress: async () => {
                        setIsUpdating(true);
                        try {
                            const updates = {};
                            const customerId = periodOrders[0]?.customerId;
                            
                            // Cập nhật node payments (Ưu tiên)
                            if (customerId) {
                                updates[`payments/${customerId}/${finalPeriodKey}/paid`] = true;
                                updates[`payments/${customerId}/${finalPeriodKey}/paidAt`] = Date.now();
                            }
                            
                            // Cập nhật trạng thái paymentStatus = 'paid' cho TẤT CẢ đơn hàng trong kỳ
                            periodOrders.forEach(order => {
                                // Sử dụng order.key hoặc order.id để tham chiếu đúng vị trí
                                const orderKey = order.key || order.id; 
                                if (orderKey) {
                                    updates[`orders/${orderKey}/paymentStatus`] = 'paid';
                                    updates[`orders/${orderKey}/isPaid`] = true; // Cập nhật cả isPaid
                                }
                            });

                            await update(dbRef(db), updates);
                            setIsPaid(true); // Cập nhật UI ngay lập tức
                            Alert.alert("✅ Thành công", `Đã xác nhận thanh toán kỳ ${formatPeriod(finalPeriodKey)} thành công!`);
                        } catch (error) {
                            console.error("Lỗi khi xác nhận thanh toán:", error);
                            Alert.alert("❌ Lỗi", "Không thể cập nhật trạng thái thanh toán.");
                        } finally {
                            setIsUpdating(false);
                        }
                    },
                    style: 'destructive' // Đánh dấu là hành động quan trọng
                }
            ]
        );
    };


    // 3. THIẾT LẬP HEADER
    useEffect(() => {
        const goBack = () => {
            if (setSelectedPeriod) {
                setSelectedPeriod(null);
            } else {
                navigation.goBack();
            }
        };

        const title = isPaid ? "✅ ĐÃ THANH TOÁN" : "Chi Tiết Kỳ Hóa Đơn";

        navigation.setOptions({
            title: title,
            headerLeft: () => (
                <TouchableOpacity
                    onPress={goBack}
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

        // Cleanup: Đặt lại tiêu đề khi rời màn hình
        return () =>
            navigation.setOptions({
                title: isCustomerMode ? "Hóa Đơn Của Bạn" : "Quản Lý Hóa Đơn",
                headerLeft: undefined,
            });
    }, [navigation, setSelectedPeriod, isPaid, isCustomerMode]);

    if (!periodOrders || periodOrders.length === 0) {
        return (
            <View style={styles.detailContainer}>
                 <Text
                     style={{
                         textAlign: "center",
                         marginTop: 50,
                         fontSize: 16,
                         color: "#777",
                     }}
                 >
                     Không có đơn hàng nào trong kỳ này.
                 </Text>
            </View>
        );
    }

    const isUnpaid = !isPaid;
    const statusIcon = isPaid ? "checkmark-circle" : "alert-circle";
    const infoBoxStyle = isPaid ? styles.paidInfoBox : styles.unpaidInfoBox;


    return (
        <ScrollView style={styles.detailContainer}>
            <Text style={styles.detailTitle}>HÓA ĐƠN THANH TOÁN KỲ</Text>

            {/* KỲ THANH TOÁN & TRẠNG THÁI */}
            <View style={[styles.infoBox, infoBoxStyle]}>
                
                {/* 🚨 HIỂN THỊ TRẠNG THÁI */}
                <View style={styles.statusRow}>
                    <Ionicons 
                        name={statusIcon} 
                        size={22} 
                        color={isPaid ? styles.paidStatusText.color : styles.unpaidStatusText.color}
                        style={{marginRight: 8}}
                    />
                    <Text style={[styles.paymentStatusTitle, isPaid ? styles.paidStatusText : styles.unpaidStatusText]}>
                        **{isPaid ? "ĐÃ THANH TOÁN" : "CHƯA THANH TOÁN"}**
                    </Text>
                </View>

                <View style={styles.divider} />

                <Text style={styles.infoBoxHeader}>📅 Kỳ thanh toán</Text>
                <Text style={styles.infoBoxPeriodValue}>{formatPeriod(finalPeriodKey)}</Text>

                <View style={styles.divider} />

                <View style={styles.totalRow}>
                    <Text style={styles.infoBoxTotalLabel}>TỔNG TIỀN PHẢI TRẢ:</Text>
                    <Text style={[styles.infoBoxTotalValue, isPaid && { color: '#078d49' }]}>
                        {formatCurrency(calculatedGrandTotal)}
                    </Text>
                </View>

            </View>

            {/* 🚨 NÚT XÁC NHẬN CHỈ DÀNH CHO ADMIN */}
            {isCustomerMode === false && isUnpaid && (
                <TouchableOpacity
                    style={styles.confirmButton}
                    onPress={handlePaymentConfirmation}
                    disabled={isUpdating}
                >
                    {isUpdating ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.confirmButtonText}>
                            💰 Xác Nhận Đã Thanh Toán
                        </Text>
                    )}
                </TouchableOpacity>
            )}

            {/* BẢNG TỔNG HỢP SẢN PHẨM */}
            <View style={styles.summaryTable}>
                <Text style={styles.summaryHeader}>
                    💰 Bảng Tổng Hợp Sản Phẩm & Thành Tiền
                </Text>

                <View style={[styles.tableRow, styles.tableHeader]}>
                    <Text style={[styles.tableCell, styles.cellName, styles.boldText]}>
                        Sản phẩm
                    </Text>
                    <Text style={[styles.tableCell, styles.cellQuantity, styles.boldText]}>
                        SL
                    </Text>
                    <Text style={[styles.tableCell, styles.cellPrice, styles.boldText]}>
                        Đơn giá
                    </Text>
                    <Text style={[styles.tableCell, styles.cellTotal, styles.boldText]}>
                        Thành tiền
                    </Text>
                </View>

                {itemSummary.map(([name, data], index) => (
                    <View key={index} style={styles.tableRow}>
                        <Text style={[styles.tableCell, styles.cellName]}>{name}</Text>
                        <Text style={[styles.tableCell, styles.cellQuantity]}>
                            {data.quantity}
                        </Text>
                        <Text style={[styles.tableCell, styles.cellPrice]}>
                            {data.price.toLocaleString()} đ
                        </Text>
                        <Text style={[styles.tableCell, styles.cellTotal]}>
                            {data.total.toLocaleString()} đ
                        </Text>
                    </View>
                ))}

                <View style={[styles.tableRow, styles.tableFooter]}>
                    <Text
                        style={[
                            styles.tableCell,
                            styles.cellName,
                            { flex: 6, textAlign: "right", fontWeight: 'bold' },
                        ]}
                    >
                        TỔNG CỘNG:
                    </Text>
                    <Text
                        style={[
                            styles.tableCell,
                            styles.cellTotal,
                            { flex: 2.5, fontSize: 18 },
                        ]}
                    >
                        {formatCurrency(calculatedGrandTotal)}
                    </Text>
                </View>
            </View>

            {/* CHI TIẾT THEO NGÀY */}
            <View style={styles.detailTable}>
                <Text style={styles.detailHeader}>📌 Chi Tiết Số Lượng Giao Theo Ngày </Text>

                <View style={[styles.tr, styles.trHeader]}>
                    <Text style={[styles.tdDay, styles.th]}>Ngày</Text>
                    {itemSummary.map(([name], index) => (
                        <Text key={index} style={[styles.tdQty, styles.th]}>
                            {name}
                        </Text>
                    ))}
                </View>

                {Object.entries(dailySummary).map(([day, items]) => (
                    <View key={day} style={styles.tr}>
                        <Text style={styles.tdDay}>{day}</Text>
                        {itemSummary.map(([name]) => (
                            <Text key={name} style={styles.tdQty}>
                                {items[name] || 0}
                            </Text>
                        ))}
                    </View>
                ))}

                <View style={[styles.tr, styles.trFooter]}>
                    <Text style={[styles.tdDay, styles.th]}>TỔNG</Text>
                    {itemSummary.map(([_, data], index) => (
                        <Text key={index} style={[styles.tdQty, styles.th]}>
                            {data.quantity}
                        </Text>
                    ))}
                </View>
            </View>

            <View style={{ height: 50 }} />
        </ScrollView>
    );
};

export default InvoiceDetailView;

// ======================================================================
// STYLE CẬP NHẬT
// ======================================================================

const styles = StyleSheet.create({
    detailContainer: {
        flex: 1,
        padding: 16,
        backgroundColor: "#f0f2f5",
    },
    headerBackContainer: {
        marginLeft: 10,
        flexDirection: "row",
        alignItems: "center",
    },
    detailTitle: {
        fontSize: 24,
        fontWeight: "900",
        color: "#007aff",
        textAlign: "center",
        marginBottom: 18,
    },
    infoBox: {
        backgroundColor: "white",
        padding: 18,
        borderRadius: 12,
        marginBottom: 20,
        borderLeftWidth: 6,
        elevation: 5,
    },
    unpaidInfoBox: { // Style khi chưa thanh toán
        borderLeftColor: '#d9534f', // Đỏ
    },
    paidInfoBox: { // Style khi đã thanh toán
        borderLeftColor: '#078d49', // Xanh lá
        backgroundColor: '#e8fff5', // Nền nhẹ
    },
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    paymentStatusTitle: {
        fontSize: 18,
        fontWeight: '900',
    },
    paidStatusText: {
        color: '#078d49', // Xanh lá
    },
    unpaidStatusText: {
        color: '#d9534f', // Đỏ
    },
    infoBoxHeader: {
        fontSize: 15,
        fontWeight: "600",
        color: "#555",
    },
    infoBoxPeriodValue: {
        fontSize: 16,
        fontWeight: "bold",
        color: "#222",
        marginTop: 4,
    },
    divider: {
        height: 1,
        backgroundColor: "#ddd",
        marginVertical: 12,
    },
    totalRow: {
        flexDirection: "row",
        justifyContent: "space-between",
    },
    infoBoxTotalLabel: {
        fontSize: 16,
        fontWeight: "600",
        color: "#444",
    },
    infoBoxTotalValue: {
        fontSize: 20,
        color: "#d9534f",
        fontWeight: "bold",
    },
    
    // NÚT XÁC NHẬN (Admin)
    confirmButton: {
        backgroundColor: '#007aff', // Màu xanh dương
        padding: 15,
        borderRadius: 10,
        alignItems: 'center',
        marginBottom: 20,
        elevation: 5,
    },
    confirmButtonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    },
    
    // ... (Các styles khác của bảng giữ nguyên)
    detailTable: {
        backgroundColor: "white",
        borderRadius: 12,
        marginBottom: 20,
        overflow: "hidden",
        elevation: 4,
    },
    detailHeader: {
        padding: 12,
        fontSize: 16,
        fontWeight: "bold",
        backgroundColor: "#eafdff",
        color: "#007aff",
    },
    tr: {
        flexDirection: "row",
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderColor: "#ececec",
        alignItems: "center",
    },
    trHeader: {
        backgroundColor: "#d7f4ff",
        borderBottomWidth: 2,
        borderColor: "#00aaff",
    },
    trFooter: {
        backgroundColor: "#e2ffe2",
        borderTopWidth: 2,
        borderColor: "#00cc33",
    },
    tdDay: {
        flex: 1.5,
        textAlign: "center",
        fontWeight: "700",
        color: "#444",
    },
    tdQty: {
        flex: 1,
        textAlign: "center",
        color: "#333",
    },
    th: {
        fontWeight: "bold",
        color: "#000",
    },

    summaryTable: {
        backgroundColor: "white",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#e0e0e0",
        overflow: "hidden",
        elevation: 5,
        marginBottom: 20,
    },
    summaryHeader: {
        padding: 12,
        fontSize: 16,
        fontWeight: "bold",
        backgroundColor: "#f0faff",
        color: "#007aff",
    },
    tableRow: {
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderColor: "#f3f3f3",
    },
    tableHeader: {
        backgroundColor: "#e6f7ff",
        borderBottomWidth: 2,
        borderColor: "#007aff",
    },
    tableCell: {
        paddingHorizontal: 5,
        fontSize: 13,
        color: "#333",
    },
    cellName: {
        flex: 3,
        textAlign: "left",
        paddingLeft: 10,
        fontWeight: "500",
    },
    cellQuantity: {
        flex: 1,
        textAlign: "center",
        fontWeight: "600",
        color: "#078d49",
    },
    cellPrice: {
        flex: 2,
        textAlign: "right",
        color: "#444",
    },
    cellTotal: {
        flex: 2.5,
        textAlign: "right",
        paddingRight: 10,
        color: "#d9534f",
        fontWeight: "bold",
    },
    tableFooter: {
        backgroundColor: "#fff7e6",
        borderTopWidth: 2,
        borderColor: "#ffc107",
        paddingVertical: 12,
    },

    boldText: { fontWeight: "bold" },
});