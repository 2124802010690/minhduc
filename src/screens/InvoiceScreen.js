// // import React, { useContext, useEffect, useState } from "react";
// // import { View, Text, FlatList, ActivityIndicator, TouchableOpacity } from "react-native";
// // import { ref, onValue } from "firebase/database";
// // import { db } from "../firebase/firebase";
// // import { AuthContext } from "../contexts/AuthContext";

// // export default function InvoiceScreen({ navigation }) {
// //   const { user } = useContext(AuthContext);
// //   const [invoices, setInvoices] = useState([]);
// //   const [loading, setLoading] = useState(true);

// //   useEffect(() => {
// //     const ordersRef = ref(db, "orders");

// //     const unsubscribe = onValue(ordersRef, (snapshot) => {
// //       if (snapshot.exists()) {
// //         const data = snapshot.val();

// //         const deliveredInvoices = Object.entries(data)
// //           .filter(([_, v]) => v.customerId === user.uid && v.status === "delivered")
// //           .map(([id, v]) => ({ id, ...v }))
// //           .sort((a, b) => b.deliveryDate.localeCompare(a.deliveryDate));

// //         setInvoices(deliveredInvoices);
// //       } else {
// //         setInvoices([]);
// //       }

// //       setLoading(false);
// //     });

// //     return () => unsubscribe();
// //   }, []);

// //   const formatDate = (d) => new Date(d).toLocaleDateString("vi-VN");

// //   if (loading) {
// //     return (
// //       <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
// //         <ActivityIndicator size="large" color="#009688" />
// //       </View>
// //     );
// //   }

// //   if (invoices.length === 0) {
// //     return (
// //       <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
// //         <Text>📭 Bạn chưa có hóa đơn nào.</Text>
// //       </View>
// //     );
// //   }

// //   return (
// //     <FlatList
// //       data={invoices}
// //       keyExtractor={(item) => item.id}
// //       contentContainerStyle={{ padding: 16 }}
// //       renderItem={({ item }) => (
// //         <TouchableOpacity
// //           onPress={() => navigation.navigate("OrderDetailScreen", { order: item })}
// //           style={{
// //             padding: 16,
// //             backgroundColor: "white",
// //             borderRadius: 10,
// //             marginBottom: 12,
// //             borderWidth: 1,
// //             borderColor: "#ccc",
// //           }}
// //         >
// //           <Text style={{ fontWeight: "bold", fontSize: 16 }}>
// //             Hóa đơn ngày: {formatDate(item.deliveryDate)}
// //           </Text>
// //           <Text>Buổi: {item.deliverySession === "morning" ? "Sáng" : "Chiều"}</Text>
// //           <Text style={{ color: "#009688", marginTop: 6 }}>
// //             Tổng tiền: {item.total.toLocaleString()} đ
// //           </Text>
// //         </TouchableOpacity>
// //       )}
// //     />
// //   );
// // }

// import React, { useContext, useEffect, useState } from "react";
// import { 
//     View, 
//     Text, 
//     FlatList, 
//     ActivityIndicator, 
//     TouchableOpacity, 
//     StyleSheet,
//     ScrollView, 
//     Platform, // Cần Platform để xử lý icon Quay lại
// } from "react-native";
// // Thêm Ionicons (Giả định có sẵn hoặc dùng thư viện khác tương đương)
// import { Ionicons } from '@expo/vector-icons'; 

// // Đảm bảo đường dẫn này chính xác
// import { ref, onValue } from "firebase/database";
// import { db } from "../firebase/firebase"; 
// import { AuthContext } from "../contexts/AuthContext"; 

// // ==============================================================================
// // CÁC HÀM TIỆN ÍCH (GIỮ NGUYÊN)
// // ==============================================================================

// // Định dạng kỳ hóa đơn: 2025-11-01_to_2025-11-10 -> Từ ngày 01/11/2025 đến ngày 10/11/2025
// const formatPeriod = (period) => {
//     if (!period) return "N/A";
//     const [start, end] = period.split('_to_');
//     const formatDate = (dateString) => {
//         const [year, month, day] = dateString.split('-');
//         return `${day}/${month}/${year}`;
//     };
//     return `Từ ngày ${formatDate(start)} đến ngày ${formatDate(end)}`;
// };

