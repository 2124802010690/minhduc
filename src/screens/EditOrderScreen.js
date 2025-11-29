import React, { useState, useEffect, useCallback } from "react";
import { 
    View, 
    Text, 
    FlatList, 
    TextInput, 
    TouchableOpacity, 
    StyleSheet,
    KeyboardAvoidingView, 
    Platform,
    Alert,
    Modal,
} from "react-native";
import { Ionicons } from '@expo/vector-icons'; 
import { ref, set } from "firebase/database"; 
import { db } from "../firebase/firebase"; 

const PRIMARY = "#009688";
const SECONDARY = "#f0f0f0";

// --- DANH SÁCH SẢN PHẨM CÓ SẴN (Đã chuẩn hóa, KHÔNG dùng description/kích thước) ---
const rawProducts = {
    "-Od3j4tWmDez31VbZTiS": { "description": "Kích thước: 50 x 100", "name": "Bao To", "price": 12000, "unit": "cái" },
    "-Od3jHHH07TFkur6ojdt": { "description": "Kích thước: 48 x 80", "name": "Bao Nhỡ", "price": 9000, "unit": "cái" },
    "-Od3jN36rjYnlCZs_-hy": { "description": "Kích thước: 45 x 77", "name": "Bao Nhỏ", "price": 8000, "unit": "cái" },
    "-Od9ZBnP87GHht79UwGJ": { "description": "Kích thước: 48 x 90", "name": "Túi Bóng", "price": 10000, "unit": "cái" },
    "-Od9ZKNv16mnnz19It0I": { "description": "Kích thước: 48 x 80", "name": "Đá Xay", "price": 11000, "unit": "bao" }
};

// Chuyển đối tượng thành mảng để dễ dùng trong FlatList
const availableProducts = Object.keys(rawProducts).map(key => ({
    id: key,
    ...rawProducts[key],
    unit: rawProducts[key].unit || 'sp' 
}));
// ----------------------------------------------------------------------------------

