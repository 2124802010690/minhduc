import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from "react-native";
import { db } from "../firebase/firebase";
import { ref, onValue, push, set, update, remove } from "firebase/database";

export default function ManageEmployeesScreen() {
  const [employees, setEmployees] = useState([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [position, setPosition] = useState("");
  const [salary, setSalary] = useState("");
  const [month, setMonth] = useState("2025-11"); // Tháng hiện tại
  const [advance, setAdvance] = useState("");
  const [workedDays, setWorkedDays] = useState("");
  const [editingId, setEditingId] = useState(null);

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

  const resetForm = () => {
    setName("");
    setPhone("");
    setPosition("");
    setSalary("");
    setAdvance("");
    setWorkedDays("");
    setEditingId(null);
  };

  const handleSave = async () => {
    if (!name || !phone || !position || !salary) {
      Alert.alert("⚠️ Thiếu thông tin", "Vui lòng nhập đủ thông tin nhân viên");
      return;
    }

    try {
      if (editingId) {
        await update(ref(db, `employees/${editingId}`), {
          name,
          phone,
          position,
          salary: parseInt(salary),
        });
        Alert.alert("✅ Cập nhật nhân viên thành công!");
      } else {
        const newRef = push(ref(db, "employees"));
        await set(newRef, {
          name,
          phone,
          position,
          salary: parseInt(salary),
          advance: {},
          workedDays: {},
          schedules: {},
        });
        Alert.alert("✅ Đã thêm nhân viên mới!");
      }
      resetForm();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = (id) => {
    Alert.alert("🗑 Xóa nhân viên", "Bạn có chắc muốn xóa nhân viên này?", [
      { text: "Hủy" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: async () => {
          await remove(ref(db, `employees/${id}`));
          Alert.alert("✅ Đã xóa", "Nhân viên đã được xóa.");
        },
      },
    ]);
  };

  // Cập nhật lương/tháng (advance, workedDays)
  const handleUpdateMonthData = async (id) => {
    try {
      await update(ref(db, `employees/${id}/advance`), {
        [month]: parseInt(advance) || 0,
      });
      await update(ref(db, `employees/${id}/workedDays`), {
        [month]: parseInt(workedDays) || 0,
      });
      Alert.alert("✅ Cập nhật tháng thành công!");
    } catch (err) {
      console.error(err);
    }
  };

  const calcNetSalary = (emp) => {
    const base = emp.salary || 0;
    const days = emp.workedDays?.[month] || 0;
    const adv = emp.advance?.[month] || 0;
    return Math.round((base / 26) * days - adv);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>👷 Quản lý nhân viên theo tháng</Text>

      {/* Form thêm nhân viên */}
      <View style={styles.form}>
        <TextInput placeholder="Họ tên" style={styles.input} value={name} onChangeText={setName} />
        <TextInput placeholder="SĐT" style={styles.input} value={phone} onChangeText={setPhone} />
        <TextInput placeholder="Chức vụ" style={styles.input} value={position} onChangeText={setPosition} />
        <TextInput placeholder="Lương cơ bản" style={styles.input} value={salary} onChangeText={setSalary} keyboardType="numeric" />
        <TouchableOpacity style={styles.addBtn} onPress={handleSave}>
          <Text style={styles.addBtnText}>{editingId ? "💾 Cập nhật" : "➕ Thêm nhân viên"}</Text>
        </TouchableOpacity>
      </View>

      {/* Form cập nhật tháng */}
      <View style={styles.form}>
        <TextInput placeholder="Tháng (YYYY-MM)" style={styles.input} value={month} onChangeText={setMonth} />
        <TextInput placeholder="Tạm ứng (VNĐ)" style={styles.input} value={advance} onChangeText={setAdvance} keyboardType="numeric" />
        <TextInput placeholder="Số ngày làm việc" style={styles.input} value={workedDays} onChangeText={setWorkedDays} keyboardType="numeric" />
      </View>

      {/* Danh sách nhân viên */}
      <FlatList
        data={employees}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text>📞 {item.phone}</Text>
              <Text>🧰 {item.position}</Text>
              <Text>💰 Lương cơ bản: {item.salary} VNĐ</Text>
              <Text>💸 Tạm ứng: {item.advance?.[month] || 0} VNĐ</Text>
              <Text>📅 Ngày làm: {item.workedDays?.[month] || 0}</Text>
              <Text>✅ Thực nhận: {calcNetSalary(item)} VNĐ</Text>
            </View>
            <View style={styles.actions}>
              <TouchableOpacity onPress={() => setEditingId(item.id)} style={styles.editBtn}>
                <Text>✏️</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.deleteBtn}>
                <Text>🗑️</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleUpdateMonthData(item.id)} style={styles.salaryBtn}>
                <Text>💵</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8f9fa", padding: 15 },
  title: { fontSize: 22, fontWeight: "bold", textAlign: "center", marginBottom: 10 },
  form: { backgroundColor: "#fff", padding: 10, borderRadius: 10, marginBottom: 15, elevation: 2 },
  input: { borderBottomWidth: 1, borderColor: "#ccc", paddingVertical: 5, marginBottom: 10 },
  addBtn: { backgroundColor: "#007bff", padding: 10, borderRadius: 8, alignItems: "center" },
  addBtnText: { color: "#fff", fontWeight: "bold" },
  card: { flexDirection: "row", backgroundColor: "#fff", padding: 15, borderRadius: 10, marginBottom: 10, alignItems: "center", elevation: 2 },
  name: { fontSize: 18, fontWeight: "bold" },
  actions: { flexDirection: "row" },
  editBtn: { marginHorizontal: 5 },
  deleteBtn: { marginHorizontal: 5 },
  salaryBtn: { marginHorizontal: 5 },
});
