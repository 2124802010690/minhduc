import React, { useEffect, useState } from "react";
import {
    View,
    Text,
    StyleSheet,
    FlatList,
    ActivityIndicator,
    TouchableOpacity,
    Modal,
    TextInput,
    Alert,
    ScrollView,
    LogBox,
    Platform,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
// 💡 THÊM DÒNG NÀY ĐỂ SỬ DỤNG NAVIGATION HOOK
import { useNavigation } from "@react-navigation/native"; 
// ⚠️ Đảm bảo bạn đã khai báo và export 'db' từ file firebase/firebase.js
import { db } from "../firebase/firebase"; 
import { ref, onValue, off, push, set, update, remove } from "firebase/database";

// Tắt cảnh báo LogBox để giao diện sạch sẽ hơn khi phát triển
LogBox.ignoreAllLogs(true);

// --- Cấu hình Khu vực Giao hàng ---
const ZONE_OPTIONS = [
    { label: "Chọn Khu vực (Bắt buộc)", value: "" },
    { label: "Dĩ An", value: "Dĩ An" },
    { label: "Thuận An", value: "Thuận An" },
    { label: "Thủ Dầu Một", value: "Thủ Dầu Một" },
    { label: "Thủ Đức", value: "Thủ Đức" },
    { label: "Khu vực khác", value: "Khu vực khác" },
];

// --- Cấu hình Kỳ Thanh toán (ĐÃ BAO GỒM 10 NGÀY) ---
const PAYMENT_TERM_OPTIONS = [
    { label: "Chọn Kỳ Thanh Toán (Bắt buộc)", value: "" },
    { label: "Mỗi tuần (7 ngày)", value: "Weekly" },
    { label: "10 ngày", value: "TenDays" }, 
    { label: "Nửa tháng (15 ngày)", value: "BiWeekly" },
    { label: "Mỗi tháng (30 ngày)", value: "Monthly" },
    { label: "Thỏa thuận khác", value: "Negotiated" },
];

// Hàm định dạng số tiền
const formatCurrency = (amount) => {
    // Định dạng số tiền Việt Nam Đồng
    if (typeof amount !== 'number') return "0 VND";
    return amount.toLocaleString('vi-VN', { style: 'currency', currency: 'VND' });
};

// --- Hàm tìm nhãn từ giá trị Kỳ thanh toán ---
const getPaymentTermLabel = (value) => {
    const safeValue = value || ""; 
    return PAYMENT_TERM_OPTIONS.find(o => o.value === safeValue)?.label || "Chưa xác định";
};


export default function ManageCustomersScreen() { 
    // 💡 KHAI BÁO NAVIGATION HOOK Ở ĐÂY
    const navigation = useNavigation();

    const [customers, setCustomers] = useState([]);
    const [payments, setPayments] = useState({});
    const [loading, setLoading] = useState(true);
    const [modalVisible, setModalVisible] = useState(false);
    const [editingCustomer, setEditingCustomer] = useState(null);

    // Trường nhập cho Modal (Thêm/Sửa)
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [zone, setZone] = useState("");
    const [detailAddress, setDetailAddress] = useState("");
    const [paymentTerm, setPaymentTerm] = useState(""); 

    // State cho tính năng LỌC
    const [filterZone, setFilterZone] = useState("");

    const [debugMessage, setDebugMessage] = useState("Đang khởi tạo...");

    // 🔹 Lấy danh sách khách hàng & Công nợ từ Firebase
    useEffect(() => {
        setDebugMessage("Bắt đầu lắng nghe Firebase...");
        const usersRef = ref(db, "users"); 
        const paymentsRef = ref(db, "payments");
        let usersUnsubscribe, paymentsUnsubscribe;
        
        // 1. Lắng nghe Khách hàng
        usersUnsubscribe = onValue(
            usersRef,
            (snapshot) => {
                try {
                    const data = snapshot.val();
                    if (data) {
                        const list = Object.keys(data)
                            .filter((key) => data[key].role === "customer") 
                            .map((key) => ({
                                id: key,
                                ...data[key],
                                paymentTerm: data[key].paymentTerm || "", 
                                address: data[key].address || "",
                            }));
                        setCustomers(list);
                        setDebugMessage(`Tải thành công ${list.length} khách hàng.`);
                    } else {
                        setCustomers([]);
                        setDebugMessage("Không có dữ liệu khách hàng.");
                    }
                    setLoading(false);
                } catch (e) {
                    console.error("❌ Lỗi xử lý snapshot khách hàng:", e);
                    setDebugMessage(`Lỗi xử lý dữ liệu khách hàng: ${e.message}`);
                    setLoading(false);
                }
            },
            (error) => {
                console.error("❌ Lỗi khi tải dữ liệu khách hàng từ Firebase:", error);
                setDebugMessage(`LỖI KẾT NỐI KHÁCH HÀNG: ${error.message}`);
                setLoading(false);
            }
        );

        // 2. Lắng nghe Công nợ
        paymentsUnsubscribe = onValue(
            paymentsRef,
            (snapshot) => {
                try {
                    const data = snapshot.val() || {};
                    setPayments(data);
                    setDebugMessage(`Đã tải dữ liệu công nợ.`);
                } catch (e) {
                    console.error("❌ Lỗi xử lý snapshot công nợ:", e);
                    setDebugMessage(`Lỗi xử lý dữ liệu công nợ: ${e.message}`);
                }
            },
            (error) => {
                console.error("❌ Lỗi khi tải dữ liệu công nợ từ Firebase:", error);
                setDebugMessage(`LỖI KẾT NỐI CÔNG NỢ: ${error.message}`);
            }
        );

        return () => {
            if (usersUnsubscribe) off(usersRef, "value", usersUnsubscribe);
            if (paymentsUnsubscribe) off(paymentsRef, "value", paymentsUnsubscribe);
            setDebugMessage("Dừng lắng nghe Firebase.");
        };
    }, []);

    // 🔹 Tính tổng công nợ chưa thanh toán cho khách hàng (Giữ nguyên)
    const getUnpaidTotal = (customerId) => {
        const customerPayments = payments[customerId];
        if (!customerPayments) return 0;

        let total = 0;
        Object.values(customerPayments).forEach(period => {
            if (!period.paid) {
                total += period.total || 0;
            }
        });
        return total;
    };

    const resetForm = () => {
        setName("");
        setEmail("");
        setPhone("");
        setZone("");
        setDetailAddress("");
        setPaymentTerm(""); 
        setEditingCustomer(null);
    };

    // 🔹 Thêm hoặc cập nhật khách hàng (Giữ nguyên)
    const handleSave = async () => {
        if (!name.trim() || !email.trim() || !zone.trim() || !paymentTerm.trim()) {
            Alert.alert("⚠️ Lỗi", "Vui lòng nhập đủ Tên, Email, Khu vực giao hàng và Kỳ Thanh Toán.");
            return;
        }

        const detail = detailAddress.trim();
        const fullAddress = detail 
            ? `${zone}: ${detail}` 
            : zone; 

        setDebugMessage(editingCustomer ? "Đang cập nhật..." : "Đang thêm mới...");

        try {
            if (editingCustomer) {
                const userRef = ref(db, `users/${editingCustomer.id}`);
                await update(userRef, { 
                    name, 
                    email, 
                    phone, 
                    address: fullAddress,
                    paymentTerm, 
                });
                Alert.alert("✅ Thành công", "Cập nhật khách hàng thành công!");
                setDebugMessage("Cập nhật thành công.");
            } else {
                const newRef = push(ref(db, "users"));
                await set(newRef, {
                    name,
                    email,
                    phone,
                    address: fullAddress,
                    role: "customer",
                    paymentTerm, 
                });
                Alert.alert("✅ Thành công", "Đã thêm khách hàng mới!");
                setDebugMessage("Thêm mới thành công.");
            }
            resetForm();
            setModalVisible(false);
        } catch (err) {
            console.error(err);
            setDebugMessage(`LỖI LƯU DỮ LIỆU: ${err.message}`);
            Alert.alert("❌ Lỗi", "Không thể lưu dữ liệu! Vui lòng kiểm tra kết nối mạng và Firebase.");
        }
    };

    // 🔹 Xóa khách hàng (Giữ nguyên)
    const handleDelete = (id) => {
        Alert.alert("Xóa khách hàng", "Bạn có chắc muốn xóa khách hàng này? (Hành động này không thể hoàn tác)", [
            { text: "Hủy" },
            {
                text: "Xóa",
                style: "destructive",
                onPress: async () => {
                    setDebugMessage(`Đang xóa khách hàng ID: ${id}...`);
                    try {
                        await remove(ref(db, `users/${id}`));
                        await remove(ref(db, `payments/${id}`)); 

                        Alert.alert("🗑️ Đã xóa", "Khách hàng và dữ liệu công nợ liên quan đã bị xóa!");
                        setDebugMessage("Xóa thành công.");
                    } catch (err) {
                        console.error(err);
                        setDebugMessage(`LỖI XÓA DỮ LIỆU: ${err.message}`);
                        Alert.alert("❌ Lỗi", "Không thể xóa khách hàng!");
                    }
                },
            },
        ]);
    };

    // 🔹 Mở modal để sửa (Giữ nguyên)
    const handleEdit = (customer) => {
        setEditingCustomer(customer);
        setName(customer.name || "");
        setEmail(customer.email || "");
        setPhone(customer.phone || "");
        setPaymentTerm(customer.paymentTerm || ""); 

        const currentAddress = customer.address || "";
        let foundZone = "";
        let detail = currentAddress;

        for (const option of ZONE_OPTIONS) {
            const zoneValue = option.value;
            if (zoneValue && currentAddress.startsWith(zoneValue)) {
                foundZone = zoneValue;
                detail = currentAddress.substring(zoneValue.length).trim();
                if (detail.startsWith(':')) {
                    detail = detail.substring(1).trim();
                } else if (!detail) {
                    detail = "";
                }
                break;
            }
        }

        setZone(foundZone);
        setDetailAddress(detail);
        setModalVisible(true);
    };

    // 💡 HÀM XỬ LÝ CHUYỂN TRANG
    const handleViewDebt = (customerId, customerName) => {
        // Tên màn hình đích theo yêu cầu của bạn là 'ManageOrdersScreen'
        navigation.navigate('ManageOrders', {
            customerId: customerId,
            customerName: customerName,
            filterMode: 'UnpaidDebt', // Thêm tham số để màn hình đích biết cần lọc theo công nợ
        });
    };

    // --- LOGIC HIỂN THỊ LOADING ---
    if (loading) { 
        return (
            <View style={styles_v2.center}>
                <ActivityIndicator size="large" color="#4a4e69" />
                <Text style={{ marginTop: 10, color: "#4a4e69" }}>Đang tải danh sách khách hàng và công nợ...</Text>
                <Text style={{ marginTop: 5, fontSize: 12, color: '#888' }}>{debugMessage}</Text>
            </View>
        );
    }
    // --- KẾT THÚC LOGIC HIỂN THỊ LOADING ---

    // LOGIC LỌC DỮ LIỆU TRÊN CLIENT (Giữ nguyên)
    const filteredCustomers = customers
        .filter(customer => {
            if (!filterZone) {
                return true;
            }
            return (customer.address || "").startsWith(filterZone);
        })
        .sort((a, b) => {
            const unpaidA = getUnpaidTotal(a.id);
            const unpaidB = getUnpaidTotal(b.id);
            
            if (unpaidA !== unpaidB) {
                return unpaidB - unpaidA;
            }
            return (a.name || '').localeCompare(b.name || '');
        });

    return ( 
        <View style={styles_v2.container}>
            
            <TouchableOpacity
                style={styles_v2.addButton}
                onPress={() => {
                    resetForm();
                    setModalVisible(true);
                }}
            >
                <Text style={styles_v2.addButtonText}>➕ Thêm Khách hàng Mới</Text>
            </TouchableOpacity>
            
            {/* KHU VỰC BỘ LỌC KHU VỰC */}
            <View style={styles_v2.filterContainer}>
                <Text style={styles_v2.filterLabel}>Lọc theo Khu vực:</Text>
                <View style={styles_v2.pickerContainer_filter}>
                    <Picker
                        selectedValue={filterZone}
                        onValueChange={(itemValue) => setFilterZone(itemValue)}
                        style={styles_v2.picker_filter}
                    >
                        <Picker.Item label="Tất cả Khu vực" value="" /> 
                        {ZONE_OPTIONS.slice(1).map((item) => ( 
                            <Picker.Item
                                key={item.value}
                                label={item.label}
                                value={item.value}
                            />
                        ))}
                    </Picker>
                </View>
            </View>
            {/* KẾT THÚC BỘ LỌC KHU VỰC */}


            {filteredCustomers.length === 0 && !loading ? (
                <Text style={styles_v2.empty}>
                    {filterZone ? `Không tìm thấy khách hàng ở khu vực "${filterZone}".` : "Chưa có khách hàng nào."}
                </Text>
            ) : (
                <FlatList
                    data={filteredCustomers} 
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => {
                        const unpaidTotal = getUnpaidTotal(item.id);
                        const hasUnpaidDebt = unpaidTotal > 0;

                        return (
                            <View style={[styles_v2.customerCard, hasUnpaidDebt && styles_v2.debtCard]}>
                                <View style={styles_v2.customerInfo}>
                                    <Text style={styles_v2.name_v2}>{item.name}</Text>
                                    <Text style={styles_v2.detailText_v2}>📧 {item.email}</Text>
                                    <Text style={styles_v2.detailText_v2}>📞 {item.phone}</Text>
                                    <Text style={styles_v2.detailText_v2}>🏠 {item.address}</Text>
                                    
                                    {/* HIỂN THỊ KỲ THANH TOÁN */}
                                    <Text style={styles_v2.termText}>
                                        ⏳ Kỳ TT: {getPaymentTermLabel(item.paymentTerm)}
                                    </Text>
                                    
                                    {/* HIỂN THỊ TỔNG NỢ CHƯA TRẢ */}
                                    <Text style={[styles_v2.debtText, hasUnpaidDebt && styles_v2.highDebtText]}>
                                        ⚠️ Chưa thanh toán: {formatCurrency(unpaidTotal)}
                                    </Text>
                                </View>
                                
                                <View style={styles_v2.actionGroup}>
                                    {hasUnpaidDebt && (
                                        <TouchableOpacity
                                            style={[styles_v2.actionButton, styles_v2.debtDetailButton]}
                                            onPress={() => handleViewDebt(item.id, item.name)} // 👈 CẬP NHẬT CHỨC NĂNG CHUYỂN TRANG
                                        >
                                            <Text style={styles_v2.actionBtnText}>Xem nợ</Text>
                                        </TouchableOpacity>
                                    )}

                                    <TouchableOpacity
                                        style={[styles_v2.actionButton, styles_v2.editButton]}
                                        onPress={() => handleEdit(item)}
                                    >
                                        <Text style={styles_v2.actionBtnText}>Sửa</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles_v2.actionButton, styles_v2.deleteButton]}
                                        onPress={() => handleDelete(item.id)}
                                    >
                                        <Text style={styles_v2.actionBtnText}>Xóa</Text>
                                    </TouchableOpacity>
                                </View>
                            </View>
                        );
                    }}
                />
            )}

            {/* 🔹 Modal thêm/sửa (Giữ nguyên) */}
            <Modal
                visible={modalVisible}
                transparent
                animationType="slide"
                onRequestClose={() => {
                    resetForm();
                    setModalVisible(false);
                }}
            >
                <View style={styles_v2.modalContainer}>
                    <View style={styles_v2.modalBox_v2}>
                        <Text style={styles_v2.modalTitle_v2}>
                            {editingCustomer ? "✏️ Sửa khách hàng" : "➕ Thêm Khách hàng Mới"}
                        </Text>
                        
                        <ScrollView 
                            style={styles_v2.scrollArea}
                            contentContainerStyle={styles_v2.scrollContent_v2}
                            keyboardShouldPersistTaps="handled"
                        >
                            <Text style={styles_v2.sectionTitle}>Thông tin cơ bản</Text>
                            <TextInput
                                style={styles_v2.input_v2}
                                placeholder="Tên khách hàng"
                                placeholderTextColor="#9a9a9a"
                                value={name}
                                onChangeText={setName}
                            />
                            <TextInput
                                style={styles_v2.input_v2}
                                placeholder="Email"
                                placeholderTextColor="#9a9a9a"
                                value={email}
                                onChangeText={setEmail}
                                keyboardType="email-address"
                            />
                            <TextInput
                                style={styles_v2.input_v2}
                                placeholder="Số điện thoại"
                                placeholderTextColor="#9a9a9a"
                                value={phone}
                                onChangeText={setPhone}
                                keyboardType="phone-pad"
                            />

                            <Text style={styles_v2.sectionTitle}>Địa chỉ giao hàng</Text>
                            
                            {/* Picker khu vực (Bắt buộc) */}
                            <View style={styles_v2.pickerContainer_v2}>
                                <Picker
                                    selectedValue={zone}
                                    onValueChange={(itemValue) => setZone(itemValue)}
                                    style={styles_v2.picker_v2}
                                >
                                    {ZONE_OPTIONS.map((item) => (
                                        <Picker.Item
                                            key={item.value}
                                            label={item.label}
                                            value={item.value}
                                        />
                                    ))}
                                </Picker>
                            </View>

                            {/* Địa chỉ chi tiết */}
                            <TextInput
                                style={styles_v2.inputMultiLine_v2}
                                placeholder="Chi tiết địa chỉ (Số nhà, Đường, Phường, Xã...)"
                                placeholderTextColor="#9a9a9a"
                                value={detailAddress}
                                onChangeText={setDetailAddress}
                                multiline
                                textAlignVertical="top"
                            />

                            {/* KHU VỰC KỲ THANH TOÁN */}
                            <Text style={styles_v2.sectionTitle}>Kỳ thanh toán</Text>
                            <View style={styles_v2.pickerContainer_v2}>
                                <Picker
                                    selectedValue={paymentTerm}
                                    onValueChange={(itemValue) => setPaymentTerm(itemValue)}
                                    style={styles_v2.picker_v2}
                                >
                                    {PAYMENT_TERM_OPTIONS.map((item) => (
                                        <Picker.Item
                                            key={item.value}
                                            label={item.label}
                                            value={item.value}
                                        />
                                    ))}
                                </Picker>
                            </View>
                            {/* KẾT THÚC KỲ THANH TOÁN */}
                        </ScrollView>

                        {/* Nút hành động cố định dưới Modal */}
                        <View style={styles_v2.bottomActions}>
                            <TouchableOpacity
                                style={[styles_v2.modalBtn_v2, styles_v2.saveBtn]}
                                onPress={handleSave}
                            >
                                <Text style={styles_v2.modalBtnText_v2}>💾 Lưu</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles_v2.modalBtn_v2, styles_v2.cancelBtn]}
                                onPress={() => {
                                    resetForm();
                                    setModalVisible(false);
                                }}
                            >
                                <Text style={styles_v2.modalBtnText_v2}>✖ Hủy</Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    );
} 