export default function EditOrderScreen({ route, navigation }) {
    // 💡 SỬA LỖI: Đảm bảo order có trường 'id' (key của node Firebase)
    const originalOrder = route.params.order;
    const orderId = originalOrder.id; // Lấy ID (key của node Firebase)

    // Kiểm tra và báo lỗi nếu không có ID
    if (!orderId) {
        Alert.alert("Lỗi Dữ liệu", "Không tìm thấy ID đơn hàng để chỉnh sửa. Vui lòng quay lại màn hình danh sách.");
        // Quay lại nếu không có ID, tránh lỗi khi lưu
        useEffect(() => { navigation.goBack(); }, [navigation]); 
        return <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}><Text>Đang tải...</Text></View>;
    }

    // 1. Khởi tạo trạng thái sản phẩm có thể chỉnh sửa
    const [editableItems, setEditableItems] = useState(() => 
        originalOrder.items.map(item => ({
            ...item,
            // 💡 CHÚ Ý: Đảm bảo trường 'id' trong items là product id (hoặc một ID duy nhất)
            // và không bị trùng lặp với product id của sản phẩm khác.
            id: item.id || item.productId || Math.random().toString(), 
            error: null,
            quantity: item.quantity || 0,
            total: (item.quantity || 0) * item.price,
            unit: item.unit || 'sp',
        }))
    );
    
    const [isSaving, setIsSaving] = useState(false);
    const [isProductModalVisible, setIsProductModalVisible] = useState(false); 
    const [selectedNewProduct, setSelectedNewProduct] = useState(null); 
    const [newQuantity, setNewQuantity] = useState('1'); 


    // Tính toán lại tổng tiền 
    const totalAmount = editableItems.reduce((sum, item) => sum + (item.quantity * item.price), 0);
    
    // ----------------------------------------------------
    // 2. Hàm xử lý thay đổi số lượng (Dùng ID thay cho index)
    // ----------------------------------------------------
    const handleQuantityChange = useCallback((text, itemId) => {
        const rawValue = text.replace(/[^0-9]/g, ''); 
        const newQuantity = parseInt(rawValue) || 0;
        
        setEditableItems(prevItems => prevItems.map(item => {
            if (item.id === itemId) { // So sánh bằng ID
                let error = null;
                if (newQuantity < 0) {
                    error = "Số lượng không hợp lệ";
                }
                
                return { 
                    ...item, 
                    quantity: newQuantity,
                    error: error,
                    total: newQuantity * item.price 
                };
            }
            return item;
        }));
    }, []);
    
    // ----------------------------------------------------
    // 3. Hàm xử lý xóa sản phẩm (Rất cần thiết)
    // ----------------------------------------------------
    const handleRemoveItem = useCallback((itemId) => {
        Alert.alert(
            "Xác nhận",
            "Bạn có chắc chắn muốn xóa sản phẩm này khỏi đơn hàng?",
            [
                { text: "Hủy", style: "cancel" },
                { 
                    text: "Xóa", 
                    style: "destructive", 
                    onPress: () => {
                        setEditableItems(prevItems => prevItems.filter(item => item.id !== itemId));
                    }
                },
            ]
        );
    }, []);

    
    // ----------------------------------------------------
    // 4. LOGIC THÊM SẢN PHẨM MỚI 
    // ----------------------------------------------------
    const handleAddProduct = () => {
        const quantityToAdd = parseInt(newQuantity);
        if (!selectedNewProduct || quantityToAdd <= 0 || isNaN(quantityToAdd)) {
            Alert.alert("Lỗi", "Vui lòng chọn sản phẩm và nhập số lượng lớn hơn 0.");
            return;
        }

        // 1. Kiểm tra xem sản phẩm đã có trong danh sách chỉnh sửa chưa (dùng id)
        const existingItem = editableItems.find(item => item.id === selectedNewProduct.id);
        
        if (existingItem) {
            // Nếu đã có, Cập nhật số lượng (cộng dồn)
            setEditableItems(prevItems => prevItems.map(item => {
                if (item.id === selectedNewProduct.id) {
                    const updatedQuantity = item.quantity + quantityToAdd;
                    return { 
                        ...item, 
                        quantity: updatedQuantity,
                        total: updatedQuantity * item.price,
                        error: null 
                    };
                }
                return item;
            }));
        } else {
            // Nếu chưa có, Thêm mới
            const newItem = {
                // 💡 Sử dụng ID thực tế của sản phẩm
                id: selectedNewProduct.id, 
                productId: selectedNewProduct.id, 
                name: selectedNewProduct.name,
                price: selectedNewProduct.price,
                unit: selectedNewProduct.unit,
                quantity: quantityToAdd,
                total: quantityToAdd * selectedNewProduct.price,
                error: null,
            };
            // Thêm sản phẩm mới vào đầu danh sách để người dùng dễ thấy
            setEditableItems(prevItems => [newItem, ...prevItems]);
        }

        // Đóng modal và reset trạng thái
        setIsProductModalVisible(false);
        setSelectedNewProduct(null);
        setNewQuantity('1'); 
    };
    
    // ----------------------------------------------------
    // 5. Hàm xử lý lưu đơn hàng ĐÃ CẬP NHẬT (Sử dụng Firebase)
    // ----------------------------------------------------
    const handleSaveOrder = async () => {
        const hasErrors = editableItems.some(item => item.error);
        if (hasErrors) {
            Alert.alert("Lỗi", "Vui lòng sửa các lỗi nhập liệu trước khi lưu.");
            return;
        }

        const updatedItems = editableItems.filter(item => item.quantity > 0);
        
        if (updatedItems.length === 0) {
            Alert.alert("Lỗi", "Đơn hàng phải có ít nhất một sản phẩm.");
            return;
        }

        // Tạo đối tượng đơn hàng đã cập nhật
        const updatedOrder = {
            ...originalOrder,
            // Loại bỏ các trường tạm thời (error, total) và chuẩn hóa items
            items: updatedItems.map(({ error, total, id, ...rest }) => ({ // Lấy product id
                id: id, // Giữ lại id/product id để tránh lỗi nếu database yêu cầu
                ...rest,
            })), 
            total: totalAmount,
            updatedAt: Date.now(), 
        };

        setIsSaving(true);

        try {
            // 🚀 THỰC HIỆN LƯU VÀO FIREBASE
            // 🌟 SỬ DỤNG ORDER ID ĐÃ TRUYỀN VÀO ĐỂ GHI ĐÈ ĐÚNG NODE
            const orderRef = ref(db, `orders/${orderId}`); 
            await set(orderRef, updatedOrder); // Ghi đè đơn hàng mới lên Firebase

            // Nếu set() thành công, OrdersListScreen sẽ tự động cập nhật
            
            Alert.alert(
                "Thành công", 
                `Đơn hàng ngày ${new Date(originalOrder.deliveryDate).toLocaleDateString("vi-VN")} đã được cập nhật!`,
                // Sau khi lưu thành công, quay lại màn hình danh sách
                [{ text: "OK", onPress: () => navigation.goBack() }] 
            );
        } catch (error) {
            console.error("Lỗi khi lưu Firebase:", error);
            Alert.alert("Lỗi Kết Nối", "Không thể kết nối hoặc lưu dữ liệu lên máy chủ.");
        } finally {
            setIsSaving(false);
        }
    };
    
    // 6. GỠ BỎ LOGIC Thiết lập nút Lưu vào Header
    // (Bỏ qua đoạn code navigation.setOptions cũ)
    
    // 7. Render mỗi mục sản phẩm hiện có
    const renderItem = ({ item }) => (
        <View style={styles.itemWrapper}>
            <View style={styles.itemRow}>
                <Text style={styles.itemName}>{item.name}</Text>
                
                <View style={styles.quantityContainer}>
                    <TextInput
                        style={[styles.input, item.error && styles.inputError]}
                        onChangeText={(text) => handleQuantityChange(text, item.id)} // Truyền ID
                        value={item.quantity.toString()}
                        keyboardType="numeric"
                        placeholder="SL"
                        editable={!isSaving}
                    />
                    <Text style={styles.unitText}>/ {item.unit || 'sp'}</Text>
                </View>
                
                <View style={styles.itemPriceContainer}>
                    <Text style={styles.itemPrice}>
                        Đơn giá: {item.price.toLocaleString()} đ
                    </Text>
                    <Text style={styles.itemTotal}>
                         {item.total ? item.total.toLocaleString() : '0'} đ
                    </Text>
                </View>
                
                {/* Nút Xóa/Bỏ sản phẩm */}
                <TouchableOpacity 
                    style={styles.removeButton}
                    onPress={() => handleRemoveItem(item.id)}
                    disabled={isSaving}
                >
                    <Ionicons name="trash-outline" size={24} color="red" />
                </TouchableOpacity>

            </View>
            {item.error && (
                <Text style={styles.errorText}>⚠️ {item.error}</Text>
            )}
        </View>
    );
    
    // ----------------------------------------------------
    // COMPONENT MODAL CHỌN SẢN PHẨM MỚI 
    // ----------------------------------------------------
    const ProductModal = () => {
        // Lọc ra các sản phẩm đã có trong editableItems để tránh trùng lặp hiển thị
        const productsNotInOrder = availableProducts.filter(
            p => !editableItems.some(item => item.id === p.id)
        );

        return (
            <Modal
                animationType="slide"
                transparent={true}
                visible={isProductModalVisible}
                onRequestClose={() => setIsProductModalVisible(false)}
            >
                <View style={modalStyles.centeredView}>
                    <View style={modalStyles.modalView}>
                        <Text style={modalStyles.modalTitle}>➕ Chọn Sản Phẩm Thêm</Text>
                        
                        <FlatList
                            data={productsNotInOrder} 
                            keyExtractor={(item) => item.id}
                            style={{ maxHeight: 200, width: '100%', marginBottom: 15 }}
                            ListEmptyComponent={() => (
                                <Text style={{ textAlign: 'center', color: '#888' }}>
                                    Tất cả sản phẩm đã có trong đơn hàng.
                                </Text>
                            )}
                            renderItem={({ item }) => (
                                <TouchableOpacity
                                    style={[
                                        modalStyles.productItem, 
                                        selectedNewProduct?.id === item.id && modalStyles.selectedProduct
                                    ]}
                                    onPress={() => {
                                        setSelectedNewProduct(item);
                                        setNewQuantity('1'); 
                                    }}
                                >
                                    <Text style={modalStyles.productName}>
                                        {item.name} 
                                    </Text>
                                    <Text style={modalStyles.productPrice}>
                                        {item.price.toLocaleString()} đ/{item.unit}
                                    </Text>
                                </TouchableOpacity>
                            )}
                        />

                        {selectedNewProduct && (
                            <View style={modalStyles.quantityControl}>
                                <Text style={{ fontWeight: 'bold', marginBottom: 5, color: '#555' }}>
                                    Số lượng ({selectedNewProduct.unit}):
                                </Text>
                                <TextInput
                                    style={[styles.input, { width: 100 }]}
                                    onChangeText={text => setNewQuantity(text.replace(/[^0-9]/g, ''))}
                                    value={newQuantity}
                                    keyboardType="numeric"
                                    placeholder="Số lượng"
                                    autoFocus={true}
                                />
                                {editableItems.some(item => item.id === selectedNewProduct.id) && (
                                    <Text style={{ fontSize: 12, color: PRIMARY, marginTop: 5, textAlign: 'center' }}>
                                         (Đã có trong đơn, số lượng **sẽ cộng dồn**!)
                                    </Text>
                                )}
                            </View>
                        )}

                        <View style={modalStyles.buttonContainer}>
                            <TouchableOpacity
                                style={[modalStyles.button, modalStyles.buttonCancel]}
                                onPress={() => {
                                    setIsProductModalVisible(false);
                                    setSelectedNewProduct(null);
                                    setNewQuantity('1');
                                }}
                            >
                                <Text style={modalStyles.textStyle}>Hủy</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[modalStyles.button, modalStyles.buttonAdd, (!selectedNewProduct || parseInt(newQuantity) <= 0) && { opacity: 0.5 }]}
                                onPress={handleAddProduct}
                                disabled={!selectedNewProduct || parseInt(newQuantity) <= 0 || isNaN(parseInt(newQuantity))} 
                            >
                                <Text style={modalStyles.textStyle}>Thêm vào Đơn</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        );
    };

    return (
        <KeyboardAvoidingView 
            style={{ flex: 1, backgroundColor: 'white' }} 
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0} 
        >
            <ProductModal /> 
            
            <FlatList
                data={editableItems}
                keyExtractor={(item) => item.id.toString()} // Đảm bảo key là string từ ID
                ListHeaderComponent={() => (
                    <View style={styles.headerContainer}>
                        <Text style={styles.dateText}>
                            📅 Đơn hàng ngày: **{new Date(originalOrder.deliveryDate).toLocaleDateString("vi-VN")}**
                        </Text>
                        <Text style={styles.addressText}>
                            📍 Địa chỉ: {originalOrder.address}
                        </Text>
                        <View style={styles.separator} />
                        <View style={styles.totalDisplay}>
                            <Text style={styles.totalLabel}>Tổng tiền tạm tính:</Text>
                            <Text style={styles.totalValue}>{totalAmount.toLocaleString()} đ</Text>
                        </View>
                        <View style={[styles.itemRow, styles.tableHeader]}>
                            <Text style={styles.itemNameHeader}>Sản phẩm</Text>
                            <Text style={styles.quantityHeader}>SL</Text>
                            <Text style={styles.priceHeader}>Thành tiền</Text>
                            <View style={styles.removeHeader} />
                        </View>
                    </View>
                )}
                renderItem={renderItem}
                contentContainerStyle={{ paddingHorizontal: 15, paddingBottom: 20 }}
                // THÊM NÚT CỘNG VÀ NÚT LƯU TẠI FOOTER
                ListFooterComponent={() => (
                    <View>
                        {/* 1. Nút Thêm Sản Phẩm Khác */}
                        <TouchableOpacity 
                            style={styles.addProductButton}
                            onPress={() => setIsProductModalVisible(true)}
                            disabled={isSaving}
                        >
                            <Ionicons name="add-circle" size={24} color={PRIMARY} />
                            <Text style={styles.addProductText}>Thêm Sản Phẩm Khác</Text>
                        </TouchableOpacity>

                        {/* 2. NÚT LƯU ĐƠN HÀNG (Mới) */}
                        <TouchableOpacity
                            style={[
                                styles.saveButton,
                                (isSaving || totalAmount === 0) && styles.saveButtonDisabled
                            ]}
                            onPress={handleSaveOrder}
                            disabled={isSaving || totalAmount === 0}
                        >
                            {isSaving ? (
                                <Text style={styles.saveButtonText}>Đang lưu...</Text>
                            ) : (
                                <Text style={styles.saveButtonText}>LƯU ĐƠN HÀNG</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                )}
            />
        </KeyboardAvoidingView>
    );
}

