import React, { useEffect, useState, useMemo } from "react";
import {
    View,
    Text,
    TextInput,
    FlatList,
    TouchableOpacity,
    StyleSheet,
    Alert,
    ScrollView,
    KeyboardAvoidingView,
    Platform,
} from "react-native";
// Đảm bảo đường dẫn này là chính xác
import { db } from "../firebase/firebase"; 
import { ref, onValue, push, set, update, remove } from "firebase/database";
import dayjs from "dayjs";

// --- HÀM TIỆN ÍCH ---

/**
 * Định dạng số tiền thành chuỗi tiền tệ Việt Nam Đồng (VND).
 * @param {number|string} amount - Số tiền cần định dạng.
 * @returns {string} Chuỗi tiền tệ đã định dạng.
 */
const formatCurrency = (amount) => {
    const num = parseInt(amount) || 0;
    return num.toLocaleString('vi-VN', { 
        style: 'currency', 
        currency: 'VND',
        minimumFractionDigits: 0 
    });
};

/**
 * Lấy tổng số ngày thực tế của một tháng (28, 29, 30 hoặc 31).
 * @param {string} dateString - Chuỗi tháng theo định dạng 'YYYY-MM'.
 * @returns {number} Tổng số ngày trong tháng đó.
 */
const getDaysInMonth = (dateString) => {
    // Sử dụng dayjs để lấy số ngày trong tháng
    return dayjs(dateString).daysInMonth();
};


// --- COMPONENT CHÍNH ---

