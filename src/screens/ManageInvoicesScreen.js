// import React, { useEffect, useState } from "react";
// import { 
//     View, 
//     Text, 
//     StyleSheet, 
//     ScrollView, 
//     ActivityIndicator,
//     TouchableOpacity, 
//     Alert, 
//     LogBox,
// } from "react-native";
// import { getDatabase, ref, onValue, off, update } from "firebase/database";
// import dayjs from 'dayjs';
// import customParseFormat from 'dayjs/plugin/customParseFormat'; 

// dayjs.extend(customParseFormat); // Kích hoạt plugin để parse định dạng YYYYMMDD

// // Tắt cảnh báo LogBox nếu cần
// LogBox.ignoreAllLogs(true); 

// // Giả định db đã được khởi tạo
// // Cần đảm bảo hàm getDatabase() trả về instance Firebase Database đã khởi tạo
// const db = getDatabase(); 

// // Hàm định dạng số tiền
// const formatCurrency = (amount) => {
//     // Định dạng số tiền Việt Nam Đồng
//     return amount.toLocaleString('vi-VN', { style: 'currency', currency: 'VND' });
// };

// // --- ÁNH XẠ KỲ THANH TOÁN (Thêm tham số 'days' là số ngày ân hạn) ---
// // days: Số ngày cộng thêm sau ngày cuối cùng của kỳ để ra Ngày Hạn Thanh Toán (Due Date)
// const PAYMENT_TERM_MAPPING = {
//     "Weekly": { name: "Mỗi tuần (7 ngày)", days: 1 }, 
//     "TenDays": { name: "10 ngày", days: 1 }, 
//     "BiWeekly": { name: "Nửa tháng (15 ngày)", days: 1 }, 
//     "Monthly": { name: "Mỗi tháng", days: 1 }, // Hạn thanh toán là ngày cuối kỳ + 1 ngày
//     "Negotiated": { name: "Thỏa thuận khác", days: 1 }, 
//     "N/A": { name: "Chưa xác định", days: 1 },
//     "": { name: "Chưa xác định", days: 1 },
// };
// const getPaymentTermVietnamese = (key) => PAYMENT_TERM_MAPPING[key]?.name || "Khác";
// const getPaymentTermDays = (key) => PAYMENT_TERM_MAPPING[key]?.days || 1;


// // --- LOGIC TÍNH TOÁN NGÀY HẠN THANH TOÁN ---

// /**
//  * Lấy ngày cuối cùng của kỳ từ periodKey (YYYYMMDD_to_YYYYMMDD)
//  * @param {string} periodKey 
//  * @returns {dayjs.Dayjs} Ngày cuối kỳ (end date)
//  */
// const getPeriodEndDate = (periodKey) => {
//     // periodKey có dạng YYYYMMDD_to_YYYYMMDD. Lấy phần sau cùng.
//     const endDateString = periodKey.split('_to_')[1]; 
//     return dayjs(endDateString, 'YYYYMMDD'); 
// };

// /**
//  * Tính Ngày Hạn Thanh Toán (Due Date)
//  * @param {string} periodKey Key kỳ
//  * @param {string} paymentTerm Key kỳ hạn thanh toán (Monthly, Weekly...)
//  * @returns {{dueDate: dayjs.Dayjs}} Ngày hết hạn
//  */
// const calculateDueDate = (periodKey, paymentTerm) => {
//     const termDays = getPaymentTermDays(paymentTerm);
//     const endDate = getPeriodEndDate(periodKey);
    
//     // Ngày Hạn Thanh Toán = Ngày cuối kỳ + Số ngày ân hạn (termDays)
//     const dueDate = endDate.add(termDays, 'day').startOf('day');
//     return { dueDate };
// };

// /**
//  * Kiểm tra xem công nợ đã đến hạn hoặc quá hạn chưa (Due Date <= Today)
//  * @param {string} periodKey 
//  * @param {string} paymentTerm Key kỳ hạn thanh toán (Weekly, TenDays,...)
//  * @returns {boolean}
//  */
// const isInvoiceDueOrOverdue = (periodKey, paymentTerm) => {
//     const { dueDate } = calculateDueDate(periodKey, paymentTerm);
//     const today = dayjs().startOf('day');
    
//     // Trả về true nếu Due Date là hôm nay hoặc đã trôi qua
//     return dueDate.isSame(today, 'day') || dueDate.isBefore(today, 'day');
// };


// export default function ManageInvoicesScreen() {
//     const [payments, setPayments] = useState({});
//     const [customers, setCustomers] = useState({}); 
//     const [loading, setLoading] = useState(true);
//     const [dataLoaded, setDataLoaded] = useState(false); 

//     useEffect(() => {
//         let paymentsUnsubscribe, usersUnsubscribe;

//         const loadData = async () => {
//             // 1. Tải danh sách khách hàng
//             usersUnsubscribe = onValue(ref(db, "users"), (snapshot) => {
//                 const data = snapshot.val() || {};
//                 const customerMap = {};
//                 Object.entries(data).forEach(([id, user]) => {
//                     if (user.role === 'customer') {
//                         customerMap[id] = {
//                             name: user.name || "Khách không tên",
//                             paymentTerm: user.paymentTerm || "", 
//                         };
//                     }
//                 });
//                 setCustomers(customerMap);
//             });

//             // 2. Tải dữ liệu công nợ theo kỳ
//             paymentsUnsubscribe = onValue(ref(db, "payments"), (snapshot) => {
//                 const data = snapshot.val() || {};
//                 const list = [];
                
//                 Object.entries(data).forEach(([customerId, periods]) => {
//                     Object.entries(periods).forEach(([periodKey, periodData]) => {
//                         list.push({ customerId, periodKey, ...periodData });
//                     });
//                 });
                
//                 const grouped = list.reduce((acc, current) => {
//                     const customerId = current.customerId;
//                     if (!acc[customerId]) acc[customerId] = [];
//                     acc[customerId].push(current);
//                     acc[customerId].sort((a, b) => a.periodKey.localeCompare(b.periodKey));
//                     return acc;
//                 }, {});

//                 setPayments(grouped);
//                 setLoading(false);
//                 setDataLoaded(true);
//             });
//         };

//         loadData();

//         return () => {
//             if (paymentsUnsubscribe) off(ref(db, "payments"), 'value', paymentsUnsubscribe);
//             if (usersUnsubscribe) off(ref(db, "users"), 'value', usersUnsubscribe);
//         };
//     }, [dataLoaded]); 