// // Định dạng ngày: 2025-11-01 -> 01/11
// const formatDayAndMonth = (dateString) => {
//     if (!dateString) return "N/A";
//     const parts = dateString.split('-');
//     return `${parts[2]}/${parts[1]}`;
// };

// // Hàm tính tổng số lượng của từng mặt hàng trong kỳ (cho bảng tổng hợp)
// const calculateItemSummary = (orders) => {
//     const summary = {};
//     orders.forEach(order => {
//         if (Array.isArray(order.items)) { 
//             order.items.forEach(item => {
//                 if (!summary[item.name]) {
//                     summary[item.name] = {
//                         quantity: 0,
//                         total: 0,
//                         price: item.price || 0,
//                     };
//                 }
//                 summary[item.name].quantity += item.quantity || 0;
//                 summary[item.name].total += item.total || 0;
//             });
//         }
//     });
//     return Object.entries(summary);
// };

// // Hàm tính tổng hợp dữ liệu giao hàng theo ngày (ĐÃ SỬA LỖI LOGIC getDailySummary CHƯA TỒN TẠI)
// const getDailySummary = (orders) => {
//     const summary = [];
//     let totalBaoTo = 0;
//     let totalSoLuong = 0;
//     let totalDaXay = 0;

//     orders.forEach(order => {
//         let baoTo = 0;
//         let soLuong = 0;
//         let daXay = 0;

//         if (Array.isArray(order.items)) {
//             order.items.forEach(item => {
//                 if (item.name === "Bao To") { 
//                     baoTo += item.quantity;
//                 } else if (item.name === "Đá xay") { 
//                     daXay += item.quantity;
//                 } 
//                 if (item.name !== "Đá xay") {
//                     soLuong += item.quantity;
//                 }
//             });
//         }

//         summary.push({
//             day: formatDayAndMonth(order.deliveryDate),
//             baoTo: baoTo,
//             soLuong: soLuong,
//             daXay: daXay,
//         });
        
//         totalBaoTo += baoTo;
//         totalSoLuong += soLuong;
//         totalDaXay += daXay;
//     });

//     return { summary, totalBaoTo, totalSoLuong, totalDaXay };
// };


// // ==============================================================================
// // COMPONENT CON: HIỂN THỊ CHI TIẾT HÓA ĐƠN THEO KỲ
// // ==============================================================================
// const InvoiceDetailView = ({ periodKey, periodOrders, setSelectedPeriod, navigation }) => {
//     const totalAmount = periodOrders.reduce((sum, order) => sum + (order.total || 0), 0);
//     const sortedOrders = periodOrders.sort((a, b) => a.deliveryDate.localeCompare(b.deliveryDate));
    
//     const { summary, totalBaoTo, totalSoLuong, totalDaXay } = getDailySummary(sortedOrders);
//     const itemSummary = calculateItemSummary(periodOrders);


//     // LOGIC XỬ LÝ NÚT QUAY LẠI
//     useEffect(() => {
//         navigation.setOptions({ 
//             title: 'Chi Tiết Kỳ Hóa Đơn',
//             headerLeft: () => (
//                 <TouchableOpacity 
//                     onPress={() => setSelectedPeriod(null)}
//                     style={styles.headerBackContainer}
//                 >
//                     <Ionicons 
//                         name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} 
//                         size={24} 
//                         color="#007aff" 
//                     />
//                     <Text style={styles.headerBackText}>Quay lại</Text>
//                 </TouchableOpacity>
//             ),
//         });
//         // Thiết lập lại tiêu đề khi rời khỏi màn hình chi tiết
//         return () => navigation.setOptions({ title: 'Hóa Đơn Của Bạn', headerLeft: undefined });
//     }, []);


//     return (
//         <ScrollView style={styles.detailContainer}>
//             <Text style={styles.detailTitle}>HÓA ĐƠN THANH TOÁN KỲ</Text>
        
