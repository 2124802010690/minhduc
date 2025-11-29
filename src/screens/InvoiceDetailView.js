import React, { useEffect } from "react";
import { 
    View, 
    Text, 
    TouchableOpacity, 
    StyleSheet,
    ScrollView, 
    Platform,
} from "react-native";
import { Ionicons } from '@expo/vector-icons'; 

// ==============================================================================
// CÁC HÀM TIỆN ÍCH
// ==============================================================================

// Định dạng kỳ hóa đơn: 2025-11-01_to_2025-11-10 -> Từ ngày 01/11/2025 đến ngày 10/11/2025
const formatPeriod = (period) => {
    if (!period) return "N/A";
    const [start, end] = period.split('_to_');
    const formatDate = (dateString) => {
        const [year, month, day] = dateString.split('-');
        return `${day}/${month}/${year}`;
    };
    return `Từ ngày ${formatDate(start)} đến ngày ${formatDate(end)}`;
};

// Định dạng ngày: 2025-11-01 -> 01/11
const formatDayAndMonth = (dateString) => {
    if (!dateString) return "N/A";
    const parts = dateString.split('-');
    return `${parts[2]}/${parts[1]}`;
};

// Hàm tính tổng số lượng của từng mặt hàng trong kỳ (cho bảng tổng hợp)
const calculateItemSummary = (orders) => {
    const summary = {};
    orders.forEach(order => {
        if (Array.isArray(order.items)) { 
            order.items.forEach(item => {
                if (!summary[item.name]) {
                    summary[item.name] = {
                        quantity: 0,
                        total: 0,
                        price: item.price || 0,
                    };
                }
                summary[item.name].quantity += item.quantity || 0;
                summary[item.name].total += item.total || 0;
            });
        }
    });
    return Object.entries(summary);
};

// Hàm tính tổng hợp dữ liệu giao hàng theo ngày
const getDailySummary = (orders) => {
    const summary = [];
    let totalBaoTo = 0;
    let totalSoLuong = 0;
    let totalDaXay = 0;

    orders.forEach(order => {
        let baoTo = 0;
        let soLuong = 0;
        let daXay = 0;

        if (Array.isArray(order.items)) {
            order.items.forEach(item => {
                if (item.name === "Bao To") { 
                    baoTo += item.quantity;
                } else if (item.name === "Đá xay") { 
                    daXay += item.quantity;
                } 
                if (item.name !== "Đá xay") {
                    soLuong += item.quantity;
                }
            });
        }

        summary.push({
            day: formatDayAndMonth(order.deliveryDate),
            baoTo: baoTo,
            soLuong: soLuong,
            daXay: daXay,
        });
        
        totalBaoTo += baoTo;
        totalSoLuong += soLuong;
        totalDaXay += daXay;
    });

    return { summary, totalBaoTo, totalSoLuong, totalDaXay };
};