export default function ManageEmployeesScreen() {
    const [employees, setEmployees] = useState([]);
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [position, setPosition] = useState("");
    const [salary, setSalary] = useState("");
    const [month, setMonth] = useState(dayjs().format("YYYY-MM")); // Tháng hiện tại mặc định (vd: 2025-11)
    const [advance, setAdvance] = useState("");
    const [workedDays, setWorkedDays] = useState("");
    const [editingId, setEditingId] = useState(null); // ID của nhân viên đang sửa thông tin cơ bản
    const [selectedEmployeeForMonthUpdate, setSelectedEmployeeForMonthUpdate] = useState(null); // Nhân viên đang chọn để cập nhật lương tháng

    // 1. Lắng nghe dữ liệu nhân viên từ Firebase
    useEffect(() => {
        const empRef = ref(db, "employees");
        const unsub = onValue(empRef, (snap) => {
            const data = snap.val();
            if (data) {
                const list = Object.keys(data).map((key) => ({
                    id: key,
                    ...data[key],
                }));
                setEmployees(list);
            } else setEmployees([]);
        });
        return () => unsub();
    }, []);

    // 2. Hàm reset Form Thêm/Sửa nhân viên cơ bản
    const resetForm = () => {
        setName("");
        setPhone("");
        setPosition("");
        setSalary("");
        setEditingId(null);
    };

    // 3. Xử lý khi chọn Sửa (Edit) thông tin cơ bản
    const handleEdit = (employee) => {
        setEditingId(employee.id);
        setName(employee.name || "");
        setPhone(employee.phone || "");
        setPosition(employee.position || "");
        // Hiển thị lương cơ bản dưới dạng chuỗi để sửa
        setSalary((employee.salary || 0).toString()); 
        
        // Reset/Hủy chọn các trường liên quan đến lương tháng
        setAdvance("");
        setWorkedDays("");
        setSelectedEmployeeForMonthUpdate(null);
    };
    
    // 4. Xử lý khi chọn nhân viên để cập nhật dữ liệu lương tháng
    const handleSelectEmployeeForMonth = (employee) => {
        // Nếu đã chọn và bấm chọn lại, thì hủy chọn (Toggle)
        if (selectedEmployeeForMonthUpdate?.id === employee.id) {
            setSelectedEmployeeForMonthUpdate(null);
            setAdvance("");
            setWorkedDays("");
            return;
        }

        setSelectedEmployeeForMonthUpdate(employee);
        
        // Load dữ liệu Tạm ứng và Ngày làm của tháng hiện tại (month)
        setAdvance((employee.advance?.[month] || 0).toString());
        setWorkedDays((employee.workedDays?.[month] || 0).toString());
        
        // Reset form thêm/sửa nhân viên cơ bản
        resetForm();
    }

    // 5. Xử lý Thêm/Cập nhật nhân viên cơ bản
    const handleSave = async () => {
        if (!name || !phone || !position || !salary || isNaN(parseInt(salary))) {
            Alert.alert("⚠️ Thiếu/Sai thông tin", "Vui lòng nhập đủ thông tin và đảm bảo Lương cơ bản là số.");
            return;
        }

        try {
            const dataToSave = {
                name,
                phone,
                position,
                salary: parseInt(salary),
            };

            if (editingId) {
                // Cập nhật thông tin cơ bản
                await update(ref(db, `employees/${editingId}`), dataToSave);
                Alert.alert("✅ Cập nhật nhân viên thành công!");
            } else {
                // Thêm nhân viên mới
                const newRef = push(ref(db, "employees"));
                await set(newRef, {
                    ...dataToSave,
                    advance: {}, // Khởi tạo trường dữ liệu tháng
                    workedDays: {}, // Khởi tạo trường dữ liệu tháng
                    schedules: {},
                });
                Alert.alert("✅ Đã thêm nhân viên mới!");
            }
            resetForm();
        } catch (err) {
            console.error(err);
            Alert.alert("❌ Lỗi", "Không thể lưu dữ liệu.");
        }
    };

    // 6. Xử lý Xóa nhân viên
    const handleDelete = (id) => {
        Alert.alert("🗑 Xóa nhân viên", `Bạn có chắc muốn xóa ${employees.find(e => e.id === id)?.name}?`, [
            { text: "Hủy", style: "cancel" },
            {
                text: "Xóa",
                style: "destructive",
                onPress: async () => {
                    await remove(ref(db, `employees/${id}`));
                    Alert.alert("✅ Đã xóa", "Nhân viên đã được xóa.");
                    if (editingId === id) resetForm();
                    if (selectedEmployeeForMonthUpdate?.id === id) setSelectedEmployeeForMonthUpdate(null);
                },
            },
        ]);
    };

    // 7. Cập nhật Lương/Ngày làm theo tháng cho nhân viên đã chọn
    const handleUpdateMonthData = async () => {
        if (!selectedEmployeeForMonthUpdate) {
            Alert.alert("⚠️ Lỗi", "Vui lòng chọn nhân viên cần cập nhật dữ liệu lương tháng.");
            return;
        }
        
        // Kiểm tra định dạng tháng (YYYY-MM) và số hợp lệ
        if (!month || !/^\d{4}-\d{2}$/.test(month) || isNaN(parseInt(advance)) || isNaN(parseInt(workedDays))) {
             Alert.alert("⚠️ Thiếu/Sai thông tin", "Vui lòng nhập đầy đủ Tháng (YYYY-MM), Tạm ứng và Số ngày làm việc phải là số.");
             return;
        }

        const id = selectedEmployeeForMonthUpdate.id;
        
        try {
            const parsedAdvance = parseInt(advance) || 0;
            const parsedWorkedDays = parseInt(workedDays) || 0;

            // Cập nhật Tạm ứng
            await update(ref(db, `employees/${id}/advance`), {
                [month]: parsedAdvance,
            });
            // Cập nhật Ngày làm
            await update(ref(db, `employees/${id}/workedDays`), {
                [month]: parsedWorkedDays,
            });
            
            Alert.alert("✅ Cập nhật tháng thành công!", `Đã lưu dữ liệu Tháng ${month} cho ${selectedEmployeeForMonthUpdate.name}.`);
            
            // Cập nhật lại state selectedEmployeeForMonthUpdate để hiển thị ngay lập tức (không cần chờ onValue)
            setSelectedEmployeeForMonthUpdate(prev => ({ 
                ...prev, 
                advance: { ...prev.advance, [month]: parsedAdvance },
                workedDays: { ...prev.workedDays, [month]: parsedWorkedDays },
            }));
            
        } catch (err) {
            console.error(err);
            Alert.alert("❌ Lỗi", "Không thể cập nhật dữ liệu lương tháng.");
        }
    };
    
    // **Tự động load lại dữ liệu Lương tháng khi thay đổi trường `month`**
    useEffect(() => {
        if (selectedEmployeeForMonthUpdate) {
            // Tìm lại nhân viên trong danh sách mới nhất (từ Firebase)
            const employee = employees.find(e => e.id === selectedEmployeeForMonthUpdate.id);
            if (employee) {
                // Load dữ liệu Tạm ứng và Ngày làm của tháng mới (month)
                setAdvance((employee.advance?.[month] || 0).toString());
                setWorkedDays((employee.workedDays?.[month] || 0).toString());
                
                // Cập nhật lại selectedEmployeeForMonthUpdate để kích hoạt re-render chính xác
                setSelectedEmployeeForMonthUpdate(employee); 
            }
        }
    }, [month, employees]); 


    // 8. Hàm tính lương thực nhận (sử dụng useMemo để tối ưu)
    const calcNetSalary = useMemo(() => (emp) => {
        // Lấy tổng số ngày thực tế trong tháng theo yêu cầu của bạn (28, 29, 30, hoặc 31)
        const totalDaysInMonth = getDaysInMonth(month); // <--- CÔNG THỨC MỚI
        
        const base = emp.salary || 0;
        const days = emp.workedDays?.[month] || 0; // Ngày làm việc trong tháng đang chọn
        const adv = emp.advance?.[month] || 0; // Tạm ứng trong tháng đang chọn
        
        // Tiền lương theo ngày = Lương cơ bản / Tổng số ngày thực tế trong tháng
        const dailySalary = base / totalDaysInMonth; // <--- CÔNG THỨC MỚI
        
        // Lương thực tế = Math.round((Tiền lương theo ngày * Số ngày làm việc) - Tạm ứng)
        // Công thức: Lương Thực Nhận = (Lương Cơ Bản / Tổng Số Ngày Tháng * Số Ngày Làm) - Tạm Ứng
        const netSalary = Math.round((dailySalary * days) - adv);
        
        return netSalary;
    }, [month]); // Tính toán lại khi tháng thay đổi

    // --- RENDER ITEM ---
    const renderEmployeeCard = ({ item }) => {
        const isSelected = selectedEmployeeForMonthUpdate?.id === item.id;
        const isBeingEdited = editingId === item.id;
        
        return (
            <View 
                style={[
                    styles.card, 
                    isSelected && styles.cardSelected,
                    isBeingEdited && styles.cardEditing,
                ]}
            >
                <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{item.name}</Text>
                    <Text>📞 {item.phone}</Text>
                    <Text>🧰 {item.position}</Text>
                    <Text>💰 Lương cơ bản: {formatCurrency(item.salary)}</Text>
                    <Text>
                        💸 Tạm ứng ({month}):{" "}
                        <Text style={{ fontWeight: 'bold' }}>{formatCurrency(item.advance?.[month])}</Text>
                    </Text>
                    <Text>
                        📅 Ngày làm ({month}):{" "}
                        <Text style={{ fontWeight: 'bold' }}>{item.workedDays?.[month] || 0}</Text>
                    </Text>
                    <Text style={styles.netSalaryText}>
                        ✅ Thực nhận ({month}):{" "}
                        <Text style={{ 
                            fontWeight: 'bold', 
                            color: calcNetSalary(item) < 0 ? '#d32f2f' : '#388e3c' // Màu đỏ nếu âm, xanh lá nếu dương
                        }}>
                            {formatCurrency(calcNetSalary(item))}
                        </Text>
                        <Text style={{ fontSize: 10, color: '#777' }}>
                            {`\n(Tính trên ${getDaysInMonth(month)} ngày)`}
                        </Text>
                    </Text>
                </View>
                
                {/* Khu vực Actions */}
                <View style={styles.actions}>
                    {/* Nút Sửa Thông tin cơ bản */}
                    <TouchableOpacity 
                        onPress={() => handleEdit(item)} 
                        style={[styles.actionBtn, styles.editBtn]}
                    >
                        <Text style={styles.actionBtnText}>✏️ Sửa TT</Text>
                    </TouchableOpacity>
                    
                    {/* Nút Chọn để Cập nhật Lương tháng */}
                    <TouchableOpacity 
                        onPress={() => handleSelectEmployeeForMonth(item)} 
                        style={[styles.actionBtn, isSelected ? styles.unselectMonthBtn : styles.selectMonthBtn]}
                    >
                        <Text style={styles.actionBtnText}>
                            {isSelected ? '❌ Hủy chọn' : '📅 Cập nhật Tháng'}
                        </Text>
                    </TouchableOpacity>
                    
                    {/* Nút Xóa */}
                    <TouchableOpacity 
                        onPress={() => handleDelete(item.id)} 
                        style={[styles.actionBtn, styles.deleteBtn]}
                    >
                        <Text style={styles.actionBtnText}>🗑️ Xóa</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    return (
        <KeyboardAvoidingView 
            style={styles.container} 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
        >
            <ScrollView contentContainerStyle={styles.scrollContent}>
       

                {/* --- KHU VỰC 1: QUẢN LÝ THÔNG TIN CƠ BẢN --- */}
                <View style={styles.formSection}>
                    <Text style={styles.sectionHeader}>
                        {editingId ? "🛠 Cập nhật Thông tin Nhân viên" : "➕ Thêm Nhân viên Mới"}
                    </Text>
                    <View style={styles.formRow}>
                        <TextInput 
                            placeholder="Họ tên" 
                            style={[styles.input, {flex: 1}]} 
                            value={name} 
                            onChangeText={setName} 
                        />
                        <TextInput 
                            placeholder="SĐT" 
                            style={[styles.input, {flex: 1}]} 
                            value={phone} 
                            onChangeText={setPhone} 
                            keyboardType="phone-pad"
                        />
                    </View>
                    <View style={styles.formRow}>
                        <TextInput 
                            placeholder="Chức vụ" 
                            style={[styles.input, {flex: 1}]} 
                            value={position} 
                            onChangeText={setPosition} 
                        />
                        <TextInput 
                            placeholder="Lương cơ bản (VNĐ)" 
                            style={[styles.input, {flex: 1}]} 
                            value={salary} 
                            onChangeText={setSalary} 
                            keyboardType="numeric" 
                        />
                    </View>
                    <TouchableOpacity 
                        style={[styles.addBtn, editingId ? styles.updateBtn : styles.addBtn]} 
                        onPress={handleSave}
                    >
                        <Text style={styles.addBtnText}>
                            {editingId ? "💾 Cập nhật TT Cơ bản" : "➕ Thêm Nhân viên"}
                        </Text>
                    </TouchableOpacity>
                    {editingId && (
                        <TouchableOpacity 
                            style={styles.cancelBtn} 
                            onPress={resetForm}
                        >
                            <Text style={styles.cancelBtnText}>Hủy</Text>
                        </TouchableOpacity>
                    )}
                </View>

                {/* --- KHU VỰC 2: CẬP NHẬT DỮ LIỆU LƯƠNG THEO THÁNG --- */}
                <View style={styles.formSection}>
                    <Text style={styles.sectionHeader}>
                        📅 Cập nhật Lương tháng 
                        {month && <Text style={{ color: '#ffc107', marginLeft: 5 }}>({month})</Text>}
                    </Text>
                    
                    <Text style={styles.currentEmployeeText}>
                        Đang chọn:{" "}
                        <Text style={{ fontWeight: 'bold', color: selectedEmployeeForMonthUpdate ? '#00796b' : '#d32f2f' }}>
                            {selectedEmployeeForMonthUpdate?.name || "Chưa chọn nhân viên"}
                        </Text>
                    </Text>

                    <TextInput 
                        placeholder="Tháng (YYYY-MM) vd: 2025-11" 
                        style={[styles.input, { marginHorizontal: 0 }]} 
                        value={month} 
                        onChangeText={setMonth}
                    />
                    <View style={styles.formRow}>
                        <TextInput 
                            placeholder="Tạm ứng (VNĐ)" 
                            style={[styles.input, {flex: 1}]} 
                            value={advance} 
                            onChangeText={setAdvance} 
                            keyboardType="numeric" 
                            editable={!!selectedEmployeeForMonthUpdate} // Chỉ cho phép chỉnh sửa khi có nhân viên được chọn
                        />
                        <TextInput 
                            placeholder="Số ngày làm việc" 
                            style={[styles.input, {flex: 1}]} 
                            value={workedDays} 
                            onChangeText={setWorkedDays} 
                            keyboardType="numeric" 
                            editable={!!selectedEmployeeForMonthUpdate} // Chỉ cho phép chỉnh sửa khi có nhân viên được chọn
                        />
                    </View>
                    
                    <TouchableOpacity 
                        style={[styles.salaryUpdateBtn, !selectedEmployeeForMonthUpdate && styles.disabledBtn]} 
                        onPress={handleUpdateMonthData}
                        disabled={!selectedEmployeeForMonthUpdate}
                    >
                        <Text style={styles.addBtnText}>
                            {selectedEmployeeForMonthUpdate ? `💵 Cập nhật Lương Tháng ${month}` : "Vui lòng chọn nhân viên để cập nhật"}
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* --- KHU VỰC 3: DANH SÁCH NHÂN VIÊN --- */}
                <View style={styles.listSection}>
                    <Text style={styles.sectionHeader}>📋 Danh sách Nhân viên</Text>
                    <FlatList
                        data={employees}
                        keyExtractor={(item) => item.id}
                        renderItem={renderEmployeeCard}
                        scrollEnabled={false} // Cho phép ScrollView cha quản lý việc cuộn
                        ListEmptyComponent={() => (
                            <Text style={{textAlign: 'center', marginTop: 15, color: '#555'}}>
                                Chưa có nhân viên nào được thêm.
                            </Text>
                        )}
                    />
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

// --- STYLES ---

const styles = StyleSheet.create({
    container: { 
        flex: 1, 
        backgroundColor: "#f0f8ff", 
    },
    scrollContent: {
        padding: 15,
        paddingBottom: 50, // Đảm bảo có khoảng trống cuối cùng khi keyboard mở
    },

    
    // --- Form Sections ---
    formSection: { 
        backgroundColor: "#fff", 
        padding: 15, 
        borderRadius: 12, 
        marginBottom: 20, 
        elevation: 3, 
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
    },
    sectionHeader: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 10,
        color: '#00796b',
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        paddingBottom: 5,
    },
    currentEmployeeText: {
        fontSize: 14,
        marginBottom: 10,
        color: '#555',
    },
    formRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    input: { 
        borderWidth: 1, 
        borderColor: "#ccc", 
        padding: 10, 
        borderRadius: 8,
        marginBottom: 10,
        marginHorizontal: 4,
    },
    
    // Buttons
    addBtn: { 
        backgroundColor: "#28a745", 
        padding: 12, 
        borderRadius: 8, 
        alignItems: "center",
        marginTop: 5,
    },
    updateBtn: {
        backgroundColor: "#007bff", // Màu xanh dương cho cập nhật TT Cơ bản
    },
    salaryUpdateBtn: {
        backgroundColor: "#ffc107", // Màu vàng cho cập nhật Lương tháng
        padding: 12, 
        borderRadius: 8, 
        alignItems: "center",
        marginTop: 10,
    },
    disabledBtn: {
        backgroundColor: "#cccccc",
    },
    addBtnText: { 
        color: "#fff", 
        fontWeight: "bold",
        fontSize: 16,
    },
    cancelBtn: {
        marginTop: 5,
        alignItems: 'center',
        padding: 5,
    },
    cancelBtnText: {
        color: '#dc3545',
        fontWeight: '600',
    },
    
    // --- List Section ---
    listSection: {
        paddingHorizontal: 5,
    },
    card: { 
        backgroundColor: "#fff", 
        padding: 15, 
        borderRadius: 12, 
        marginBottom: 10, 
        elevation: 2,
        borderLeftWidth: 5,
        borderLeftColor: '#007bff',
        flexDirection: 'column', // Đảm bảo nội dung xếp dọc
    },
    cardSelected: {
        borderLeftColor: '#ffc107', // Màu vàng khi được chọn cập nhật tháng
        backgroundColor: '#fffbe3',
    },
    cardEditing: {
        borderLeftColor: '#007bff', // Màu xanh dương khi đang chỉnh sửa thông tin cơ bản
        backgroundColor: '#e6f7ff',
    },
    name: { 
        fontSize: 18, 
        fontWeight: "700",
        color: "#333",
        marginBottom: 5,
    },
    netSalaryText: {
        marginTop: 5,
        paddingTop: 5,
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
        fontSize: 15,
        fontWeight: '600',
    },
    
    // Actions
    actions: { 
        flexDirection: "row", 
        justifyContent: 'space-around',
        marginTop: 10,
        paddingTop: 10,
        borderTopWidth: 1,
        borderTopColor: '#eee',
    },
    actionBtn: {
        padding: 8,
        borderRadius: 6,
        marginHorizontal: 3,
        flex: 1,
        alignItems: 'center',
    },
    actionBtnText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#fff',
        textAlign: 'center',
    },
    editBtn: { 
        backgroundColor: '#007bff',
    },
    deleteBtn: { 
        backgroundColor: '#dc3545',
    },
    selectMonthBtn: { 
        backgroundColor: '#28a745', // Màu xanh lá khi chưa chọn
    },
    unselectMonthBtn: {
        backgroundColor: '#5a6268', // Màu xám khi đang chọn (Hủy chọn)
    }
});