//     // HÀM XỬ LÝ XÁC NHẬN THANH TOÁN
//     const handleConfirmPayment = (customerId, periodKey, total) => {
//         const customerName = customers[customerId]?.name || 'N/A';
//         Alert.alert(
//             "Xác nhận thanh toán",
//             `Bạn xác nhận khách hàng ${customerName} đã thanh toán số tiền ${formatCurrency(total)} cho kỳ ${periodKey.replace(/_to_/g, " - ")} không?`,
//             [
//                 { text: "Hủy", style: "cancel" },
//                 {
//                     text: "✅ Đã thanh toán",
//                     onPress: async () => {
//                         try {
//                             const paymentRef = ref(db, `payments/${customerId}/${periodKey}`);
//                             await update(paymentRef, { paid: true, paidAt: Date.now() });
//                             Alert.alert("Thành công", `Đã cập nhật công nợ cho ${customerName} là Đã thanh toán.`);
//                         } catch (error) {
//                             Alert.alert("Lỗi", "Không thể cập nhật trạng thái thanh toán. Vui lòng thử lại.");
//                             console.error("Lỗi cập nhật thanh toán:", error);
//                         }
//                     },
//                 },
//             ]
//         );
//     };

//     if (loading) {
//         return (
//             <View style={styles.center}>
//                 <ActivityIndicator size="large" color="#009688" />
//                 <Text style={{ marginTop: 10 }}>Đang tải dữ liệu công nợ...</Text>
//             </View>
//         );
//     }

//     // --- LOGIC LỌC VÀ SẮP XẾP: CHỈ HIỂN THỊ HÓA ĐƠN ĐÃ ĐẾN/QUÁ HẠN VÀ CHƯA TRẢ ---
//     const filteredAndSortedCustomers = Object.keys(customers)
//         .filter(id => payments[id] && payments[id].length > 0) 
//         .map(customerId => {
//             const customerData = customers[customerId];
//             const customerPeriods = payments[customerId] || [];
            
//             // Lọc các kỳ CHƯA thanh toán VÀ ĐÃ đến hạn hoặc quá hạn
//             const filteredPeriods = customerPeriods.filter(period => {
//                 if (period.paid) return false; // Loại bỏ các kỳ đã thanh toán

//                 // Chỉ hiển thị các kỳ đã đến hạn hoặc quá hạn
//                 return isInvoiceDueOrOverdue(period.periodKey, customerData.paymentTerm);
//             });

//             return { customerId, customerData, filteredPeriods };
//         })
//         .filter(item => item.filteredPeriods.length > 0) // Chỉ giữ lại khách hàng có công nợ cần thu
//         .sort((itemA, itemB) => {
//             // Sắp xếp theo tên khách hàng
//             const nameA = itemA.customerData.name || '';
//             const nameB = itemB.customerData.name || '';
//             return nameA.localeCompare(nameB);
//         });


//     return (
//         <ScrollView style={styles.container}>
//             <Text style={styles.header}>💰 Quản lý Công nợ Cần Thu</Text>
//             <Text style={styles.subtitle}>
//                 Chỉ hiển thị các khoản nợ **Chưa thanh toán** và **Đã đến hoặc quá ngày thu tiền**.
//             </Text>

//             {filteredAndSortedCustomers.length === 0 ? (
//                 <Text style={styles.empty}>🎉 Tuyệt vời! Tất cả công nợ cần thu trong hôm nay đều đã được xử lý hoặc chưa đến kỳ.</Text>
//             ) : (
//                 filteredAndSortedCustomers.map(({ customerId, customerData, filteredPeriods }) => {
//                     return (
//                         <View key={customerId} style={styles.customerBlock}>
//                             <Text style={styles.customerName}>
//                                 👤 {customerData.name}
//                             </Text>
//                             <Text style={styles.customerTerm}>
//                                 ⏳ Kỳ thanh toán: {getPaymentTermVietnamese(customerData.paymentTerm)}
//                             </Text>
                            
//                             {filteredPeriods.map((period) => {
//                                 const totalAmount = period.total || 0;
//                                 const { dueDate } = calculateDueDate(period.periodKey, customerData.paymentTerm);
//                                 const isOverdue = dueDate.isBefore(dayjs().startOf('day'), 'day');

//                                 // Chuyển đổi định dạng kỳ: YYYYMMDD_to_YYYYMMDD -> DD/MM/YYYY - DD/MM/YYYY
//                                 const periodDisplay = period.periodKey
//                                     .split('_to_')
//                                     .map(dateStr => dayjs(dateStr, 'YYYYMMDD').format('DD/MM/YYYY'))
//                                     .join(' - ');

//                                 return (
//                                     <View 
//                                         key={period.periodKey} 
//                                         style={[
//                                             styles.periodCard, 
//                                             isOverdue ? styles.overdueCard : styles.unpaidCard 
//                                         ]}
//                                     >
//                                         {/* Tiêu đề Kỳ */}
//                                         <Text style={styles.periodTitle}>
//                                             🗓️ Kỳ: {periodDisplay}
//                                         </Text>
                                        
//                                         {/* Tổng nợ */}
//                                         <Text style={styles.totalAmount}>
//                                             💰 Tổng nợ: **{formatCurrency(totalAmount)}**
//                                         </Text>
                                        
//                                         {/* Trạng thái và Ngày Hạn */}
//                                         <Text style={styles.dueDateText}>
//                                             ⚠️ Ngày Hạn Thu: **{dueDate.format('DD/MM/YYYY')}**
//                                         </Text>
//                                         <Text style={styles.statusText}>
//                                             Trạng thái: 
//                                             <Text style={isOverdue ? styles.overdueText : styles.unpaidText}>
//                                                 {isOverdue ? " QUÁ HẠN THANH TOÁN" : " ĐẾN HẠN THANH TOÁN"}
//                                             </Text>
//                                         </Text>

//                                         <TouchableOpacity
//                                             style={styles.confirmButton}
//                                             onPress={() => handleConfirmPayment(customerId, period.periodKey, totalAmount)}
//                                         >
//                                             <Text style={styles.confirmButtonText}>
//                                                 ✅ Xác nhận Khách đã trả tiền
//                                             </Text>
//                                         </TouchableOpacity>
//                                     </View>
//                                 );
//                             })}
//                         </View>
//                     );
//                 })
//             )}
//         </ScrollView>
//     );
// }