//             {/* THÔNG TIN CHUNG */}
//             <View style={styles.infoBox}>
//                 <Text style={styles.infoBoxHeader}>📅 Kỳ thanh toán</Text>
//                 <Text style={styles.infoBoxPeriodValue}>{formatPeriod(periodKey)}</Text>
//                 <View style={styles.divider} />
//                 <View style={styles.totalRow}>
//                     <Text style={styles.infoBoxTotalLabel}>TỔNG TIỀN CẦN THANH TOÁN:</Text>
//                     <Text style={styles.infoBoxTotalValue}>{totalAmount.toLocaleString()} đ</Text>
//                 </View>
//             </View>

            
//             {/* BẢNG TỔNG HỢP THÀNH TIỀN THEO SẢN PHẨM */}
//             <View style={styles.summaryTable}>
//                 <Text style={styles.summaryHeader}>💰 Bảng Tổng Hợp Sản Phẩm & Thành Tiền</Text>
                
//                 <View style={[styles.tableRow, styles.tableHeader]}>
//                     <Text style={[styles.tableCell, styles.cellName]}>Sản phẩm</Text>
//                     <Text style={[styles.tableCell, styles.cellQuantity]}>SL</Text>
//                     <Text style={[styles.tableCell, styles.cellPrice]}>Đơn giá</Text>
//                     <Text style={[styles.tableCell, styles.cellTotal]}>Thành tiền</Text>
//                 </View>

//                 {itemSummary.map(([name, data]) => (
//                     <View key={name} style={styles.tableRow}>
//                         <Text style={[styles.tableCell, styles.cellName, {fontWeight: '500'}]}>{name}</Text>
//                         <Text style={[styles.tableCell, styles.cellQuantity, {color: '#078d49'}]}>{data.quantity}</Text>
//                         <Text style={[styles.tableCell, styles.cellPrice]}>{data.price.toLocaleString()} đ</Text>
//                         <Text style={[styles.tableCell, styles.cellTotal, {fontWeight: 'bold', color: '#d9534f'}]}>{data.total.toLocaleString()} đ</Text>
//                     </View>
//                 ))}

//                 <View style={[styles.tableRow, styles.tableFooter]}>
//                     <Text style={[styles.tableCell, styles.cellName, {fontWeight: 'bold', textAlign: 'right', fontSize: 16}]}>
//                         TỔNG CỘNG:
//                     </Text>
//                     <Text style={[styles.tableCell, styles.cellTotal, {fontWeight: 'bold', fontSize: 18, color: '#d9534f'}]}>
//                         {totalAmount.toLocaleString()} đ
//                     </Text>
//                 </View>
//             </View>
//             {/* KẾT THÚC BẢNG TỔNG HỢP */}


//             {/* BẢNG CHI TIẾT SỐ LƯỢNG GIAO HÀNG THEO NGÀY */}
//             <View style={[styles.summaryTable, {marginTop: 20}]}> 
//                 <Text style={styles.summaryHeader}>📊 Chi Tiết Số Lượng Giao Hàng Theo Ngày</Text>
                
//                 <View style={[styles.dailyTableRow, styles.dailyTableHeader]}>
//                     <Text style={[styles.dailyTableCell, styles.dailyCellDay]}>Ngày</Text>
//                     <Text style={[styles.dailyTableCell, styles.dailyCellAmount]}>Bao To</Text>
//                     <Text style={[styles.dailyTableCell, styles.dailyCellAmount]}>Số lượng</Text>
//                     <Text style={[styles.dailyTableCell, styles.dailyCellAmount]}>Đá xay</Text>
//                 </View>

//                 {sortedOrders.map((order, index) => (
//                     <View key={order.id} style={styles.dailyTableRow}>
//                         <Text style={[styles.dailyTableCell, styles.dailyCellDay, {fontWeight: '600'}]}>{formatDayAndMonth(order.deliveryDate)}</Text>
//                         <Text style={styles.dailyTableCell}>{summary[index].baoTo}</Text>
//                         <Text style={styles.dailyTableCell}>{summary[index].soLuong}</Text>
//                         <Text style={styles.dailyTableCell}>{summary[index].daXay}</Text>
//                     </View>
//                 ))}