// 💅 Styles HOÀN CHỈNH (Giữ nguyên)
const styles_v2 = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#f4f4f9", padding: 15 },
    center: { flex: 1, justifyContent: "center", alignItems: "center" },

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

    filterContainer: {
        marginBottom: 15,
        paddingHorizontal: 0,
    },
    filterLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: '#4a4e69',
        marginBottom: 5,
    },
    pickerContainer_filter: {
        borderWidth: 1,
        borderColor: "#c9c9c9",
        borderRadius: 8,
        overflow: "hidden",
        height: 40,
        justifyContent: "center",
        backgroundColor: "#fff",
    },
    picker_filter: {
        width: "100%",
        color: "#22223b",
        height: 40, 
    },

    customerCard: {
        backgroundColor: "#fff",
        borderRadius: 12,
        marginBottom: 10,
        padding: 15,
        borderLeftWidth: 5, 
        borderLeftColor: "#4a4e69",
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        elevation: 2,
    },
    debtCard: {
        borderLeftColor: "#D32F2F",
        backgroundColor: "#FFF3E0",
    },
    customerInfo: {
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
    termText: {
        fontSize: 13,
        color: "#4a4e69", 
        fontWeight: '700',
        marginTop: 5,
    },
    debtText: {
        fontSize: 14,
        color: "#6c757d", 
        fontWeight: '600',
        marginTop: 5,
    },
    highDebtText: { 
        color: "#D32F2F", 
        fontWeight: 'bold',
        fontSize: 15,
    },
    actionGroup: {
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        width: 70,
    },
    actionButton: {
        padding: 6,
        borderRadius: 8,
        width: '100%',
        alignItems: "center",
        marginBottom: 5,
    },
    debtDetailButton: {
        backgroundColor: "#FF9800",
        marginBottom: 8,
    },
    editButton: {
        backgroundColor: "#f0b429", 
    },
    deleteButton: {
        backgroundColor: "#d90429", 
    },
    actionBtnText: { color: "#fff", fontWeight: "600", fontSize: 12 },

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
    pickerContainer_v2: {
        borderWidth: 2,
        borderColor: "#c9c9c9",
        borderRadius: 8,
        marginBottom: 15,
        overflow: "hidden",
        height: 48,
        justifyContent: "center",
        backgroundColor: "#fff",
    },
    picker_v2: {
        width: "100%",
        color: "#4a4e69",
        height: 48, 
    },
    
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