// ==============================================================================
// COMPONENT CHÍNH
// ==============================================================================
const InvoiceDetailView = ({ periodKey, periodOrders, setSelectedPeriod, navigation }) => {
    const totalAmount = periodOrders.reduce((sum, order) => sum + (order.total || 0), 0);
    const sortedOrders = periodOrders.sort((a, b) => a.deliveryDate.localeCompare(b.deliveryDate));
    
    const { summary, totalBaoTo, totalSoLuong, totalDaXay } = getDailySummary(sortedOrders);
    const itemSummary = calculateItemSummary(periodOrders);

    // LOGIC XỬ LÝ NÚT QUAY LẠI
    useEffect(() => {
        navigation.setOptions({ 
            title: 'Chi Tiết Kỳ Hóa Đơn',
            headerLeft: () => (
                <TouchableOpacity 
                    // BẤM VÀO ĐỂ QUAY LẠI MÀN HÌNH DANH SÁCH
                    onPress={() => setSelectedPeriod(null)}
                    style={styles.headerBackContainer}
                >
                    <Ionicons 
                        name={Platform.OS === 'ios' ? 'chevron-back' : 'arrow-back'} 
                        size={24} 
                        color="#007aff" 
                    />
                    <Text style={styles.headerBackText}>Quay lại</Text>
                </TouchableOpacity>
            ),
        });
        
        // Cleanup: Đặt lại tiêu đề khi component bị unmount 
        // (Khi setSelectedPeriod(null) được gọi và InvoiceScreen render lại danh sách)
        return () => navigation.setOptions({ title: 'Hóa Đơn Của Bạn', headerLeft: undefined });
    }, [navigation, setSelectedPeriod]);


    return (
        <ScrollView style={styles.detailContainer}>
            <Text style={styles.detailTitle}>HÓA ĐƠN THANH TOÁN KỲ</Text>
        
            {/* THÔNG TIN CHUNG */}
            <View style={styles.infoBox}>
                <Text style={styles.infoBoxHeader}>📅 Kỳ thanh toán</Text>
                <Text style={styles.infoBoxPeriodValue}>{formatPeriod(periodKey)}</Text>
                <View style={styles.divider} />
                <View style={styles.totalRow}>
                    <Text style={styles.infoBoxTotalLabel}>TỔNG TIỀN CẦN THANH TOÁN:</Text>
                    <Text style={styles.infoBoxTotalValue}>{totalAmount.toLocaleString()} đ</Text>
                </View>
            </View>

            
            {/* BẢNG TỔNG HỢP THÀNH TIỀN THEO SẢN PHẨM */}
            <View style={styles.summaryTable}>
                <Text style={styles.summaryHeader}>💰 Bảng Tổng Hợp Sản Phẩm & Thành Tiền</Text>
                
                <View style={[styles.tableRow, styles.tableHeader]}>
                    <Text style={[styles.tableCell, styles.cellName]}>Sản phẩm</Text>
                    <Text style={[styles.tableCell, styles.cellQuantity]}>SL</Text>
                    <Text style={[styles.tableCell, styles.cellPrice]}>Đơn giá</Text>
                    <Text style={[styles.tableCell, styles.cellTotal]}>Thành tiền</Text>
                </View>

                {itemSummary.map(([name, data]) => (
                    <View key={name} style={styles.tableRow}>
                        <Text style={[styles.tableCell, styles.cellName, {fontWeight: '500'}]}>{name}</Text>
                        <Text style={[styles.tableCell, styles.cellQuantity, {color: '#078d49'}]}>{data.quantity}</Text>
                        <Text style={[styles.tableCell, styles.cellPrice]}>{data.price.toLocaleString()} đ</Text>
                        <Text style={[styles.tableCell, styles.cellTotal, {fontWeight: 'bold', color: '#d9534f'}]}>{data.total.toLocaleString()} đ</Text>
                    </View>
                ))}

                <View style={[styles.tableRow, styles.tableFooter]}>
                    <Text style={[styles.tableCell, styles.cellName, {fontWeight: 'bold', textAlign: 'right', fontSize: 16}]}>
                        TỔNG CỘNG:
                    </Text>
                    <Text style={[styles.tableCell, styles.cellTotal, {fontWeight: 'bold', fontSize: 18, color: '#d9534f'}]}>
                        {totalAmount.toLocaleString()} đ
                    </Text>
                </View>
            </View>
            {/* KẾT THÚC BẢNG TỔNG HỢP */}


            {/* BẢNG CHI TIẾT SỐ LƯỢNG GIAO HÀNG THEO NGÀY */}
            <View style={[styles.summaryTable, {marginTop: 20}]}> 
                <Text style={styles.summaryHeader}>📊 Chi Tiết Số Lượng Giao Hàng Theo Ngày</Text>
                
                <View style={[styles.dailyTableRow, styles.dailyTableHeader]}>
                    <Text style={[styles.dailyTableCell, styles.dailyCellDay]}>Ngày</Text>
                    <Text style={[styles.dailyTableCell, styles.dailyCellAmount]}>Bao To</Text>
                    <Text style={[styles.dailyTableCell, styles.dailyCellAmount]}>Số lượng</Text>
                    <Text style={[styles.dailyTableCell, styles.dailyCellAmount]}>Đá xay</Text>
                </View>

                {sortedOrders.map((order, index) => (
                    <View key={order.id} style={styles.dailyTableRow}>
                        <Text style={[styles.dailyTableCell, styles.dailyCellDay, {fontWeight: '600'}]}>{formatDayAndMonth(order.deliveryDate)}</Text>
                        <Text style={styles.dailyTableCell}>{summary[index].baoTo}</Text>
                        <Text style={styles.dailyTableCell}>{summary[index].soLuong}</Text>
                        <Text style={styles.dailyTableCell}>{summary[index].daXay}</Text>
                    </View>
                ))}

                <View style={[styles.dailyTableRow, styles.dailyTableFooter]}>
                    <Text style={[styles.dailyTableCell, styles.dailyCellDay, {fontWeight: 'bold', fontSize: 15}]}>TỔNG CỘNG</Text>
                    <Text style={[styles.dailyTableCell, {fontWeight: 'bold', fontSize: 15}]}>{totalBaoTo}</Text>
                    <Text style={[styles.dailyTableCell, {fontWeight: 'bold', fontSize: 15}]}>{totalSoLuong}</Text>
                    <Text style={[styles.dailyTableCell, {fontWeight: 'bold', fontSize: 15}]}>{totalDaXay}</Text>
                </View>
            </View>
            {/* KẾT THÚC BẢNG NGÀY */}
            
            <View style={{height: 50}} /> 
        </ScrollView>
    );
};