//                 <View style={[styles.dailyTableRow, styles.dailyTableFooter]}>
//                     <Text style={[styles.dailyTableCell, styles.dailyCellDay, {fontWeight: 'bold', fontSize: 15}]}>TỔNG CỘNG</Text>
//                     <Text style={[styles.dailyTableCell, {fontWeight: 'bold', fontSize: 15}]}>{totalBaoTo}</Text>
//                     <Text style={[styles.dailyTableCell, {fontWeight: 'bold', fontSize: 15}]}>{totalSoLuong}</Text>
//                     <Text style={[styles.dailyTableCell, {fontWeight: 'bold', fontSize: 15}]}>{totalDaXay}</Text>
//                 </View>
//             </View>
//             {/* KẾT THÚC BẢNG NGÀY */}
            
//             <View style={{height: 50}} /> 
//         </ScrollView>
//     );
// };


// // ==============================================================================
// // 1. MÀN HÌNH CHÍNH (Gộp cả Chi tiết) - GIỮ NGUYÊN LOGIC
// // ==============================================================================
// export default function InvoiceScreen({ navigation }) {
//     const { user } = useContext(AuthContext);
//     const [periods, setPeriods] = useState({}); 
//     const [loading, setLoading] = useState(true);
//     const [selectedPeriod, setSelectedPeriod] = useState(null); 

//     useEffect(() => {
//         const ordersRef = ref(db, "orders");

//         const unsubscribe = onValue(ordersRef, (snapshot) => {
//             if (snapshot.exists()) {
//                 const data = snapshot.val();

//                 const deliveredOrders = Object.entries(data)
//                     .filter(([_, v]) => 
//                         v.customerId === user.uid && 
//                         v.status === "delivered" && 
//                         v.paymentPeriod
//                     )
//                     .map(([id, v]) => ({ id, ...v }));

//                 const groupedPeriods = deliveredOrders.reduce((acc, order) => {
//                     const paymentPeriod = order.paymentPeriod;

//                     if (!acc[paymentPeriod]) {
//                         acc[paymentPeriod] = [];
//                     }

//                     acc[paymentPeriod].push(order);
//                     return acc;
//                 }, {});

//                 setPeriods(groupedPeriods);
//             } else {
//                 setPeriods({});
//             }

//             setLoading(false);
//         });

//         return () => unsubscribe();
//     }, []);

//     // Hiển thị loading
//     if (loading) {
//         return (
//             <View style={styles.center}>
//                 <ActivityIndicator size="large" color="#007aff" />
//             </View>
//         );
//     }

//     // Nếu có kỳ hóa đơn được chọn, hiển thị chi tiết (Truyền setSelectedPeriod và navigation)
//     if (selectedPeriod) {
//         return <InvoiceDetailView 
//             periodKey={selectedPeriod} 
//             periodOrders={periods[selectedPeriod]} 
//             setSelectedPeriod={setSelectedPeriod} // Pass state setter
//             navigation={navigation} // Pass navigation
//         />;
//     }
    
//     // Nếu không có hóa đơn nào
//     if (Object.keys(periods).length === 0) {
//         return (
//             <View style={styles.center}>
//                 <Text style={{ fontSize: 16, color: '#666' }}>
//                     📭 Bạn chưa có hóa đơn đã giao nào.
//                 </Text>
//             </View>
//         );
//     }

//     // Hiển thị danh sách các kỳ hóa đơn
//     const periodList = Object.entries(periods).sort(([k1], [k2]) => k2.localeCompare(k1));

//     const renderPeriodItem = ({ item }) => {
//         const [periodKey, periodOrders] = item;
//         const totalPeriodAmount = periodOrders.reduce((sum, order) => sum + (order.total || 0), 0);

//         return (
//             <TouchableOpacity
//                 style={styles.periodButton}
//                 onPress={() => setSelectedPeriod(periodKey)} // <--- CHỈ THAY ĐỔI STATE
//             >
//                 <View style={styles.periodTextContainer}>
//                     <Text style={styles.periodText}>
//                         🗓️ **{formatPeriod(periodKey)}**
//                     </Text>
//                     <Text style={styles.periodTotal}>
//                         {totalPeriodAmount.toLocaleString()} đ
//                     </Text>
//                     <Text style={styles.periodCount}>
//                         ({periodOrders.length} ngày giao hàng)
//                     </Text>
//                 </View>
//                 <Text style={styles.arrowIcon}>›</Text>
//             </TouchableOpacity>
//         );
//     };

