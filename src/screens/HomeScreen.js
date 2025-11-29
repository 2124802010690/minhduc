// 🏠 HomeScreen.js
import React, { useContext } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { AuthContext } from "../contexts/AuthContext";

export default function HomeScreen() {
  const { user } = useContext(AuthContext);
  const navigation = useNavigation();

  return (
    <ScrollView style={styles.container}>
      {/* 🌊 Banner */}
      <Image
        source={require("../../assets/image/banner1.jpg")}
        style={styles.banner}
      />

      {/* 🔘 Ba nút chức năng */}
      <View style={styles.actionRow}>
        <TouchableOpacity
          style={styles.actionItem}
          onPress={() => navigation.navigate("About")}
        >
          <Ionicons
            name="information-circle-outline"
            size={28}
            color="#009688"
          />
          <Text style={styles.actionText}>Giới thiệu</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionItem}
          onPress={() => navigation.navigate("ProductList")}
        >
          <Ionicons name="bag-outline" size={28} color="#009688" />
          <Text style={styles.actionText}>Sản phẩm</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionItem}
          onPress={() => navigation.navigate("Contact")}
        >
          <Ionicons name="call-outline" size={28} color="#009688" />
          <Text style={styles.actionText}>Liên hệ</Text>
        </TouchableOpacity>
      </View>

      {/* 💧 Giới thiệu */}
      <View style={styles.section}>
        <View style={styles.headerRow}>
  <Image
    source={require("../../assets/image/logo.png")}
    style={styles.logo}
  />
  <Text style={styles.sectionTitle}>Nước Đá Minh Đức</Text>
</View>
        <Text style={styles.sectionText}>
            Nước Đá Minh Đức – chuyên cung cấp đá sạch, đá viên, đá xay, đá bi cho nhà hàng, công ty và đại lý.  
          Sản xuất bằng công nghệ hiện đại, đạt chuẩn vệ sinh an toàn thực phẩm.  
          Cam kết đá sạch – giao nhanh – giá tốt nhất!
        </Text>

        <Image
          source={require("../../assets/image/banner2.jpg")}
          style={styles.sectionImage}
        />
      </View>

      {/* 🧊 Sản phẩm tiêu biểu */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🧊 Sản phẩm tiêu biểu</Text>
        <View style={styles.productRow}>
          <View style={styles.productCard}>
            <Image
              source={require("../../assets/image/baoto.png")}
              style={styles.productImage}
            />
            <Text style={styles.productName}>Đá viên tinh khiết</Text>
          </View>

          <View style={styles.productCard}>
            <Image
              source={require("../../assets/image/daxay.png")}
              style={styles.productImage}
            />
            <Text style={styles.productName}>Đá xay</Text>
          </View>

          <View style={styles.productCard}>
            <Image
              source={require("../../assets/image/tuibong.png")}
              style={styles.productImage}
            />
            <Text style={styles.productName}>Túi bóng</Text>
          </View>
        </View>
      </View>

      {/* 🚚 Dịch vụ nổi bật */}
      <View style={styles.serviceSection}>
        <Text style={styles.sectionTitle}>🚚 Dịch vụ nổi bật</Text>
        <View style={styles.serviceItem}>
          <Ionicons name="timer-outline" size={26} color="#009688" />
          <Text style={styles.serviceText}>Giao hàng nhanh</Text>
        </View>
        <View style={styles.serviceItem}>
          <Ionicons name="water-outline" size={26} color="#009688" />
          <Text style={styles.serviceText}>Đá sạch - tinh khiết 100%</Text>
        </View>
        <View style={styles.serviceItem}>
          <Ionicons name="cash-outline" size={26} color="#009688" />
          <Text style={styles.serviceText}>Thanh toán linh hoạt - tiện lợi</Text>
        </View>
      </View>

      {/* 🏪 Thông tin liên hệ */}
      <View style={styles.footer}>
        <Text style={styles.footerTitle}>CÔNG TY TNHH NƯỚC ĐÁ MINH ĐỨC</Text>
        <Text style={styles.footerText}>
          📍 Số 376A/1, đường An Phú 25, Phường An Phú, TP.HCM
        </Text>
        <Text style={styles.footerText}>📞 Hotline: 0933 629 759</Text>
        <Text style={styles.footerText}>🕒 Giao hàng: 0:00 - 24:00 mỗi ngày</Text>

      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F7FFF9" },
  banner: {
    width: "100%",
    height: 200,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    backgroundColor: "#fff",
    marginTop: -30,
    marginHorizontal: 16,
    borderRadius: 16,
    elevation: 3,
    paddingVertical: 14,
  },
  actionItem: { alignItems: "center" },
  actionText: { fontSize: 13, color: "#333", marginTop: 4 },

  section: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 20,
    elevation: 2,
  },
  headerRow: {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "center",
  marginTop: 20,
  marginBottom: 10,
},
logo: {
  width: 120,
  height:60,
  marginRight: 8,
  marginLeft: -50,
  borderRadius: 8,
},
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#009688",
    marginBottom: 8,
  },
  sectionText: {
    fontSize: 14,
    color: "#444",
    textAlign: "justify",
    lineHeight: 20,
  },
  sectionImage: {
    width: "100%",
    height: 160,
    borderRadius: 10,
    marginTop: 10,
  },

  productRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
  },
  productCard: {
    flex: 1,
    alignItems: "center",
    marginHorizontal: 4,
  },
  productImage: {
    width: 90,
    height: 90,
    borderRadius: 10,
  },
  productName: {
    marginTop: 6,
    fontSize: 13,
    color: "#333",
    textAlign: "center",
  },

  serviceSection: {
    backgroundColor: "#E0F7FA",
    margin: 16,
    borderRadius: 12,
    padding: 14,
  },
  serviceItem: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 5,
  },
  serviceText: { marginLeft: 10, fontSize: 14, color: "#333" },

  footer: {
    backgroundColor: "#004D40",
    paddingVertical: 18,
    alignItems: "center",
  },
  footerTitle: { fontSize: 15, fontWeight: "700", color: "#fff" },
  footerText: { fontSize: 13, color: "#E0F2F1", marginTop: 3 },

});