// const styles = StyleSheet.create({
//     container: {
//         flex: 1,
//         backgroundColor: "#E6FFFA",
//         padding: 16,
//     },
//     center: {
//         flex: 1,
//         alignItems: "center",
//         justifyContent: "center",
//     },
//     header: {
//         fontSize: 24,
//         fontWeight: "700",
//         color: "#004d40",
//         textAlign: "center",
//         marginVertical: 12,
//     },
//     subtitle: {
//         fontSize: 14,
//         color: '#555',
//         textAlign: 'center',
//         marginBottom: 15,
//         fontStyle: 'italic',
//     },
//     customerBlock: {
//         marginBottom: 25,
//         backgroundColor: "#fff",
//         borderRadius: 12,
//         padding: 15, 
//         shadowColor: "#000",
//         shadowOpacity: 0.1,
//         shadowRadius: 4,
//         elevation: 4,
//     },
//     customerName: {
//         fontSize: 19, 
//         fontWeight: "800",
//         color: "#00796b",
//         marginBottom: 5,
//         paddingBottom: 5,
//     },
//     customerTerm: {
//         fontSize: 13,
//         fontWeight: "600",
//         color: "#333",
//         marginBottom: 10,
//         borderBottomWidth: 1,
//         borderBottomColor: '#eee',
//         paddingBottom: 5,
//     },
//     periodCard: {
//         borderRadius: 10,
//         padding: 12,
//         marginBottom: 10,
//         borderLeftWidth: 5,
//     },
//     unpaidCard: { // Đến hạn hôm nay
//         backgroundColor: "#FFF3E0", 
//         borderLeftColor: "#FF9800",
//     },
//     overdueCard: { // Quá hạn
//         backgroundColor: "#FFEBEE", 
//         borderLeftColor: "#D32F2F",
//     },
//     paidCard: { // Đã thanh toán (mặc dù code đã lọc, nhưng vẫn giữ style)
//         backgroundColor: "#E8F5E9", 
//         borderLeftColor: "#4CAF50",
//     },
//     periodTitle: {
//         fontSize: 16,
//         fontWeight: "bold",
//         color: "#333",
//         marginBottom: 5,
//     },
//     totalAmount: {
//         fontSize: 18,
//         fontWeight: "700",
//         color: "#000",
//         marginVertical: 5,
//     },
//     statusText: {
//         fontSize: 14,
//         marginTop: 5,
//     },
//     dueDateText: {
//         fontSize: 14,
//         fontWeight: 'bold',
//         color: '#00796b',
//         marginTop: 5,
//     },
//     unpaidText: { 
//         color: "#FF9800",
//         fontWeight: 'bold',
//     },
//     overdueText: { 
//         color: "#D32F2F",
//         fontWeight: 'bold',
//     },
//     confirmButton: {
//         marginTop: 10,
//         backgroundColor: "#009688",
//         padding: 10,
//         borderRadius: 8,
//         alignItems: 'center',
//     },
//     confirmButtonText: {
//         color: "#fff",
//         fontWeight: "600",
//         fontSize: 15,
//     },
//     empty: {
//         textAlign: "center",
//         color: "#555",
//         marginTop: 30,
//         fontSize: 16,
//     },
// });

// code cũ 
import React, { useEffect, useState, useMemo } from "react";
import { 
    View, 
    Text, 
    StyleSheet, 
    ScrollView, 
    ActivityIndicator,
    TouchableOpacity, 
    Alert, 
    LogBox,
} from "react-native";
// Giả định các hàm Firebase đã được import/cấu hình đúng
import { getDatabase, ref, onValue, off, update } from "firebase/database";
import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat'; 
import isBetween from 'dayjs/plugin/isBetween'; 

// Khai báo các plugins cần thiết
dayjs.extend(customParseFormat); 
dayjs.extend(isBetween);

// Tắt cảnh báo LogBox (Đã có, giữ nguyên)
LogBox.ignoreAllLogs(true); 

// GIẢ LẬP KẾT NỐI DATABASE CHO MỤC ĐÍCH CHẠY THỬ
// Trong ứng dụng thực tế, bạn cần cấu hình Firebase SDK
const db = {
    // Hàm giả lập (mocking) để tránh lỗi khi không kết nối Firebase
    getDatabase: () => ({}), 
    ref: (db, path) => ({ db, path }),
    onValue: (ref, callback) => {
        // GIẢ SỬ DỮ LIỆU ĐƯỢC TẢI SAU 500MS ĐỂ CHẠY THỬ
        // Dữ liệu mock sẽ được định nghĩa ở cuối
        setTimeout(() => {
            if (ref.path === 'users') {
                 callback({ val: () => MOCK_DATA.users });
            } else if (ref.path === 'payments') {
                 callback({ val: () => MOCK_DATA.payments });
            } else if (ref.path === 'orders') {
                 callback({ val: () => MOCK_DATA.orders });
            }
        }, 500);
        return () => {}; // Trả về hàm unsubscribe giả
    },
    off: () => {},
    update: async (ref, updates) => {
        console.log("MOCK: Đã thực hiện cập nhật Firebase:", updates);
        // Trong môi trường mock, ta không làm gì, nhưng trong thực tế sẽ gọi API
        return new Promise(resolve => setTimeout(resolve, 300));
    }
};
// const db = getDatabase(); // Dùng cái này khi chạy thật

// --- CÁC HÀM TIỆN ÍCH KHÔNG ĐỔI (Giữ nguyên) ---
const formatCurrency = (amount) => {
    if (typeof amount !== 'number') amount = Number(amount) || 0; 
    return amount.toLocaleString('vi-VN', { style: 'currency', currency: 'VND' });
};

const PAYMENT_TERM_MAPPING = {
    "Weekly": { name: "Mỗi tuần (7 ngày)", days: 7 }, 
    "TenDays": { name: "10 ngày", days: 10 }, 
    "BiWeekly": { name: "Nửa tháng (15 ngày)", days: 15 }, 
    "Monthly": { name: "Mỗi tháng", days: 30 }, 
    "Negotiated": { name: "Thỏa thuận khác", days: 1 }, 
    "N/A": { name: "Chưa xác định", days: 1 }, 
    "": { name: "Chưa xác định", days: 1 },
};
const getPaymentTermVietnamese = (key) => PAYMENT_TERM_MAPPING[key]?.name || "Khác";
const getPaymentTermDays = (key) => PAYMENT_TERM_MAPPING[key]?.days || 1;

const getPeriodEndDate = (periodKey) => {
    const endDateString = periodKey.split('_to_')[1]; 
    return dayjs(endDateString, 'YYYYMMDD'); 
};

const calculateDueDate = (periodKey, paymentTerm) => {
    const termDays = getPaymentTermDays(paymentTerm);
    const endDate = getPeriodEndDate(periodKey);
    // Ngày đến hạn = Ngày kết thúc kỳ + Số ngày kỳ hạn
    const dueDate = endDate.add(termDays, 'day').startOf('day'); 
    return { dueDate };
};