//     return (
//         <FlatList
//             data={periodList}
//             keyExtractor={([periodKey]) => periodKey}
//             contentContainerStyle={styles.flatListContent}
//             renderItem={renderPeriodItem}
//         />
//     );
// }

// // ==============================================================================
// // STYLES (CẬP NHẬT GIAO DIỆN CHI TIẾT)
// // ==============================================================================
// const styles = StyleSheet.create({
//     center: {
//         flex: 1,
//         justifyContent: "center",
//         alignItems: "center",
//         backgroundColor: '#f0f2f5', 
//     },
//     flatListContent: {
//         padding: 10,
//     },
//     // NÚT KỲ HÓA ĐƠN (GIỮ NGUYÊN)
//     periodButton: {
//         padding: 15,
//         backgroundColor: "white",
//         borderRadius: 10,
//         marginBottom: 10,
//         borderLeftWidth: 6, 
//         borderLeftColor: '#007aff', 
//         flexDirection: 'row',
//         justifyContent: 'space-between',
//         alignItems: 'center',
//         shadowColor: "#000",
//         shadowOffset: { width: 0, height: 2 },
//         shadowOpacity: 0.1,
//         shadowRadius: 3,
//         elevation: 3,
//     },
//     periodTextContainer: {
//         flex: 1,
//     },
//     periodText: {
//         fontSize: 14,
//         fontWeight: '600',
//         color: '#333',
//         marginBottom: 3,
//     },
//     periodTotal: {
//         fontSize: 16,
//         fontWeight: "bold",
//         color: "#d9534f", 
//         marginTop: 4,
//     },
//     periodCount: {
//         fontSize: 12,
//         color: '#888',
//         marginTop: 2,
//     },
//     arrowIcon: {
//         fontSize: 20,
//         color: '#007aff',
//         marginLeft: 10,
//         fontWeight: 'bold',
//     },

