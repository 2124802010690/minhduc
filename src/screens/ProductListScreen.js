import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    StyleSheet,
    Image,
    FlatList,
    TouchableOpacity,
    ActivityIndicator,
    Dimensions,
    // Bỏ Alert và Modal vì không còn chức năng thêm vào giỏ hàng từ đây
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { db } from "../firebase/firebase";
import { ref, onValue } from "firebase/database";
// Bỏ getAuth vì không cần theo dõi giỏ hàng
// import { getAuth } from "firebase/auth"; 

const { width } = Dimensions.get("window");
const CARD_WIDTH = (width - 48) / 2;

export default function ProductListScreen({ navigation }) {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    
    // 🗑️ Đã xóa: [cartCount, setCartCount]
    // 🗑️ Đã xóa: [selectedProduct, setSelectedProduct]
    // 🗑️ Đã xóa: [quantity, setQuantity]
    // 🗑️ Đã xóa: [modalVisible, setModalVisible]

    // 🔹 Load danh sách sản phẩm (GIỮ NGUYÊN)
    useEffect(() => {
        const productsRef = ref(db, "products");
        const unsubscribe = onValue(productsRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                const list = Object.keys(data).map((key) => ({
                    id: key,
                    ...data[key],
                }));
                setProducts(list);
            } else {
                setProducts([]);
            }
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    // 🗑️ Đã xóa: Toàn bộ useEffect để Load số lượng sản phẩm trong giỏ hàng

    // 🔹 Hàm lấy ảnh (GIỮ NGUYÊN)
    const getImage = (name) => {
        switch (name.trim()) {
            case "Bao To":
                return require("../../assets/image/baoto.png");
            case "Bao Nhỡ":
                return require("../../assets/image/baonhoo.png");
            case "Bao Nhỏ":
                return require("../../assets/image/baonho.png");
            case "Đá Xay":
                return require("../../assets/image/daxay.png");
            case "Túi Bóng":
                return require("../../assets/image/tuibong.png");
            default:
                return require("../../assets/image/baoto.png");
        }
    };

    // 🗑️ Đã xóa: openQuantityModal
    // 🗑️ Đã xóa: handleAddToCart

    if (loading) {
        return (
            <View style={styles.loaderContainer}>
                <ActivityIndicator size="large" color="#009688" />
                <Text>Đang tải sản phẩm...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            {/* 🛒 Giỏ hàng ở đầu trang (CHỈ GIỮ NÚT ĐIỀU HƯỚNG) */}
            <View style={styles.header}>
                <Text style={styles.title}>Danh sách sản phẩm</Text>
                <TouchableOpacity
                    style={styles.cartButton}
                    // ✅ Giữ lại điều hướng đến màn hình Order
                    onPress={() => navigation.navigate("Order")} 
                >
                    <Ionicons name="cart-outline" size={28} color="#fff" />
                    {/* 🗑️ Đã xóa: logic hiển thị badge cartCount */}
                </TouchableOpacity>
            </View>

            <FlatList
                data={products}
                keyExtractor={(item) => item.id}
                numColumns={2}
                columnWrapperStyle={{ justifyContent: "space-between" }}
                renderItem={({ item }) => (
                    <View style={styles.card}>
                        {/* 🗑️ Đã xóa: TouchableOpacity có cartIcon */}
                        
                        <Image source={getImage(item.name)} style={styles.image} />
                        <Text style={styles.name}>{item.name}</Text>
                        {item.price && (
                            <Text style={styles.price}>
                                {item.price.toLocaleString("vi-VN")}đ
                            </Text>
                        )}
                        {item.description && (
                            <Text style={styles.desc}>{item.description}</Text>
                        )}
                    </View>
                )}
            />

            {/* 🗑️ Đã xóa: Modal chọn số lượng */}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#F8FAFC", padding: 16 },
    header: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 12,
    },
    title: { fontSize: 20, fontWeight: "bold", color: "#333" },
    cartButton: {
        backgroundColor: "#009688",
        padding: 10,
        borderRadius: 30,
        position: "relative",
    },
    // 🗑️ Đã xóa: badge styles
    // 🗑️ Đã xóa: badgeText styles
    
    card: {
        backgroundColor: "#fff",
        borderRadius: 16,
        width: CARD_WIDTH,
        marginBottom: 16,
        alignItems: "center",
        paddingVertical: 12,
        elevation: 3,
        position: "relative",
    },
    // 🗑️ Đã xóa: cartIcon styles
    
    image: {
        width: "80%",
        height: 120,
        resizeMode: "contain",
        marginBottom: 8,
        marginTop: 10,
    },
    name: {
        fontSize: 15,
        fontWeight: "600",
        color: "#333",
        textAlign: "center",
    },
    price: {
        fontSize: 14,
        color: "#E67E22",
        marginTop: 4,
    },
    desc: {
        fontSize: 13,
        color: "#555",
        marginTop: 2,
    },
    loaderContainer: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
    },
    // 🗑️ Đã xóa: Modal styles
});