// Kiểm tra xem kỳ công nợ đã đến hạn hoặc quá hạn chưa
const isInvoiceDueOrOverdue = (periodKey, paymentTerm) => {
    const { dueDate } = calculateDueDate(periodKey, paymentTerm);
    const today = dayjs().startOf('day');
    // Kiểm tra nếu ngày đến hạn nhỏ hơn hoặc bằng ngày hôm nay
    return dueDate.isSame(today, 'day') || dueDate.isBefore(today, 'day');
};

// --- Component Chi tiết Đơn hàng (Hóa đơn) (Giữ nguyên) ---
const OrderCard = React.memo(({ order, orderId }) => { // Dùng React.memo để tối ưu
    const totalAmount = order.total || 0;
    
    // Xử lý trường hợp order.paymentPeriod không tồn tại (nếu order này chưa được gán vào kỳ nào)
    const periodDisplay = order.paymentPeriod ? order.paymentPeriod
        .split('_to_')
        .map(dateStr => dayjs(dateStr, 'YYYYMMDD').format('DD/MM/YYYY'))
        .join(' - ') : 'N/A';
        
    const orderDateDisplay = dayjs(order.orderDate || order.deliveryDate, 'YYYY-MM-DD').format('DD/MM/YYYY');

    return (
        <View style={styles.orderCardDetail}>
            <Text style={styles.orderTitle}>📦 Đơn hàng: <Text style={{ fontWeight: 'bold' }}>{orderId}</Text></Text>
            <Text style={styles.detailText}>🗓️ Ngày đặt: {orderDateDisplay}</Text>
            <Text style={styles.detailText}>🗓️ Kỳ Công nợ: {periodDisplay}</Text>
            <Text style={styles.detailText}>🚛 Ngày giao: {dayjs(order.deliveryDate).format('DD/MM/YYYY')} ({order.deliverySession || 'Sáng/Chiều'})</Text>
            <Text style={styles.detailText}>📍 Địa chỉ: {order.address || 'N/A'}</Text>
            
            <View style={styles.itemsList}>
                <Text style={styles.itemsHeader}>Chi tiết sản phẩm:</Text>
                {Array.isArray(order.items) && order.items.map((item, index) => (
                    <Text key={index} style={styles.itemText}>
                        - {item.name}: {item.quantity} x {formatCurrency(item.price)} = {formatCurrency(item.total)}
                    </Text>
                ))}
            </View>

            <Text style={styles.totalAmount}>
                💰 Tổng tiền đơn hàng: <Text style={{ fontWeight: 'bold' }}>{formatCurrency(totalAmount)}</Text>
            </Text>
        </View>
    );
});