//     // Styles cho InvoiceDetailView (ĐÃ CẬP NHẬT)
//     detailContainer: {
//         flex: 1,
//         padding: 16,
//         backgroundColor: '#f0f2f5',
//     },
//     headerBackContainer: { // New style for the custom back button
//         marginLeft: 10, 
//         flexDirection: 'row', 
//         alignItems: 'center'
//     },
//     headerBackText: {
//         color: '#007aff', 
//         fontSize: 16, 
//         marginLeft: 2
//     },
//     detailTitle: {
//         fontSize: 24, // Tăng kích thước
//         fontWeight: '900', // Đậm hơn
//         marginBottom: 20,
//         color: '#007aff',
//         textAlign: 'center',
//     },
//     infoBox: {
//         backgroundColor: 'white',
//         padding: 18,
//         borderRadius: 12, // Góc bo tròn hơn
//         marginBottom: 20,
//         borderLeftWidth: 6,
//         borderLeftColor: '#078d49',
//         shadowColor: "#000",
//         shadowOffset: { width: 0, height: 2 },
//         shadowOpacity: 0.15,
//         shadowRadius: 4,
//         elevation: 5,
//     },
//     infoBoxHeader: {
//         fontSize: 15,
//         fontWeight: '600',
//         color: '#555',
//         marginBottom: 5,
//     },
//     infoBoxPeriodValue: {
//         fontSize: 16,
//         fontWeight: 'bold',
//         color: '#333',
//         marginBottom: 10,
//     },
//     divider: {
//         height: 1,
//         backgroundColor: '#eee',
//         marginVertical: 10,
//     },
//     totalRow: {
//         flexDirection: 'row',
//         justifyContent: 'space-between',
//         alignItems: 'center',
//     },
//     infoBoxTotalLabel: {
//         fontSize: 16,
//         fontWeight: '600',
//         color: '#444',
//     },
//     infoBoxTotalValue: {
//         fontWeight: 'bold', 
//         color: '#d9534f', 
//         fontSize: 20, // To hơn
//     },
//     summaryTable: {
//         marginTop: 10,
//         backgroundColor: 'white',
//         borderRadius: 12,
//         overflow: 'hidden', 
//         shadowColor: "#000",
//         shadowOffset: { width: 0, height: 2 },
//         shadowOpacity: 0.15,
//         shadowRadius: 4,
//         elevation: 5,
//         borderWidth: 1, // Thêm border nhẹ
//         borderColor: '#e0e0e0',
//     },
//     summaryHeader: {
//         fontSize: 16,
//         fontWeight: 'bold',
//         padding: 12,
//         backgroundColor: '#f0faff', // Xanh nhạt hiện đại hơn
//         color: '#007aff',
//         borderBottomWidth: 1,
//         borderColor: '#d0e0ff',
//     },
//     tableRow: {
//         flexDirection: 'row',
//         borderBottomWidth: 1,
//         borderColor: '#f5f5f5',
//         paddingVertical: 12,
//         alignItems: 'center',
//     },
//     tableHeader: {
//         backgroundColor: '#e6f7ff', // Nền header bảng
//         paddingVertical: 10,
//         fontWeight: 'bold',
//         borderBottomWidth: 2,
//         borderColor: '#007aff',
//     },
//     tableCell: {
//         paddingHorizontal: 5,
//         textAlign: 'center',
//         fontSize: 13,
//         color: '#333',
//     },
//     cellName: {
//         flex: 3,
//         textAlign: 'left',
//         paddingLeft: 10,
//         fontWeight: '500',
//     },
//     cellQuantity: {
//         flex: 1,
//         color: '#078d49',
//         fontWeight: 'bold',
//     },
//     cellPrice: {
//         flex: 2,
//         color: '#555',
//         textAlign: 'right',
//     },
//     cellTotal: {
//         flex: 2.5,
//         textAlign: 'right',
//         paddingRight: 10,
//     },
//     tableFooter: {
//         backgroundColor: '#fff7e6', // Nền chân bảng
//         borderTopWidth: 2,
//         borderTopColor: '#ffc107', // Màu vàng cảnh báo/tổng
//     },
    
