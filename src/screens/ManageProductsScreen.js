import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    TextInput,
    FlatList,
    TouchableOpacity,
    StyleSheet,
    Alert,
    Modal, // 🆕 Import Modal
    ScrollView, // 🆕 Import ScrollView
} from "react-native";
import { db } from "../firebase/firebase";
import { ref, onValue, push, set, update, remove } from "firebase/database";

export default function ManageProductsScreen() {
    const [products, setProducts] = useState([]);
    const [modalVisible, setModalVisible] = useState(false); // 🆕 State cho Modal
    
    // Trường nhập
    const [name, setName] = useState("");
    const [price, setPrice] = useState("");
    const [description, setDescription] = useState("");
    const [editingId, setEditingId] = useState(null); // ID sản phẩm đang sửa

    // 🔹 Lấy danh sách sản phẩm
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
        });

        return () => unsubscribe();
    }, []);

    // 🆕 Hàm reset form
    const resetForm = () => {
        setName("");
        setPrice("");
        setDescription("");
        setEditingId(null);
    };

    // ➕ Thêm hoặc cập nhật sản phẩm
    const handleSave = async () => {
        if (!name.trim() || !price.trim() || isNaN(parseFloat(price))) {
            Alert.alert("⚠️ Thiếu/Sai thông tin", "Vui lòng nhập Tên và Giá hợp lệ.");
            return;
        }

        try {
            if (editingId) {
                // Cập nhật
                await update(ref(db, `products/${editingId}`), {
                    name,
                    price: parseFloat(price),
                    description: description.trim(),
                });
                Alert.alert("✅ Thành công", "Đã cập nhật sản phẩm!");
            } else {
                // Thêm mới
                const newRef = push(ref(db, "products"));
                await set(newRef, {
                    name,
                    price: parseFloat(price),
                    description: description.trim(),
                    // Thêm trường 'timestamp' hoặc 'createdAt' nếu cần thiết
                });
                Alert.alert("✅ Thành công", "Đã thêm sản phẩm mới!");
            }

            // Đóng Modal và Reset form
            setModalVisible(false);
            resetForm();
        } catch (error) {
            console.error("❌ Lỗi khi lưu:", error);
            Alert.alert("❌ Lỗi", "Không thể lưu dữ liệu! Vui lòng kiểm tra kết nối mạng và Firebase.");
        }
    };

    // ✏️ Chọn để sửa (Mở Modal)
    const handleEdit = (item) => {
        setEditingId(item.id);
        setName(item.name || "");
        // Đảm bảo giá là string khi đưa vào TextInput
        setPrice((item.price || 0).toString()); 
        setDescription(item.description || "");
        setModalVisible(true);
    };

    // ❌ Xóa sản phẩm
    const handleDelete = (id) => {
        Alert.alert("🗑 Xóa sản phẩm", "Bạn có chắc muốn xóa sản phẩm này?", [
            { text: "Hủy" },
            {
                text: "Xóa",
                style: "destructive",
                onPress: async () => {
                    try {
                        await remove(ref(db, `products/${id}`));
                        Alert.alert("✅ Đã xóa", "Sản phẩm đã được xóa.");
                    } catch (error) {
                        console.error("❌ Lỗi khi xóa:", error);
                        Alert.alert("❌ Lỗi", "Không thể xóa sản phẩm!");
                    }
                },
            },
        ]);
    };

    // 💅 Item của FlatList
    const renderProductCard = ({ item }) => (
        <View style={styles_products.productCard}>
            <View style={styles_products.productInfo}>
                <Text style={styles_products.name_v2}>{item.name}</Text>
                <Text style={styles_products.detailText_v2}>
                    💰 Giá: {parseFloat(item.price).toLocaleString()} VNĐ
                </Text>
                {item.description ? (
                    <Text style={styles_products.detailText_v2}>📝 {item.description}</Text>
                ) : null}
            </View>

            <View style={styles_products.actionGroup}>
                <TouchableOpacity
                    style={[styles_products.actionButton, styles_products.editButton]}
                    onPress={() => handleEdit(item)}
                >
                    <Text style={styles_products.actionBtnText}>Sửa</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles_products.actionButton, styles_products.deleteButton]}
                    onPress={() => handleDelete(item.id)}
                >
                    <Text style={styles_products.actionBtnText}>Xóa</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    return (
        <View style={styles_products.container}>

            
            {/* Nút Thêm Mới */}
            <TouchableOpacity
                style={styles_products.addButton}
                onPress={() => {
                    resetForm();
                    setModalVisible(true);
                }}
            >
                <Text style={styles_products.addButtonText}>➕ Thêm Sản phẩm Mới</Text>
            </TouchableOpacity>

            {/* Danh sách sản phẩm */}
            {products.length === 0 ? (
                <Text style={styles_products.empty}>Chưa có sản phẩm nào.</Text>
            ) : (
                <FlatList
                    data={products}
                    keyExtractor={(item) => item.id}
                    renderItem={renderProductCard}
                    contentContainerStyle={{ paddingBottom: 15 }} // Để tránh item cuối bị cắt
                />
            )}

            {/* 🔹 Modal thêm/sửa sản phẩm */}
            <Modal
                visible={modalVisible}
                transparent
                animationType="slide"
                onRequestClose={() => {
                    resetForm();
                    setModalVisible(false);
                }}
            >
                <View style={styles_products.modalContainer}>
                    <View style={styles_products.modalBox_v2}>
                        <Text style={styles_products.modalTitle_v2}>
                            {editingId ? "✏️ Sửa Sản phẩm" : "➕ Thêm Sản phẩm Mới"}
                        </Text>
                        
                        <ScrollView 
                            style={styles_products.scrollArea}
                            contentContainerStyle={styles_products.scrollContent_v2}
                            keyboardShouldPersistTaps="handled"
                        >
                            <Text style={styles_products.sectionTitle}>Thông tin sản phẩm</Text>
                            <TextInput
                                style={styles_products.input_v2}
                                placeholder="Tên sản phẩm"
                                placeholderTextColor="#9a9a9a"
                                value={name}
                                onChangeText={setName}
                            />
                            <TextInput
                                style={styles_products.input_v2}
                                placeholder="Giá (VNĐ)"
                                placeholderTextColor="#9a9a9a"
                                value={price}
                                onChangeText={setPrice}
                                keyboardType="numeric"
                            />
                            <Text style={styles_products.sectionTitle}>Mô tả</Text>
                            <TextInput
                                style={styles_products.inputMultiLine_v2}
                                placeholder="Mô tả chi tiết về sản phẩm (Tùy chọn)"
                                placeholderTextColor="#9a9a9a"
                                value={description}
                                onChangeText={setDescription}
                                multiline
                                textAlignVertical="top"
                            />

                        </ScrollView>

                        {/* Nút hành động cố định dưới Modal */}
                        <View style={styles_products.bottomActions}>
                            <TouchableOpacity
                                style={[styles_products.modalBtn_v2, styles_products.saveBtn]}
                                onPress={handleSave}
                            >
                                <Text style={styles_products.modalBtnText_v2}>💾 Lưu</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles_products.modalBtn_v2, styles_products.cancelBtn]}
                                onPress={() => {
                                    resetForm();
                                    setModalVisible(false);
                                }}
                            >
                                <Text style={styles_products.modalBtnText_v2}>✖ Hủy</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
} 