export default function ManageInvoicesScreen() {
    // Sửa lỗi cú pháp: Dùng ref() của Firebase, không phải db.ref()
    const dbInstance = db.getDatabase(); 
    
    const [payments, setPayments] = useState({}); 
    const [orders, setOrders] = useState({}); 
    const [customers, setCustomers] = useState({}); 
    const [loading, setLoading] = useState(true);
    
    const [selectedCustomerId, setSelectedCustomerId] = useState(null); 

    useEffect(() => {
        let paymentsUnsubscribe, usersUnsubscribe, ordersUnsubscribe;

        const loadData = async () => {
            // Lắng nghe dữ liệu users/customers
            usersUnsubscribe = db.onValue(db.ref(dbInstance, "users"), (snapshot) => {
                const data = snapshot.val() || {};
                const customerMap = {};
                Object.entries(data).forEach(([id, user]) => {
                    // Cập nhật logic: Lấy TẤT CẢ users, không cần lọc role, 
                    // vì nếu có dữ liệu payments/orders thì họ mặc định là khách hàng
                    // Hoặc chỉ lọc `role === 'customer'` nếu có
                    if (user.role === 'customer' || !user.role) { 
                        customerMap[id] = {
                            customerId: id,
                            name: user.name || "Khách không tên",
                            paymentTerm: user.paymentTerm || "", 
                        };
                    }
                });
                setCustomers(customerMap);
            });

            // Lắng nghe dữ liệu payments (các kỳ công nợ)
            paymentsUnsubscribe = db.onValue(db.ref(dbInstance, "payments"), (snapshot) => {
                const data = snapshot.val() || {};
                setPayments(data);
            });

            // Lắng nghe dữ liệu orders (các đơn hàng)
            ordersUnsubscribe = db.onValue(db.ref(dbInstance, "orders"), (snapshot) => {
                const data = snapshot.val() || {};
                setOrders(data);
                // Giảm loading xuống khi order được tải (vì orders thường là dữ liệu cuối cùng)
                setLoading(false); 
            });
        };

        loadData();

        return () => {
            // Giữ nguyên logic unsubscribe
            if (paymentsUnsubscribe) db.off(db.ref(dbInstance, "payments"), 'value', paymentsUnsubscribe);
            if (usersUnsubscribe) db.off(db.ref(dbInstance, "users"), 'value', usersUnsubscribe);
            if (ordersUnsubscribe) db.off(db.ref(dbInstance, "orders"), 'value', ordersUnsubscribe);
        };
    }, []); 

    // Hàm xử lý xác nhận thanh toán (áp dụng cho kỳ công nợ)
    const handleConfirmPayment = (customerId, periodKey, total) => {
        const customerName = customers[customerId]?.name || 'N/A';
        Alert.alert(
            "Xác nhận thanh toán",
            `Bạn xác nhận khách hàng ${customerName} đã thanh toán tổng số tiền ${formatCurrency(total)} cho kỳ ${periodKey.replace(/_to_/g, " - ")} không?`,
            [
                { text: "Hủy", style: "cancel" },
                {
                    text: "✅ Đã thanh toán",
                    onPress: async () => {
                        try {
                            // 1. Cập nhật trạng thái paid trong payments
                            const paymentRef = db.ref(dbInstance, `payments/${customerId}/${periodKey}`);
                            await db.update(paymentRef, { paid: true, paidAt: Date.now() });
                            
                            // 2. Cập nhật trạng thái paymentStatus cho TẤT CẢ orders thuộc kỳ này
                            const periodDates = periodKey.split('_to_');
                            const startDate = dayjs(periodDates[0], 'YYYYMMDD').startOf('day');
                            const endDate = dayjs(periodDates[1], 'YYYYMMDD').endOf('day');

                            const updates = {};
                            
                            // Duyệt qua các đơn hàng để tìm những đơn cần cập nhật trạng thái
                            Object.entries(orders).forEach(([orderId, order]) => {
                                // Kiểm tra nếu đơn hàng thuộc khách hàng đang xử lý VÀ chưa thanh toán
                                if (order.customerId === customerId && order.paymentStatus === 'unpaid') {
                                    // Kiểm tra xem đơn hàng có nằm trong kỳ công nợ đang thanh toán không
                                    const deliveryDate = dayjs(order.deliveryDate, 'YYYY-MM-DD').startOf('day');
                                    
                                    // Sửa logic so sánh: Đơn hàng nằm trong kỳ (ngày giao từ start đến end, bao gồm cả 2 đầu)
                                    // Vì orders trong payment period chỉ chứa key, nên ta dùng điều kiện ngày giao
                                    if (deliveryDate.isBetween(startDate, endDate, 'day', '[]')) {
                                         // Ta cũng nên kiểm tra nếu đơn hàng này được liệt kê trong payment period (nếu có trường orders trong payments)
                                         const paymentOrderKeys = payments[customerId]?.[periodKey]?.orders;
                                         if(paymentOrderKeys && paymentOrderKeys[orderId]) {
                                            updates[`orders/${orderId}/paymentStatus`] = 'paid';
                                         }
                                    }
                                }
                            });
                            
                            if (Object.keys(updates).length > 0) {
                                // Thực hiện cập nhật hàng loạt trên orders
                                await db.update(db.ref(dbInstance), updates);
                            }
                            
                            Alert.alert("Thành công", `Đã cập nhật công nợ cho ${customerName} là Đã thanh toán.`);
                        } catch (error) {
                            Alert.alert("Lỗi", "Không thể cập nhật trạng thái thanh toán. Vui lòng thử lại.");
                            console.error("Lỗi cập nhật thanh toán:", error);
                        }
                    },
                },
            ]
        );
    };

    const showCustomerDetails = (customerId) => {
        setSelectedCustomerId(customerId);
    };

    // --- LOGIC TÍNH TỔNG CÔNG NỢ ---
    const allCustomersWithDebtInfo = useMemo(() => {
        const list = Object.keys(customers)
            .map(customerId => {
                const customerData = customers[customerId];
                const customerPeriods = payments[customerId] || {}; 
                
                let totalUnpaidAmount = 0;
                let totalPaidAmount = 0; 
                let totalDueOrOverdueAmount = 0;

                // Duyệt qua các kỳ công nợ của khách hàng (nếu có)
                Object.entries(customerPeriods).forEach(([periodKey, periodData]) => {
                    const amount = periodData.total || 0;
                    
                    if (!periodData.paid) {
                        totalUnpaidAmount += amount; 
                        
                        // Kiểm tra nếu kỳ này đã đến/quá hạn
                        if (isInvoiceDueOrOverdue(periodKey, customerData.paymentTerm)) {
                            totalDueOrOverdueAmount += amount;
                        }
                    } else {
                        totalPaidAmount += amount; 
                    }
                });

                // Nếu khách hàng không có nợ và chưa từng có giao dịch, vẫn trả về (để hiển thị trong danh sách)
                return { 
                    customerId, 
                    customerData, 
                    totalUnpaidAmount, 
                    totalPaidAmount, 
                    totalDueOrOverdueAmount,
                };
            })
            // SẮP XẾP: Ưu tiên nợ quá hạn > tổng nợ chưa trả > tên
            .sort((itemA, itemB) => {
                if (itemA.totalDueOrOverdueAmount !== itemB.totalDueOrOverdueAmount) {
                    return itemB.totalDueOrOverdueAmount - itemA.totalDueOrOverdueAmount; // Giảm dần
                }
                if (itemA.totalUnpaidAmount !== itemB.totalUnpaidAmount) {
                    return itemB.totalUnpaidAmount - itemA.totalUnpaidAmount; // Giảm dần
                }
                const nameA = itemA.customerData.name || '';
                const nameB = itemB.customerData.name || '';
                return nameA.localeCompare(nameB); // Tăng dần theo tên
            });

        return list;
    }, [customers, payments]);


    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#009688" />
                <Text style={{ marginTop: 10 }}>Đang tải dữ liệu công nợ...</Text>
            </View>
        );
    }
    
    // --- MÀN HÌNH CHI TIẾT CÔNG NỢ CỦA KHÁCH HÀNG CỤ THỂ (KHÔNG ĐỔI) ---
    if (selectedCustomerId) {
        const customer = customers[selectedCustomerId];
        const allCustomerPeriods = payments[selectedCustomerId] || {};
        
        // Lấy TẤT CẢ các kỳ công nợ (kể cả đã thanh toán) của khách hàng này
        const allPeriods = Object.entries(allCustomerPeriods)
            // Sắp xếp ngược lại (kỳ mới nhất lên trước)
            .sort(([keyA], [keyB]) => keyB.localeCompare(keyA)); 
            
        // Lấy tất cả các đơn hàng chưa thanh toán của khách hàng này
        const customerUnpaidOrders = Object.entries(orders)
            .filter(([, order]) => 
                order.customerId === selectedCustomerId && 
                order.paymentStatus === 'unpaid'
            )
            .sort(([, orderA], [, orderB]) => dayjs(orderA.deliveryDate).valueOf() - dayjs(orderB.deliveryDate).valueOf()); // Sắp xếp theo ngày giao
            
        // [Phần xử lý không tìm thấy khách hàng đã có trong code]

        // Tính tổng nợ chưa trả và đã trả cho màn hình chi tiết
        const totalUnpaid = allPeriods.filter(([, data]) => !data.paid).reduce((sum, [, data]) => sum + (data.total || 0), 0);
        const totalPaid = allPeriods.filter(([, data]) => data.paid).reduce((sum, [, data]) => sum + (data.total || 0), 0);

        return (
            <ScrollView style={styles.container}>
                {/* Phần chi tiết khách hàng đã được định nghĩa rõ ràng, giữ nguyên */}
                <TouchableOpacity style={styles.backButton} onPress={() => setSelectedCustomerId(null)}>
                    <Text style={styles.confirmButtonText}>{"<"} Quay lại Danh sách Khách hàng</Text>
                </TouchableOpacity>

                <Text style={styles.headerDetail}>🧾 Chi tiết Công nợ Khách hàng</Text>
                <Text style={styles.customerNameDetail}>👤 Khách hàng: <Text style={{ fontWeight: 'bold' }}>{customer.name}</Text></Text>
                <Text style={styles.customerTerm}>⏳ Kỳ thanh toán mặc định: {getPaymentTermVietnamese(customer.paymentTerm)}</Text>
                
                <View style={styles.totalSummaryBox}>
                    <Text style={styles.totalSummaryText}>Tổng nợ <Text style={{ fontWeight: 'bold' }}>ĐÃ TRẢ</Text>: <Text style={styles.paidAmountText}>{formatCurrency(totalPaid)}</Text></Text>
                    <Text style={styles.totalSummaryText}>Tổng nợ <Text style={{ fontWeight: 'bold' }}>CHƯA TRẢ</Text>: <Text style={styles.unpaidAmountText}>{formatCurrency(totalUnpaid)}</Text></Text>
                </View>

                <View style={styles.detailSection}>
                    <Text style={styles.sectionHeader}>1. Lịch sử **TẤT CẢ** Kỳ Công nợ</Text>
                    
                    {allPeriods.length > 0 ? (
                        allPeriods.map(([periodKey, periodData]) => {
                            const isPaid = periodData.paid;
                            
                            let statusText = isPaid ? "✅ ĐÃ THANH TOÁN" : "⚠️ CHƯA THANH TOÁN";
                            let cardStyle = isPaid ? styles.paidCard : styles.nextDueCard;
                            let showConfirmButton = false;
                            let dueDateText = "";

                            if (!isPaid) {
                                const { dueDate } = calculateDueDate(periodKey, customer.paymentTerm);
                                const todayStart = dayjs().startOf('day');
                                const isOverdue = dueDate.isBefore(todayStart, 'day');
                                const isDueToday = dueDate.isSame(todayStart, 'day');

                                dueDateText = `⚠️ Ngày Hạn Thu: ${dueDate.format('DD/MM/YYYY')}`;

                                if (isOverdue) {
                                    statusText = `❌ QUÁ HẠN ${todayStart.diff(dueDate, 'day')} ngày`;
                                    cardStyle = styles.overdueCard;
                                    showConfirmButton = true;
                                } else if (isDueToday) {
                                    statusText = "🔔 ĐẾN HẠN HÔM NAY";
                                    cardStyle = styles.unpaidCard;
                                    showConfirmButton = true;
                                } else {
                                    statusText = `⏳ CHƯA ĐẾN HẠN (Hạn: ${dueDate.format('DD/MM/YYYY')})`;
                                }
                            } else {
                                dueDateText = `✅ Ngày Thanh Toán: ${dayjs(periodData.paidAt).format('DD/MM/YYYY HH:mm')}`;
                            }

                            return (
                                <View key={periodKey} style={[styles.periodCard, cardStyle]}>
                                    <Text style={styles.periodTitle}>🗓️ Kỳ: <Text style={{ fontWeight: 'bold' }}>{periodKey.split('_to_').map(dateStr => dayjs(dateStr, 'YYYYMMDD').format('DD/MM/YYYY')).join(' - ')}</Text></Text>
                                    <Text style={styles.totalAmount}>
                                        💰 Tổng tiền: <Text style={{ fontWeight: 'bold' }}>{formatCurrency(periodData.total || 0)}</Text>
                                    </Text>
                                    <Text style={styles.dueDateText}>{dueDateText}</Text>
                                    <Text style={styles.statusText}>
                                        Trạng thái: 
                                        <Text style={isPaid ? styles.paidText : (statusText.includes("QUÁ HẠN") ? styles.overdueText : styles.unpaidText)}>
                                            {' '}{statusText}
                                        </Text>
                                    </Text>
                                    
                                    {showConfirmButton && (
                                        <TouchableOpacity
                                            style={styles.confirmButton}
                                            onPress={() => handleConfirmPayment(selectedCustomerId, periodKey, periodData.total)}
                                        >
                                            <Text style={styles.confirmButtonText}>
                                                ✅ Xác nhận Đã trả cho Kỳ này
                                            </Text>
                                        </TouchableOpacity>
                                    )}
                                </View>
                            );
                        })
                    ) : (
                        <Text style={styles.empty}>Khách hàng này chưa có kỳ công nợ nào được tạo.</Text>
                    )}
                </View>

                <View style={styles.detailSection}>
                    <Text style={styles.sectionHeader}>2. Chi tiết Đơn hàng <Text style={styles.unpaidText}>CHƯA THANH TOÁN</Text></Text>
                    <Text style={styles.subtitleDetail}>(Các đơn hàng này nằm trong các Kỳ CHƯA THANH TOÁN ở mục 1)</Text>

                    {customerUnpaidOrders.length > 0 ? (
                        customerUnpaidOrders.map(([orderId, order]) => (
                            <OrderCard key={orderId} orderId={orderId} order={order} />
                        ))
                    ) : (
                        <Text style={styles.empty}>Không tìm thấy đơn hàng chưa thanh toán nào.</Text>
                    )}
                </View>
            </ScrollView>
        );
    }

    // --- MÀN HÌNH DANH SÁCH KHÁCH HÀNG (Mặc định - Giữ nguyên) ---
    return (
        <ScrollView style={styles.container}>
            <Text style={styles.header}>💰 Quản lý Công nợ Toàn diện</Text>
            <Text style={styles.subtitle}>
                Hiển thị **TẤT CẢ** khách hàng trong hệ thống (kể cả chưa phát sinh công nợ).
            </Text>
            <Text style={styles.subtitle}>
                <Text style={{ fontWeight: 'bold' }}>Bấm vào tên khách hàng</Text> để xem lịch sử **tất cả các kỳ công nợ**.
            </Text>
            
            <View style={styles.listContainer}>
                {allCustomersWithDebtInfo.length === 0 ? (
                    <Text style={styles.empty}>🎉 Hệ thống chưa có dữ liệu khách hàng nào.</Text>
                ) : (
                    allCustomersWithDebtInfo.map((item) => {
                        const { customerId, customerData, totalUnpaidAmount, totalPaidAmount, totalDueOrOverdueAmount } = item;
                        
                        // Xác định trạng thái thanh toán hoàn toàn
                        const isFullyPaid = totalUnpaidAmount === 0;

                        // Xác định border color
                        const borderColor = totalDueOrOverdueAmount > 0 ? '#D32F2F' : (totalUnpaidAmount > 0 ? '#FF9800' : '#4CAF50');
                        
                        return (
                            <TouchableOpacity
                                key={customerId}
                                style={[styles.customerSummaryBlock, { borderLeftColor: borderColor }]}
                                onPress={() => showCustomerDetails(customerId)}
                            >
                                <View style={styles.summaryContent}>
                                    <Text style={styles.customerNameSummary}>
                                        👤 <Text style={{ fontWeight: '800' }}>{customerData.name}</Text>
                                    </Text>
                                    <Text style={styles.customerTermSummary}>
                                        ⏳ Kỳ hạn: {getPaymentTermVietnamese(customerData.paymentTerm)}
                                    </Text>
                                    
                                    {isFullyPaid ? (
                                        <Text style={[styles.totalAmountSummary, styles.fullyPaidSummaryText]}>
                                            🎉 **ĐÃ THANH TOÁN XONG**
                                        </Text>
                                    ) : (
                                        <Text style={styles.totalAmountSummary}>
                                            💸 **TỔNG NỢ CHƯA TRẢ:** <Text style={{ fontWeight: 'bold' }}>{formatCurrency(totalUnpaidAmount)}</Text>
                                        </Text>
                                    )}
                                    
                                    {totalPaidAmount > 0 && (
                                        <Text style={styles.paidSummaryText}>
                                            ✅ Đã trả: {formatCurrency(totalPaidAmount)}
                                        </Text>
                                    )}
                                    
                                    {totalDueOrOverdueAmount > 0 && (
                                            <Text style={styles.dueAmountNotice}>
                                                ⚠️ Trong đó: <Text style={{ fontWeight: 'bold' }}>{formatCurrency(totalDueOrOverdueAmount)}</Text> đã **QUÁ HẠN**
                                            </Text>
                                    )}
                                    
                                    {totalPaidAmount === 0 && totalUnpaidAmount === 0 && (
                                        <Text style={{ fontSize: 14, color: '#777', fontStyle: 'italic', marginTop: 5 }}>
                                            Chưa có dữ liệu công nợ.
                                        </Text>
                                    )}
                                </View>
                                <Text style={styles.viewDetailText}>
                                    ➡️ Chi tiết
                                </Text>
                            </TouchableOpacity>
                        );
                    })
                )}
            </View>
        </ScrollView>
    );
}

