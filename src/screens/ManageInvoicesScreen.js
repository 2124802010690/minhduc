import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    FlatList,
    ActivityIndicator,
    TouchableOpacity,
    StyleSheet,
    TextInput
} from "react-native";

// Import các component mới
import AdminCustomerInvoiceScreen from "./AdminCustomerInvoiceScreen"; 

// Firebase
import { ref, onValue } from "firebase/database";
import { db } from "../firebase/firebase"; 


// ==============================================================================
// HÀM TIỆN ÍCH
// ==============================================================================
const formatCurrency = (amount) => {
    return (amount || 0).toLocaleString() + " đ";
};


// ==============================================================================
// MÀN HÌNH CHÍNH CHO ADMIN (HIỂN THỊ DANH SÁCH KHÁCH HÀNG)
// ==============================================================================
export default function ManageInvoicesScreen({ navigation }) {
    const [customers, setCustomers] = useState([]);
    const [loading, setLoading] = useState(true);

    // Khi admin chọn 1 khách → chuyển sang xem hóa đơn theo kỳ
    const [selectedCustomerData, setSelectedCustomerData] = useState(null); 

    // 🔍 Tìm kiếm khách hàng
    const [searchText, setSearchText] = useState("");


    // Cập nhật tiêu đề khi vào màn hình
    useEffect(() => {
        const unsubscribeFocus = navigation.addListener('focus', () => {
            if (!selectedCustomerData) {
                navigation.setOptions({ title: 'Quản Lý Hóa Đơn', headerLeft: undefined });
            }
        });
        return unsubscribeFocus;
    }, [navigation, selectedCustomerData]);


    // 🔥 FETCH & GOM NHÓM ĐƠN HÀNG THEO KHÁCH
    useEffect(() => {
        const ordersRef = ref(db, "orders");

        const unsubscribe = onValue(ordersRef, (snapshot) => {
            if (snapshot.exists()) {
                const data = snapshot.val();

                const deliveredOrders = Object.entries(data)
                    .filter(([_, v]) => v.status === "delivered" && v.customerId)
                    .map(([id, v]) => ({ id, ...v }));

                // Gom nhóm theo customerId
                const groupedCustomers = deliveredOrders.reduce((acc, order) => {
                    const customerId = order.customerId;
                    const total = order.total || 0;

                    if (!acc[customerId]) {
                        acc[customerId] = {
                            customerId,
                            customerName: order.customerName || "Khách hàng ẩn danh",
                            totalAmount: 0,
                            orderCount: 0,
                            orders: [],
                        };
                    }

                    acc[customerId].totalAmount += total;
                    acc[customerId].orderCount += 1;
                    acc[customerId].orders.push(order);

                    return acc;
                }, {});

                const sortedCustomers = Object.values(groupedCustomers).sort((a, b) =>
                    a.customerName.localeCompare(b.customerName)
                );

                setCustomers(sortedCustomers);
            } else {
                setCustomers([]);
            }

            setLoading(false);
        });

        return () => unsubscribe();
    }, []);


    // Loading
    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#007aff" />
                <Text style={{ marginTop: 10 }}>Đang tải danh sách khách hàng...</Text>
            </View>
        );
    }


    // Hiển thị màn hình hóa đơn theo kỳ
    if (selectedCustomerData) {
        return (
            <AdminCustomerInvoiceScreen
                customerData={selectedCustomerData}
                setSelectedCustomerData={setSelectedCustomerData}
                navigation={navigation}
            />
        );
    }


    // 🔍 Lọc danh sách khách hàng theo nhập liệu
    const filteredCustomers = customers.filter((c) =>
        c.customerName.toLowerCase().includes(searchText.toLowerCase())
    );


    // Không có khách
    if (customers.length === 0) {
        return (
            <View style={styles.center}>
                <Text style={{ fontSize: 16, color: "#666" }}>
                    📭 Hiện chưa có khách hàng có hóa đơn đã giao.
                </Text>
            </View>
        );
    }


    // Render từng khách hàng
    const renderCustomerItem = ({ item }) => {
        return (
            <TouchableOpacity
                style={styles.customerButton}
                onPress={() => setSelectedCustomerData(item)}
            >
                <View style={styles.customerTextContainer}>
                    <Text style={styles.customerNameText}>👤 {item.customerName}</Text>
                    <Text style={styles.customerTotal}>{formatCurrency(item.totalAmount)}</Text>
                </View>
                <Text style={styles.arrowIcon}>›</Text>
            </TouchableOpacity>
        );
    };


    return (
        <View style={{ flex: 1, backgroundColor: "#f0f2f5" }}>

            {/* 🔍 THANH TÌM KIẾM */}
            <View style={styles.searchContainer}>
                <TextInput
                    style={styles.searchInput}
                    placeholder="🔍 Tìm khách hàng..."
                    value={searchText}
                    onChangeText={setSearchText}
                />
            </View>

            {/* DANH SÁCH KHÁCH HÀNG */}
            <FlatList
                data={filteredCustomers}
                keyExtractor={(item) => item.customerId}
                contentContainerStyle={styles.flatListContent}
                renderItem={renderCustomerItem}
            />
        </View>
    );
}


// ==============================================================================
// STYLES
// ==============================================================================
const styles = StyleSheet.create({

    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#f0f2f5",
    },

    flatListContent: {
        padding: 10,
    },

    // THANH TÌM KIẾM
    searchContainer: {
        paddingHorizontal: 10,
        paddingTop: 12,
        paddingBottom: 5,
    },
    searchInput: {
        backgroundColor: "white",
        borderRadius: 10,
        paddingVertical: 10,
        paddingHorizontal: 15,
        fontSize: 16,
        borderWidth: 1,
        borderColor: "#ddd",
    },

    // Nút khách hàng
    customerButton: {
        padding: 15,
        backgroundColor: "white",
        borderRadius: 10,
        marginBottom: 10,
        borderLeftWidth: 6,
        borderLeftColor: "#007aff",
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",

        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 3,
    },

    customerTextContainer: {
        flex: 1,
    },

    customerNameText: {
        fontSize: 16,
        fontWeight: "700",
        color: "#333",
        marginBottom: 3,
    },

    customerTotal: {
        fontSize: 16,
        fontWeight: "bold",
        color: "#078d49",
        marginTop: 4,
    },

    arrowIcon: {
        fontSize: 24,
        color: "#007aff",
        marginLeft: 10,
        fontWeight: "bold",
    },
});