//     // Daily Table Styles (CẬP NHẬT)
//     dailyTableRow: {
//         flexDirection: 'row',
//         borderBottomWidth: 1,
//         borderColor: '#f5f5f5',
//         paddingVertical: 10,
//         alignItems: 'center',
//     },
//     dailyTableHeader: {
//         backgroundColor: '#f5f5f5',
//         paddingVertical: 10,
//         fontWeight: 'bold',
//     },
//     dailyTableCell: {
//         flex: 1,
//         textAlign: 'center',
//         fontSize: 14,
//         color: '#333',
//     },
//     dailyCellDay: {
//         flex: 1.5,
//         textAlign: 'left',
//         paddingLeft: 10,
//         fontWeight: '600',
//         color: '#007aff',
//     },
//     dailyCellAmount: {
//         flex: 1,
//         textAlign: 'center',
//     },
//     dailyTableFooter: {
//         backgroundColor: '#e6ffed', // Nền xanh lá nhạt cho tổng số lượng
//         borderTopWidth: 2,
//         borderTopColor: '#078d49',
//     },
// });
import React, { useContext, useEffect, useState } from "react";
import { 
    View, 
    Text, 
    FlatList, 
    ActivityIndicator, 
    TouchableOpacity, 
    StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

// Import InvoiceDetailView đã tách
import InvoiceDetailView from "./InvoiceDetailView"; // Đảm bảo đường dẫn chính xác

// Import Firebase và Context
import { ref, onValue, get } from "firebase/database"; // 🚨 Thêm 'get' để lấy dữ liệu payments
import { db } from "../firebase/firebase"; 
import { AuthContext } from "../contexts/AuthContext"; 

// ==============================================================================
// HÀM TIỆN ÍCH
// ==============================================================================
const formatPeriod = (period) => {
    if (!period) return "N/A";
    const [start, end] = period.split('_to_');
    const formatDate = (dateString) => {
        const [year, month, day] = dateString.split('-');
        return `${day}/${month}/${year}`;
    };
    return `Từ ${formatDate(start)} đến ${formatDate(end)}`;
};

const formatCurrency = (amount) => {
    return (amount || 0).toLocaleString() + " đ";
};

// ==============================================================================
// MÀN HÌNH CHÍNH (KHÁCH HÀNG)
// ==============================================================================
export default function InvoiceScreen({ navigation }) {
    const { user } = useContext(AuthContext);
    const [periods, setPeriods] = useState({}); 
    const [loading, setLoading] = useState(true);
    const [selectedPeriod, setSelectedPeriod] = useState(null); 

    // Thiết lập tiêu đề mặc định khi màn hình được focus
    useEffect(() => {
        const unsubscribeFocus = navigation.addListener('focus', () => {
            if (!selectedPeriod) {
                navigation.setOptions({ title: 'Hóa Đơn Của Bạn', headerLeft: undefined });
            }
        });
        return unsubscribeFocus;
    }, [navigation, selectedPeriod]);


    // 🔥 LOGIC TẢI DỮ LIỆU & GOM NHÓM
    useEffect(() => {
        if (!user || !user.uid) {
            setLoading(false);
            return;
        }

        const customerId = user.uid;
        const ordersRef = ref(db, "orders");
        const paymentsRef = ref(db, `payments/${customerId}`);
        
        // Cần lắng nghe thay đổi của orders và payments
        const unsubscribeOrders = onValue(ordersRef, async (ordersSnapshot) => {
            setLoading(true); // Bắt đầu tải

            const ordersData = ordersSnapshot.val();
            let deliveredOrders = [];

            if (ordersData) {
                deliveredOrders = Object.entries(ordersData)
                    .filter(([_, v]) => 
                        v.customerId === customerId && 
                        v.status === "delivered" && 
                        v.paymentPeriod
                    )
                    .map(([key, v]) => ({ key, ...v }));
            }

            // 1. Tải trạng thái thanh toán từ node 'payments' (Chỉ lấy 1 lần)
            let paymentsData = {};
            try {
                const paymentsSnapshot = await get(paymentsRef);
                paymentsData = paymentsSnapshot.exists() ? paymentsSnapshot.val() : {};
            } catch (error) {
                console.error("Lỗi khi tải trạng thái thanh toán:", error);
            }
            
            // 2. Gom nhóm đơn hàng và kết hợp với trạng thái thanh toán
            const groupedPeriods = deliveredOrders.reduce((acc, order) => {
                const paymentPeriod = order.paymentPeriod;

                if (!acc[paymentPeriod]) {
                    acc[paymentPeriod] = {
                        orders: [],
                        total: 0,
                        isPaid: false, // Mặc định là chưa thanh toán
                    };
                }
                
                // Cập nhật tổng tiền
                acc[paymentPeriod].orders.push(order);
                acc[paymentPeriod].total += (order.total || 0);
                
                // 🚨 Cập nhật trạng thái thanh toán dựa trên node payments
                // Nếu node payments tồn tại kỳ này và có paid: true
                if (paymentsData[paymentPeriod]?.paid === true) {
                    acc[paymentPeriod].isPaid = true;
                }

                return acc;
            }, {});

            setPeriods(groupedPeriods);
            setLoading(false);
        });

        // Chỉ cần unsubscribeOrders vì nó là hàm chính
        return () => unsubscribeOrders(); 
    }, [user.uid]); 

    // Hiển thị loading
    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color="#007aff" />
                <Text style={{marginTop: 10, color: '#666'}}>Đang tải hóa đơn...</Text>
            </View>
        );
    }

    // Nếu có kỳ hóa đơn được chọn, hiển thị chi tiết
    if (selectedPeriod) {
        // Lấy orders và periodKey
        const periodData = periods[selectedPeriod];
        
        // Truyền periodOrders (Bao gồm key và các trường khác)
        return <InvoiceDetailView 
            periodKey={selectedPeriod} 
            periodOrders={periodData.orders} 
            setSelectedPeriod={setSelectedPeriod} 
            navigation={navigation} 
            // KHÔNG TRUYỀN setSelectedCustomerData => ĐÂY LÀ CHẾ ĐỘ KHÁCH HÀNG
        />;
    }
    
    // Nếu không có hóa đơn nào
    if (Object.keys(periods).length === 0) {
        return (
            <View style={styles.center}>
                <Text style={{ fontSize: 16, color: '#666' }}>
                    📭 Bạn chưa có hóa đơn đã giao nào.
                </Text>
            </View>
        );
    }

    // Hiển thị danh sách các kỳ hóa đơn
    const periodList = Object.entries(periods)
        .sort(([k1], [k2]) => k2.localeCompare(k1))
        .map(([key, data]) => ({ key, ...data }));

    const renderPeriodItem = ({ item }) => {
        const { key: periodKey, orders: periodOrders, total: totalPeriodAmount, isPaid } = item;
        const totalOrders = periodOrders.length;
        
        const periodStyle = isPaid ? styles.periodButtonPaid : styles.periodButtonUnpaid;
        
        return (
            <TouchableOpacity
                style={[styles.periodButton, periodStyle]}
                onPress={() => setSelectedPeriod(periodKey)} 
            >
                <View style={styles.periodTextContainer}>
                    <Text style={styles.periodText}>
                        🗓️ {formatPeriod(periodKey)}
                    </Text>
                    <Text style={styles.periodTotal}>
                        {formatCurrency(totalPeriodAmount)}
                    </Text>

                </View>

                {/* 🌟 HIỂN THỊ TRẠNG THÁI THANH TOÁN */}
                <View style={styles.statusContainer}>
                    <Ionicons 
                        name={isPaid ? "checkmark-circle" : "time-outline"} 
                        size={24} 
                        color={isPaid ? '#078d49' : '#d9534f'}
                    />
                    <Text style={[styles.statusText, isPaid ? styles.paidStatusText : styles.unpaidStatusText]}>
                        {isPaid ? "Đã thanh toán" : "Chưa thanh toán"}
                    </Text>
                    <Text style={styles.arrowIcon}>›</Text>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <FlatList
            data={periodList}
            keyExtractor={(item) => item.key}
            contentContainerStyle={styles.flatListContent}
            renderItem={renderPeriodItem}
        />
    );
}