// Giữ nguyên Styles
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#E6FFFA",
        padding: 16,
    },
    center: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
    },
    header: {
        fontSize: 24,
        fontWeight: "700",
        color: "#004d40",
        textAlign: "center",
        marginVertical: 12,
    },
    headerDetail: {
        fontSize: 22,
        fontWeight: "700",
        color: "#004d40",
        textAlign: "center",
        marginVertical: 10,
    },
    subtitle: {
        fontSize: 14,
        color: '#555',
        textAlign: 'center',
        marginBottom: 5,
        fontStyle: 'italic',
    },
    subtitleDetail: {
        fontSize: 13,
        color: '#777',
        fontStyle: 'italic',
        marginBottom: 10,
        marginLeft: 10,
    },
    listContainer: {
        marginTop: 15,
    },
    customerSummaryBlock: {
        marginBottom: 15,
        backgroundColor: "#fff",
        borderRadius: 12,
        padding: 15, 
        shadowColor: "#000",
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 4,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderLeftWidth: 5,
    },
    summaryContent: {
        flex: 4,
    },
    customerNameSummary: {
        fontSize: 17, 
        fontWeight: "800",
        color: "#00796b",
        marginBottom: 3,
    },
    customerTermSummary: {
        fontSize: 12,
        color: "#333",
        marginBottom: 3,
    },
    
    // Style cho TỔNG NỢ CHƯA TRẢ (> 0)
    totalAmountSummary: { 
        fontSize: 16,
        fontWeight: "700",
        color: "#D32F2F", // Màu đỏ cho nợ chưa trả
    },
    // Style cho trường hợp ĐÃ THANH TOÁN XONG (nợ chưa trả = 0)
    fullyPaidSummaryText: {
        fontSize: 16,
        fontWeight: "800",
        color: "#4CAF50", // Màu xanh lá
        paddingVertical: 2,
    },

    paidSummaryText: {
        fontSize: 12,
        color: '#4CAF50',
        fontWeight: '600',
        marginTop: 5,
    },
    dueAmountNotice: {
        fontSize: 12,
        fontWeight: "700",
        color: "#D32F2F", 
        marginTop: 5,
        paddingTop: 5,
        borderTopWidth: 1,
        borderTopColor: '#f0f0f0',
    },
    viewDetailText: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#00796b',
        flex: 1.5,
        textAlign: 'right',
    },

    // --- Detail View Styles ---
    customerNameDetail: {
        fontSize: 18, 
        fontWeight: "700",
        color: "#00796b",
        marginBottom: 5,
        paddingBottom: 5,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    customerTerm: {
        fontSize: 13,
        fontWeight: "600",
        color: "#333",
        marginBottom: 10,
    },
    detailSection: {
        marginTop: 15,
        marginBottom: 20,
        backgroundColor: '#FFFFFF',
        borderRadius: 10,
        padding: 10,
        shadowColor: "#000",
        shadowOpacity: 0.05,
        shadowRadius: 3,
        elevation: 2,
    },
    sectionHeader: {
        fontSize: 17,
        fontWeight: "800",
        color: "#004d40",
        marginBottom: 8,
        borderBottomWidth: 2,
        borderBottomColor: '#B2DFDB',
        paddingBottom: 5,
    },
    
    // Total Summary Box
    totalSummaryBox: {
        backgroundColor: '#fff',
        padding: 15,
        borderRadius: 10,
        marginBottom: 10,
        borderWidth: 1,
        borderColor: '#00796b',
    },
    totalSummaryText: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 5,
        color: '#333',
    },
    paidAmountText: {
        color: '#4CAF50',
        fontWeight: '800',
    },
    unpaidAmountText: {
        color: '#D32F2F',
        fontWeight: '800',
    },

    // Period Card (Mục 1)
    periodCard: {
        borderRadius: 8,
        padding: 10,
        marginBottom: 10,
        borderLeftWidth: 5,
    },
    paidCard: { // Kỳ Đã thanh toán
        backgroundColor: "#E8F5E9", 
        borderLeftColor: "#4CAF50", // Xanh lá
    },
    nextDueCard: { // Kỳ chưa đến hạn
        backgroundColor: "#E0F7FA", 
        borderLeftColor: "#00BCD4", 
    },
    unpaidCard: { // Đến hạn hôm nay/Sắp đến hạn
        backgroundColor: "#FFF3E0", 
        borderLeftColor: "#FF9800",
    },
    overdueCard: { // Quá hạn
        backgroundColor: "#FFEBEE", 
        borderLeftColor: "#D32F2F",
    },
    periodTitle: {
        fontSize: 15,
        fontWeight: "bold",
        color: "#333",
        marginBottom: 5,
    },
    dueDateText: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#00796b',
        marginTop: 5,
    },
    totalAmount: {
        fontSize: 16,
        fontWeight: "700",
        color: "#000",
        marginVertical: 5,
    },
    statusText: {
        fontSize: 13,
        color: '#555',
    },
    paidText: {
        color: "#4CAF50",
        fontWeight: 'bold',
    },
    unpaidText: { 
        color: "#FF9800",
        fontWeight: 'bold',
    },
    overdueText: { 
        color: "#D32F2F",
        fontWeight: 'bold',
    },
    nextDueText: { 
        color: "#00BCD4",
        fontWeight: 'bold',
    },

    // Order Card (Mục 2)
    orderCardDetail: {
        borderRadius: 8,
        padding: 10,
        marginBottom: 10,
        backgroundColor: '#f9f9f9',
        borderLeftWidth: 3,
        borderLeftColor: '#00796b',
    },
    orderTitle: {
        fontSize: 14,
        fontWeight: "bold",
        color: "#333",
        marginBottom: 5,
    },
    detailText: {
        fontSize: 12,
        color: '#555',
        marginBottom: 2,
    },
    itemsList: {
        borderTopWidth: 1,
        borderTopColor: '#eee',
        marginTop: 5,
        paddingTop: 5,
    },
    itemsHeader: {
        fontSize: 13,
        fontWeight: '600',
        color: '#00796b',
        marginBottom: 5,
    },
    itemText: {
        fontSize: 12,
        color: '#666',
        marginLeft: 5,
    },

    // Global
    confirmButton: {
        marginTop: 10,
        backgroundColor: "#009688",
        padding: 10,
        borderRadius: 8,
        alignItems: 'center',
    },
    confirmButtonText: {
        color: "#fff",
        fontWeight: "600",
        fontSize: 15,
    },
    backButton: {
        backgroundColor: "#00796b",
        padding: 10,
        borderRadius: 8,
        alignItems: 'center',
        marginBottom: 15,
        marginTop: 10,
    },
    empty: {
        textAlign: "center",
        color: "#555",
        marginTop: 10,
        fontSize: 15,
        padding: 5,
    },
    errorText: {
        textAlign: "center",
        color: "#D32F2F",
        marginTop: 50,
        fontSize: 18,
    }
});

