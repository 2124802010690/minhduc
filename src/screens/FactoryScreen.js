import React, { useContext } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Image, Alert, ScrollView } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { AuthContext } from "../contexts/AuthContext";

const PRIMARY = "#009688";

export default function FactoryScreen() {
    const navigation = useNavigation();
    const { signOut } = useContext(AuthContext);

    const handleLogout = async () => {
        try {
            await signOut();
            Alert.alert("✅ Đăng xuất", "Bạn đã đăng xuất thành công!");
        } catch (error) {
            console.error("❌ Lỗi đăng xuất:", error);
            Alert.alert("Lỗi", "Không thể đăng xuất. Vui lòng thử lại.");
        }
    };

    return (
        <View style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
                {/* 🔹 Header có logo và tên công ty */}
                <View style={styles.header}>
                    <Image
                        source={require("../../assets/image/logo.png")} // 🧊 Logo công ty bạn
                        style={styles.logo}
                    />
                    <View>
                        <Text style={styles.companyName}>CÔNG TY TNHH NƯỚC ĐÁ MINH ĐỨC</Text>
                        <Text style={styles.slogan}>Uy tín - Chất lượng - Nhanh chóng</Text>
                    </View>
                </View>

                {/* 🔹 Tiêu đề trang */}
                <Text style={styles.title}>🏭 TRANG QUẢN LÝ NHÀ MÁY</Text>
                <Text style={styles.subtitle}>Chọn chức năng bạn muốn thực hiện:</Text>

                {/* 🔹 Danh sách chức năng */}
                <View style={styles.menuContainer}>
                    <TouchableOpacity
                        style={styles.card}
                        onPress={() => navigation.navigate("ManageCustomers")}
                    >
                        <Text style={styles.emoji}>👥</Text>
                        <Text style={styles.cardText}>Quản lý khách hàng</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.card}
                        onPress={() => navigation.navigate("ManageProducts")}
                    >
                        <Text style={styles.emoji}>📦</Text>
                        <Text style={styles.cardText}>Quản lý sản phẩm</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.card}
                        onPress={() => navigation.navigate("ManageEmployees")}
                    >
                        <Text style={styles.emoji}>👨‍💼</Text>
                        <Text style={styles.cardText}>Quản lý nhân viên</Text>
                    </TouchableOpacity>

                    {/* Đã xóa chức năng Quản lý đơn hàng */}
                    {/* <TouchableOpacity
                        style={styles.card}
                        onPress={() => navigation.navigate("ManageOrders")}
                    >
                        <Text style={styles.emoji}>🧾</Text>
                        <Text style={styles.cardText}>Quản lý đơn hàng</Text>
                    </TouchableOpacity> */}

                    <TouchableOpacity
                        style={styles.card}
                        onPress={() => navigation.navigate("ManageInvoices")}
                    >
                        <Text style={styles.emoji}>💰</Text>
                        <Text style={styles.cardText}>Quản lý hóa đơn</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.card}
                        onPress={() => navigation.navigate("ManageDeliveries")}
                    >
                        <Text style={styles.emoji}>🚚</Text>
                        <Text style={styles.cardText}>Quản lý giao hàng</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={styles.card}
                        onPress={() => navigation.navigate("RevenueStatistics")}
                    >
                        <Text style={styles.emoji}>📊</Text>
                        <Text style={styles.cardText}>Thống kê doanh thu</Text>
                    </TouchableOpacity>
                </View>

                {/* 🔹 Đăng xuất */}
                <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
                    <Text style={styles.logoutText}>🚪 Đăng xuất</Text>
                </TouchableOpacity>
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#E6FFFA",
        paddingTop: 40,
    },
    scrollContainer: {
        paddingHorizontal: 20,
        alignItems: "center",
        paddingBottom: 40,
    },
    header: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 25,
    },
    logo: {
        width: 70,
        height: 70,
        borderRadius: 14,
        marginRight: 12,
    },
    companyName: {
        fontSize: 16,
        fontWeight: "700",
        color: "#00695c",
        textTransform: "uppercase",
    },
    slogan: {
        fontSize: 13,
        color: "#555",
        fontStyle: "italic",
    },
    title: {
        fontSize: 20,
        fontWeight: "700",
        color: "#004d40",
        textAlign: "center",
        marginBottom: 6,
    },
    subtitle: {
        fontSize: 15,
        color: "#555",
        textAlign: "center",
        marginBottom: 25,
    },
    menuContainer: {
        width: "100%",
        alignItems: "center",
    },
    card: {
        width: "90%",
        backgroundColor: "#fff",
        borderRadius: 14,
        flexDirection: "row",
        alignItems: "center",
        paddingVertical: 16,
        marginBottom: 12,
        paddingHorizontal: 14,
        shadowColor: "#000",
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 4,
        borderLeftWidth: 6,
        borderLeftColor: PRIMARY,
    },
    emoji: {
        fontSize: 24,
        marginRight: 12,
    },
    cardText: {
        fontSize: 17,
        color: "#004d40",
        fontWeight: "600",
    },
    logoutButton: {
        width: "90%",
        backgroundColor: "#ff5252",
        paddingVertical: 15,
        borderRadius: 16,
        alignSelf: "center",
        marginTop: 30,
        elevation: 3,
    },
    logoutText: {
        color: "#fff",
        fontSize: 17,
        textAlign: "center",
        fontWeight: "700",
    },
});