// =================================================================
// STYLES (Cập nhật thêm styles cho nút Lưu)
// =================================================================

const styles = StyleSheet.create({
    headerContainer: { paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: SECONDARY, marginBottom: 10 },
    dateText: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 5 },
    addressText: { fontSize: 14, color: '#555', marginBottom: 10 },
    separator: { height: 1, backgroundColor: SECONDARY, marginVertical: 10 },
    totalDisplay: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, backgroundColor: '#e0f2f1', borderRadius: 5, paddingHorizontal: 10, marginBottom: 10 },
    totalLabel: { fontSize: 16, fontWeight: '600', color: PRIMARY },
    totalValue: { fontSize: 20, fontWeight: 'bold', color: '#d9534f' },
    
    itemWrapper: { borderBottomWidth: 0.5, borderBottomColor: '#eee', paddingBottom: 5, marginBottom: 5 },
    itemRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 5, flexWrap: 'nowrap' }, 
    tableHeader: { backgroundColor: SECONDARY, borderTopWidth: 1, borderTopColor: SECONDARY, fontWeight: 'bold', paddingVertical: 10 },
    
    itemName: { flex: 2, fontSize: 14, fontWeight: '500', color: '#333' },
    itemNameHeader: { flex: 2, fontSize: 14, fontWeight: 'bold', color: '#555' },
    
    quantityContainer: { flex: 1.5, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', marginLeft: 5 },
    quantityHeader: { flex: 1.5, fontSize: 14, fontWeight: 'bold', color: '#555', textAlign: 'left' },
    
    input: { width: 45, height: 35, textAlign: 'center', borderWidth: 1, borderColor: '#ccc', borderRadius: 5, padding: 5, backgroundColor: 'white', fontSize: 14 },
    unitText: { fontSize: 12, color: '#888', marginLeft: 5, flexShrink: 1 },

    inputError: { borderColor: 'red', borderWidth: 2 },
    
    itemPriceContainer: { flex: 2, alignItems: 'flex-end', paddingRight: 5 },
    priceHeader: { flex: 2, fontSize: 14, fontWeight: 'bold', color: '#555', textAlign: 'right', paddingRight: 5 },
    
    itemPrice: { fontSize: 12, color: '#888' }, 
    itemTotal: { fontSize: 14, fontWeight: 'bold', color: '#007aff' }, 
    
    removeButton: { flex: 0.5, alignItems: 'center', justifyContent: 'center', paddingLeft: 5, height: 35 },
    removeHeader: { flex: 0.5 }, 
    
    errorText: { width: '100%', color: 'red', fontSize: 12, marginTop: 5, paddingLeft: 5, marginBottom: 5 },
    
    addProductButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 10,
        marginVertical: 15,
        borderRadius: 5,
        borderWidth: 1,
        borderColor: PRIMARY,
        backgroundColor: '#e0f2f1',
    },
    addProductText: {
        marginLeft: 10,
        fontSize: 16,
        fontWeight: 'bold',
        color: PRIMARY,
    },
    // --- STYLES MỚI CHO NÚT LƯU ---
    saveButton: {
        backgroundColor: PRIMARY,
        padding: 15,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 15, 
        marginBottom: 20, // Đảm bảo có khoảng cách với mép dưới màn hình
        elevation: 3, 
        shadowColor: '#000', 
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
    },
    saveButtonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    },
    saveButtonDisabled: {
        backgroundColor: '#ccc',
    }
});

