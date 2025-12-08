import React, { useEffect } from "react";
import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    ScrollView,
    Platform
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

// ======================================================================
// 🔥 TÍNH KỲ THANH TOÁN TỰ ĐỘNG (CHUẨN 1-10, 11-20, 21-cuối tháng)
// ======================================================================
const getPeriodKeyFromDeliveryDate = (dateString) => {
    const [year, month, day] = dateString.split("-").map(Number);

    let periodStart, periodEnd;

    if (day >= 1 && day <= 10) {
        // Kỳ 1
        periodStart = `${year}-${String(month).padStart(2, "0")}-01`;
        periodEnd   = `${year}-${String(month).padStart(2, "0")}-10`;
    } 
    else if (day >= 11 && day <= 20) {
        // Kỳ 2
        periodStart = `${year}-${String(month).padStart(2, "0")}-11`;
        periodEnd   = `${year}-${String(month).padStart(2, "0")}-20`;
    } 
    else {
        // Kỳ 3
        const lastDay = new Date(year, month, 0).getDate();
        periodStart = `${year}-${String(month).padStart(2, "0")}-21`;
        periodEnd   = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
    }

    return `${periodStart}_to_${periodEnd}`;
};


// ======================================================================
// FORMAT & UTILS
// ======================================================================

const formatPeriod = (period) => {
    if (!period) return "N/A";
    const [start, end] = period.split("_to_");
    const fx = (d) =>
        d ? `${d.split("-")[2]}/${d.split("-")[1]}/${d.split("-")[0]}` : d;
    return `Từ ${fx(start)} đến ${fx(end)}`;
};

const formatDayAndMonth = (dateString) => {
    if (!dateString) return "N/A";
    const p = dateString.split("-");
    return `${p[2]}/${p[1]}`;
};

const formatCurrency = (amount) => {
    return (amount || 0).toLocaleString() + " đ";
};

// ===================
// 🔥 Tổng hợp sản phẩm + sửa lỗi thành tiền
// ===================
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
        (s, d) => s + d.total,
        0
    );

    return {
        summary: Object.values(summary).map(d => [d.name, d]),
        calculatedGrandTotal,
    };
};

// ==========================
// Tổng hợp theo ngày
// ==========================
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

const AdminCustomerInvoiceDetailScreen = ({
    periodOrders,
    navigation,
    setSelectedPeriod,
    // 🚨 THÊM PROP MỚI
    isPaid,
    confirmPayment, 
}) => {

    // TÍNH KỲ THANH TOÁN TỰ ĐỘNG TỪ NGÀY
    const periodKey = periodOrders?.length
        ? getPeriodKeyFromDeliveryDate(periodOrders[0].deliveryDate)
        : null;

    const { summary: itemSummary, calculatedGrandTotal } =
        calculateItemSummary(periodOrders || []);

    const dailySummary = calculateDailySummary(periodOrders || []);

    // Thiết lập Header và nút back (Giữ nguyên)
    useEffect(() => {
        navigation.setOptions({
            title: "   Chi Tiết Kỳ Hóa Đơn ",
            headerLeft: () => (
                <TouchableOpacity
                    onPress={() => setSelectedPeriod(null)}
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
                title: "Hóa Đơn Của Bạn",
                headerLeft: undefined,
            });
    }, []);

    if (!periodOrders || periodOrders.length === 0) {
        return (
            <View style={styles.detailContainer}>
                <Text style={styles.detailTitle}>HÓA ĐƠN THANH TOÁN KỲ</Text>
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
    
    // Thiết lập màu sắc và biểu tượng dựa trên trạng thái thanh toán
    const statusText = isPaid ? 'ĐÃ THANH TOÁN' : 'CHƯA THANH TOÁN';
    const statusColor = isPaid ? styles.statusPaid : styles.statusUnpaid;
    const statusIcon = isPaid ? "checkmark-circle-outline" : "alert-circle-outline";
    const infoBoxStyle = isPaid ? styles.infoBoxPaid : styles.infoBoxUnpaid;

    return (
        <ScrollView style={styles.detailContainer}>
            <Text style={styles.detailTitle}>HÓA ĐƠN THANH TOÁN KỲ</Text>

            {/* KỲ THANH TOÁN VÀ TRẠNG THÁI */}
            <View style={[styles.infoBox, infoBoxStyle]}> 
                
                {/* 🚨 HIỂN THỊ TRẠNG THÁI */}
                <View style={styles.statusRow}>
                    <Ionicons 
                        name={statusIcon} 
                        size={20} 
                        color={statusColor.color}
                        style={{marginRight: 8}}
                    />
                    <Text style={[styles.infoBoxHeader, statusColor]}>
                        TRẠNG THÁI: {statusText}
                    </Text>
                </View>

                <View style={styles.divider} />
                
                <Text style={styles.infoBoxHeader}>📅 Kỳ thanh toán</Text>
                <Text style={styles.infoBoxPeriodValue}>{formatPeriod(periodKey)}</Text>

                <View style={styles.divider} />

                <View style={styles.totalRow}>
                    <Text style={styles.infoBoxTotalLabel}>TỔNG TIỀN PHẢI TRẢ:</Text>
                    <Text style={styles.infoBoxTotalValue}>
                        {formatCurrency(calculatedGrandTotal)}
                    </Text>
                </View>
                
                {/* 🚨 NÚT XÁC NHẬN THANH TOÁN TRONG CHI TIẾT */}
                {isUnpaid && confirmPayment && (
                    <TouchableOpacity
                        style={styles.confirmPaymentButton}
                        // confirmPayment được truyền từ AdminCustomerInvoiceScreen và cần periodKey
                        onPress={() => confirmPayment(periodKey)}
                    >
                        <Ionicons name="checkmark-circle" size={20} color="white" />
                        <Text style={styles.confirmPaymentText}>
                            Xác nhận Đã Thanh Toán
                        </Text>
                    </TouchableOpacity>
                )}
            </View>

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
                            { flex: 6, textAlign: "right" },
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

export default AdminCustomerInvoiceDetailScreen;

// ======================================================================
// STYLE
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
        elevation: 5,
    },
    // 🚨 THÊM STYLES CHO TRẠNG THÁI
    infoBoxUnpaid: {
        borderLeftWidth: 6,
        borderLeftColor: "#f0ad4e", // Vàng/cam cho Chưa Thanh Toán
    },
    infoBoxPaid: {
        borderLeftWidth: 6,
        borderLeftColor: "#5cb85c", // Xanh lá cho Đã Thanh Toán
        backgroundColor: '#f9fff9',
    },
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    statusUnpaid: {
        color: "#d9534f", // Màu đỏ cho Chưa Thanh Toán
        fontWeight: 'bold',
    },
    statusPaid: {
        color: "#078d49", // Màu xanh cho Đã Thanh Toán
        fontWeight: 'bold',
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
    // 🚨 STYLES CHO NÚT XÁC NHẬN
    confirmPaymentButton: {
        backgroundColor: '#078d49', // Màu xanh đậm
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 10,
        marginTop: 15,
        borderRadius: 8,
    },
    confirmPaymentText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: 15,
        marginLeft: 8,
    },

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