// ==============================================================================
// STYLES (ĐÃ CẬP NHẬT CHO TRẠNG THÁI)
// ==============================================================================
const styles = StyleSheet.create({
    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: '#f0f2f5', 
    },
    flatListContent: {
        padding: 10,
    },
    // NÚT KỲ HÓA ĐƠN
    periodButton: {
        padding: 15,
        backgroundColor: "white",
        borderRadius: 10,
        marginBottom: 10,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 3,
    },
    periodButtonUnpaid: {
        borderLeftWidth: 6,
        borderLeftColor: '#f0ad4e', // Màu vàng/cam cho Chưa Thanh Toán
    },
    periodButtonPaid: {
        borderLeftWidth: 6,
        borderLeftColor: '#5cb85c', // Màu xanh lá cho Đã Thanh Toán
        backgroundColor: '#f9fff9', // Nền nhạt hơn
    },
    periodTextContainer: {
        flex: 1,
    },
    periodText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
        marginBottom: 3,
    },
    periodTotal: {
        fontSize: 16,
        fontWeight: "bold",
        color: "#d9534f", 
        marginTop: 4,
    },

    // 🚨 STYLE TRẠNG THÁI MỚI
    statusContainer: {
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        marginLeft: 15,
        minWidth: 90, // Đảm bảo không bị co lại
    },
    statusText: {
        fontSize: 11,
        fontWeight: 'bold',
        marginTop: 4,
        textAlign: 'center',
    },
    paidStatusText: {
        color: '#078d49', // Xanh lá
    },
    unpaidStatusText: {
        color: '#d9534f', // Đỏ
    },
    arrowIcon: {
        fontSize: 20,
        color: '#ccc', // Mũi tên mờ
        fontWeight: 'bold',
        position: 'absolute', // Đặt mũi tên ở góc
        right: -10,
        top: '50%',
        transform: [{ translateY: -10 }]
    },
});