export default InvoiceDetailView;

// ==============================================================================
// STYLES 
// ==============================================================================
const styles = StyleSheet.create({
    // Styles cho InvoiceDetailView (ĐÃ CẬP NHẬT)
    detailContainer: {
        flex: 1,
        padding: 16,
        backgroundColor: '#f0f2f5',
    },
    headerBackContainer: { 
        marginLeft: 10, 
        flexDirection: 'row', 
        alignItems: 'center'
    },
    headerBackText: {
        color: '#007aff', 
        fontSize: 16, 
        marginLeft: 2
    },
    detailTitle: {
        fontSize: 24, 
        fontWeight: '900', 
        marginBottom: 20,
        color: '#007aff',
        textAlign: 'center',
    },
    infoBox: {
        backgroundColor: 'white',
        padding: 18,
        borderRadius: 12, 
        marginBottom: 20,
        borderLeftWidth: 6,
        borderLeftColor: '#078d49',
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 5,
    },
    infoBoxHeader: {
        fontSize: 15,
        fontWeight: '600',
        color: '#555',
        marginBottom: 5,
    },
    infoBoxPeriodValue: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 10,
    },
    divider: {
        height: 1,
        backgroundColor: '#eee',
        marginVertical: 10,
    },
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    infoBoxTotalLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#444',
    },
    infoBoxTotalValue: {
        fontWeight: 'bold', 
        color: '#d9534f', 
        fontSize: 20, 
    },
    summaryTable: {
        marginTop: 10,
        backgroundColor: 'white',
        borderRadius: 12,
        overflow: 'hidden', 
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 4,
        elevation: 5,
        borderWidth: 1, 
        borderColor: '#e0e0e0',
    },
    summaryHeader: {
        fontSize: 16,
        fontWeight: 'bold',
        padding: 12,
        backgroundColor: '#f0faff', 
        color: '#007aff',
        borderBottomWidth: 1,
        borderColor: '#d0e0ff',
    },
    tableRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderColor: '#f5f5f5',
        paddingVertical: 12,
        alignItems: 'center',
    },
    tableHeader: {
        backgroundColor: '#e6f7ff', 
        paddingVertical: 10,
        fontWeight: 'bold',
        borderBottomWidth: 2,
        borderColor: '#007aff',
    },
    tableCell: {
        paddingHorizontal: 5,
        textAlign: 'center',
        fontSize: 13,
        color: '#333',
    },
    cellName: {
        flex: 3,
        textAlign: 'left',
        paddingLeft: 10,
        fontWeight: '500',
    },
    cellQuantity: {
        flex: 1,
        color: '#078d49',
        fontWeight: 'bold',
    },
    cellPrice: {
        flex: 2,
        color: '#555',
        textAlign: 'right',
    },
    cellTotal: {
        flex: 2.5,
        textAlign: 'right',
        paddingRight: 10,
    },
    tableFooter: {
        backgroundColor: '#fff7e6', 
        borderTopWidth: 2,
        borderTopColor: '#ffc107', 
    },
    
    // Daily Table Styles 
    dailyTableRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderColor: '#f5f5f5',
        paddingVertical: 10,
        alignItems: 'center',
    },
    dailyTableHeader: {
        backgroundColor: '#f5f5f5',
        paddingVertical: 10,
        fontWeight: 'bold',
    },
    dailyTableCell: {
        flex: 1,
        textAlign: 'center',
        fontSize: 14,
        color: '#333',
    },
    dailyCellDay: {
        flex: 1.5,
        textAlign: 'left',
        paddingLeft: 10,
        fontWeight: '600',
        color: '#007aff',
    },
    dailyCellAmount: {
        flex: 1,
        textAlign: 'center',
    },
    dailyTableFooter: {
        backgroundColor: '#e6ffed', 
        borderTopWidth: 2,
        borderTopColor: '#078d49',
    },
});