// 💅 Styles Áp dụng từ Quản lý Khách hàng
const styles_products = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#f4f4f9", padding: 15 },
    


    // Nút Thêm Modern
    addButton: {
        backgroundColor: "#4a4e69", 
        padding: 16,
        borderRadius: 10,
        marginBottom: 15, 
        alignItems: "center",
        elevation: 4, 
    },
    addButtonText: { 
        color: "#f2e9e4", 
        fontSize: 18, 
        fontWeight: "700",
    },
    empty: { textAlign: "center", marginTop: 20, color: "#888" },

    // --- CARD SẢN PHẨM ---
    productCard: {
        backgroundColor: "#fff",
        borderRadius: 12,
        marginBottom: 10,
        padding: 15,
        borderLeftWidth: 5, 
        borderLeftColor: "#f0b429", // Màu khác biệt cho sản phẩm
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        elevation: 2,
    },
    productInfo: {
        flex: 1,
        paddingRight: 10,
    },
    name_v2: { 
        fontSize: 17, 
        fontWeight: "bold", 
        marginBottom: 5,
        color: "#22223b",
    },
    detailText_v2: {
        fontSize: 13,
        color: "#6c757d",
        lineHeight: 18,
    },
    actionGroup: {
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        width: 60, 
    },
    actionButton: {
        padding: 6,
        borderRadius: 8,
        width: '100%',
        alignItems: "center",
        marginBottom: 5,
    },
    editButton: {
        backgroundColor: "#4a4e69", // Đổi màu Sửa thành màu chính
    },
    deleteButton: {
        backgroundColor: "#d90429", 
    },
    actionBtnText: { color: "#fff", fontWeight: "600", fontSize: 12 },

    // --- MODAL ---
    modalContainer: {
        flex: 1,
        backgroundColor: "rgba(0,0,0,0.6)", 
        justifyContent: "center",
        alignItems: "center",
    },
    modalBox_v2: {
        width: "90%",
        height: "80%", 
        maxWidth: 450,
        backgroundColor: "#f4f4f9", 
        borderRadius: 16,
        paddingTop: 20,
        shadowColor: "#000",
        shadowOpacity: 0.25,
        shadowRadius: 15,
        elevation: 20,
    },
    modalTitle_v2: { 
        fontSize: 20, 
        fontWeight: "800", 
        color: "#22223b",
        textAlign: "center", 
        marginBottom: 15,
    },
    scrollArea: {
        flex: 1,
        paddingHorizontal: 25,
    },
    scrollContent_v2: {
        paddingBottom: 20, 
    },
    sectionTitle: {
        fontSize: 15,
        fontWeight: "bold",
        color: "#4a4e69",
        marginTop: 15,
        marginBottom: 5,
    },
    input_v2: {
        borderBottomWidth: 2, 
        borderBottomColor: "#c9c9c9",
        padding: 10,
        paddingHorizontal: 0,
        marginBottom: 15,
        height: 48,
        fontSize: 16,
        backgroundColor: "transparent", 
        color: "#22223b",
    },
    inputMultiLine_v2: {
        borderWidth: 2, 
        borderColor: "#c9c9c9",
        borderRadius: 8,
        padding: 10,
        marginBottom: 20,
        height: 120, 
        textAlignVertical: "top",
        fontSize: 15,
        backgroundColor: "#fff",
        color: "#22223b",
    },
    
    // Nút hành động cố định dưới Modal
    bottomActions: {
        flexDirection: 'row',
        padding: 15,
        borderTopWidth: 1,
        borderTopColor: '#e0e0e0',
        backgroundColor: '#fff',
        borderBottomLeftRadius: 16,
        borderBottomRightRadius: 16,
    },
    modalBtn_v2: { 
        flex: 1, 
        padding: 14, 
        marginHorizontal: 5, 
        borderRadius: 8, 
        alignItems: "center",
        elevation: 5,
    },
    saveBtn: {
        backgroundColor: "#4a4e69", 
    },
    cancelBtn: {
        backgroundColor: "#ff4d6d", 
    },
    modalBtnText_v2: { color: "#fff", fontWeight: "700" },
});