const modalStyles = StyleSheet.create({
    centeredView: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    modalView: {
        margin: 20,
        backgroundColor: "white",
        borderRadius: 10,
        padding: 25,
        alignItems: "center",
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 4,
        elevation: 5,
        width: '90%',
        maxHeight: '80%',
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 20,
        color: PRIMARY,
    },
    productItem: {
        padding: 10,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        width: '100%',
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#fff',
    },
    selectedProduct: {
        backgroundColor: '#f0fff0',
        borderColor: PRIMARY,
        borderWidth: 1,
        borderRadius: 5,
    },
    productName: {
        fontSize: 15,
        fontWeight: '500',
        flexShrink: 1,
        marginRight: 10,
    },
    productPrice: {
        fontSize: 14,
        color: '#555',
    },
    quantityControl: {
        width: '100%',
        alignItems: 'center',
        marginBottom: 20,
        marginTop: 10,
        paddingHorizontal: 20,
    },
    buttonContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
    },
    button: {
        borderRadius: 8,
        padding: 10,
        elevation: 2,
        flex: 1,
        marginHorizontal: 5,
    },
    buttonCancel: {
        backgroundColor: '#ddd',
    },
    buttonAdd: {
        backgroundColor: PRIMARY,
    },
    textStyle: {
        color: "white",
        fontWeight: "bold",
        textAlign: "center"
    }
});