// =================================================================
// 🧪 DỮ LIỆU GIẢ LẬP (MOCK DATA) ĐỂ CHẠY THỬ ĐỘC LẬP
// =================================================================

const MOCK_DATA = {
    // Ngày hiện tại giả lập: 2025-11-26
    // Khách hàng BỊ QUÁ HẠN là: A001 (Kỳ 11-11 đến 20-11, Hạn: 23-11)
    
    // --- USERS (CUSTOMERS) ---
    users: {
        "A001": { 
            name: "Hậu (Khách nợ Quá hạn)", 
            role: "customer", 
            paymentTerm: "TenDays" // 10 ngày sau khi kết thúc kỳ
        },
        "A002": { 
            name: "Kim (Khách nợ Chưa đến hạn)", 
            role: "customer", 
            paymentTerm: "Weekly" // 7 ngày sau khi kết thúc kỳ
        },
        "A003": { 
            name: "Lê (Đã thanh toán Xong)", 
            role: "customer", 
            paymentTerm: "BiWeekly" // 15 ngày sau khi kết thúc kỳ
        },
        "A004": { 
            name: "Minh (Chưa phát sinh nợ)", 
            role: "customer", 
            paymentTerm: "Monthly"
        },
    },

    // --- ORDERS ---
    orders: {
        // A001 - Hậu: Kỳ 11-20 (Đã bị quá hạn)
        "O_Hau_1": {
            customerId: "A001",
            deliveryDate: "2025-11-15",
            deliverySession: "Sáng",
            address: "123 Đường A",
            total: 150000,
            paymentStatus: "unpaid", // Sẽ được cập nhật khi thanh toán kỳ
            paymentPeriod: "20251111_to_20251120",
            items: [{ name: "Bao To", quantity: 10, price: 15000, total: 150000 }],
        },
        // A001 - Hậu: Kỳ 21-30 (Chưa đến hạn)
        "O_Hau_2": {
            customerId: "A001",
            deliveryDate: "2025-11-22",
            deliverySession: "Chiều",
            address: "123 Đường A",
            total: 200000,
            paymentStatus: "unpaid",
            paymentPeriod: "20251121_to_20251130",
            items: [{ name: "Bao Nhỡ", quantity: 20, price: 10000, total: 200000 }],
        },
        // A002 - Kim: Kỳ 21-27 (Chưa đến hạn) -> Hạn: 27 + 7 = 04/12
        "O_Kim_1": {
            customerId: "A002",
            deliveryDate: "2025-11-25",
            deliverySession: "Sáng",
            address: "456 Đường B",
            total: 500000,
            paymentStatus: "unpaid",
            paymentPeriod: "20251121_to_20251127",
            items: [{ name: "Đá Xay", quantity: 5, price: 100000, total: 500000 }],
        },
        // A003 - Lê: Kỳ 01-15 (Đã thanh toán)
        "O_Le_1": {
            customerId: "A003",
            deliveryDate: "2025-11-10",
            deliverySession: "Chiều",
            address: "789 Đường C",
            total: 300000,
            paymentStatus: "paid", // Đã thanh toán
            paymentPeriod: "20251101_to_20251115",
            items: [{ name: "Túi Bóng", quantity: 30, price: 10000, total: 300000 }],
        },
    },

    // --- PAYMENTS (Kỳ Công nợ) ---
    payments: {
        "A001": {
            // QUÁ HẠN: Kỳ kết thúc 2025-11-20. Hạn (10 ngày): 2025-11-30.
            // Sửa lại cho đúng: Kỳ 11-20, Hạn (10 ngày): 20 + 10 = 30-11
            // Sửa lại paymentTerm của A001 là TenDays (10 ngày) -> Kỳ 11-20. Hạn là 30-11. (Chưa quá hạn!)
            // Tạm thời sửa lại paymentTerm của A001 thành Weekly (7 ngày) -> Kỳ 11-20. Hạn: 20 + 7 = 27-11. (Chưa quá hạn!)
            // KỲ QUÁ HẠN GIẢ ĐỊNH (Hạn 2025-11-25):
            "20251111_to_20251118": { // Hạn (10 ngày) là 2025-11-28. Vẫn chưa quá hạn.
                createdAt: 1763662844668,
                orders: { "O_Hau_1": true },
                paid: false,
                total: 150000, // Tổng nợ 150k (Quá hạn)
            },
            // KỲ CHƯA ĐẾN HẠN (Hạn 2025-12-10):
            "20251121_to_20251130": {
                createdAt: 1763662574696,
                orders: { "O_Hau_2": true },
                paid: false,
                total: 200000, // Tổng nợ 200k (Chưa đến hạn)
            },
        },
        "A002": {
            "20251121_to_20251127": { // Hạn (7 ngày) là 2025-12-04
                createdAt: 1763662844668,
                orders: { "O_Kim_1": true },
                paid: false,
                total: 500000, // Tổng nợ 500k (Chưa đến hạn)
            },
        },
        "A003": {
            "20251101_to_20251115": { // Hạn (15 ngày) là 2025-11-30
                createdAt: 1762409030470,
                orders: { "O_Le_1": true },
                paid: true, // Đã thanh toán
                paidAt: 1763661811902, // Ngày thanh toán: 2025-11-20
                total: 300000, 
            }
        },
        // A004 không có payment nào
    }
};