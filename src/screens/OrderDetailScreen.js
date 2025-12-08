import React from "react";
import { View, Text, FlatList, StyleSheet, ScrollView } from "react-native";

const PRIMARY = "#009688";
const SECONDARY = "#22223b"; // Màu chữ đậm hơn

// --- ÁNH XẠ DỮ LIỆU SANG TIẾNG VIỆT ---
const STATUS_MAP = {
    pending: "Chưa giao",
    delivered: "Đã giao",
    preparing: "Đang chuẩn bị",
    delivering: "Đang trên đường giao",
    cancelled: "Đã hủy",
};

const SESSION_MAP = {
    morning: "Sáng (8:00 - 12:00)",
    afternoon: "Chiều (14:00 - 17:00)",
    evening: "Tối (18:00 - 21:00)",
};

// Hàm định dạng ngày
const formatDate = (d) => new Date(d).toLocaleDateString("vi-VN");

export default function OrderDetailScreen({ route }) {
    const { order } = route.params;

    // Lấy trạng thái dịch và buổi dịch
    const statusText = STATUS_MAP[order.status] || order.status;
    const sessionText = SESSION_MAP[order.deliverySession] || order.deliverySession;

    // Hàm chọn màu cho trạng thái
    const getStatusColor = (status) => {
        switch (status) {
            case 'pending':
                return '#ffcc00'; // Vàng
            case 'delivered':
                return PRIMARY; // Xanh lá
            case 'delivering':
                return '#ff9900'; // Cam
            case 'cancelled':
                return '#ff4d4d'; // Đỏ
            default:
                return SECONDARY;
        }
    };

    return (
        <ScrollView style={styles.container}>
            
            {/* 🎯 HEADER VÀ TỔNG QUAN ĐƠN HÀNG */}
            <View style={styles.section}>
                <Text style={styles.header}>
                    🧊 Đơn hàng 
                </Text>
                
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(order.status) }]}>
                    <Text style={styles.statusText}>{statusText}</Text>
                </View>

                <View style={styles.row}>
                    <Text style={styles.label}>Ngày giao:</Text>
                    <Text style={styles.value}>{formatDate(order.deliveryDate)}</Text>
                </View>
                <View style={styles.row}>
                    <Text style={styles.label}>Buổi giao:</Text>
                    <Text style={styles.value}>{sessionText}</Text>
                </View>
                <View style={styles.row}>
                    <Text style={styles.label}>Địa chỉ:</Text>
                    <Text style={[styles.value, { flex: 1, textAlign: 'right' }]}>{order.address}</Text>
                </View>
            </View>

            {/* --- DANH SÁCH SẢN PHẨM --- */}
            <View style={styles.section}>
                <Text style={styles.subHeader}>📦 Chi tiết sản phẩm</Text>
                
                <View style={styles.itemHeader}>
                    <Text style={{ fontWeight: '700', flex: 2 }}>Tên sản phẩm</Text>
                    <Text style={{ fontWeight: '700', flex: 1, textAlign: 'center' }}>Số lượng</Text>
                    <Text style={{ fontWeight: '700', flex: 1.5, textAlign: 'right' }}>Thành tiền</Text>
                </View>

                <FlatList
                    data={order.items}
                    keyExtractor={(_, index) => index.toString()}
                    scrollEnabled={false} // Tắt cuộn bên trong ScrollView
                    renderItem={({ item }) => (
                        <View style={styles.itemRow}>
                            <Text style={{ flex: 2, color: SECONDARY }}>{item.name}</Text>
                            <Text style={{ flex: 1, textAlign: 'center' }}>{item.quantity}</Text>
                            <Text style={{ flex: 1.5, textAlign: 'right', fontWeight: '500' }}>
                                {(item.quantity * item.price).toLocaleString()} đ
                            </Text>
                        </View>
                    )}
                />

                {/* --- TỔNG CỘNG --- */}
                <View style={styles.totalRow}>
                    <Text style={styles.totalLabel}>💰 Tổng tiền:</Text>
                    <Text style={styles.totalValue}>
                        {order.total.toLocaleString()} đ
                    </Text>
                </View>
            </View>
            
            {/* Ghi chú nếu có */}
            {order.note && (
                <View style={styles.section}>
                    <Text style={styles.subHeader}>📝 Ghi chú</Text>
                    <Text style={styles.noteText}>{order.note}</Text>
                </View>
            )}

        </ScrollView>
    );
}

// --- STYLESHEET ---
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5', // Nền nhẹ
    },
    section: {
        backgroundColor: '#fff',
        padding: 15,
        marginBottom: 10,
        marginHorizontal: 10,
        borderRadius: 10,
        elevation: 1, // Đổ bóng nhẹ cho Android
        shadowColor: '#000', // Đổ bóng nhẹ cho iOS
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 1,
    },
    header: {
        fontSize: 20,
        fontWeight: "700",
        color: PRIMARY,
        marginBottom: 10,
    },
    subHeader: {
        fontSize: 16,
        fontWeight: "bold",
        color: SECONDARY,
        marginBottom: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        paddingBottom: 5,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 4,
    },
    label: {
        fontSize: 14,
        color: '#666',
    },
    value: {
        fontSize: 14,
        fontWeight: '500',
        color: SECONDARY,
    },
    statusBadge: {
        paddingVertical: 5,
        paddingHorizontal: 10,
        borderRadius: 5,
        alignSelf: 'flex-start',
        marginBottom: 10,
    },
    statusText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
    },
    itemHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: PRIMARY,
        marginBottom: 5,
    },
    itemRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        paddingVertical: 8,
        borderBottomWidth: 0.5,
        borderBottomColor: "#eee",
    },
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingTop: 10,
        marginTop: 10,
        borderTopWidth: 2,
        borderTopColor: '#f0f0f0',
    },
    totalLabel: {
        fontSize: 18,
        fontWeight: 'bold',
        color: SECONDARY,
    },
    totalValue: {
        fontSize: 18,
        fontWeight: 'bold',
        color: PRIMARY, // Nhấn mạnh tổng tiền bằng màu chính
    },
    noteText: {
        fontSize: 14,
        color: '#666',
        fontStyle: 'italic',
    }
});