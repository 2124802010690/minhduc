import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  Image,
  ScrollView,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

const BRAND_PRIMARY = "#1ABC9C";
const BRAND_ACCENT = "#16A085";
const CARD_BG = "#FFFFFF";
const BACKGROUND_LIGHT = "#E6FFFA";
const TEXT_GRAY = "#555";

export default function ContactScreen() {
  const phone = "0933629759";
  const email = "nuocdaminhduc@gmail.com";
  const mapUrl =
    "https://www.google.com/maps?q=Số+376A/1,+đường+An+Phú+25,+Khu+phố+1A,+Phường+An+Phú,+Thành+phố+Hồ+Chí+Minh";

  const handleOpenLink = async (url, fallbackMessage) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert("Không thể mở liên kết", fallbackMessage);
      }
    } catch (err) {
      console.error("Không thể mở liên kết:", err);
      Alert.alert("Lỗi", fallbackMessage);
    }
  };

  const InfoItem = ({ iconName, title, value, color, onPress }) => (
    <TouchableOpacity
      style={styles.infoItem}
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={[styles.iconCircle, { backgroundColor: color }]}>
        <Ionicons name={iconName} size={20} color={CARD_BG} />
      </View>
      <View style={styles.infoContent}>
        <Text style={styles.infoTitle}>{title}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
      {onPress && (
        <Ionicons name="chevron-forward-outline" size={22} color={BRAND_ACCENT} />
      )}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Logo công ty */}
        <View style={styles.logoContainer}>
          <Image
            source={require("../../assets/image/logo.png")}
            style={styles.logo}
          />
        </View>

        {/* Card thông tin */}
        <View style={styles.card}>
          <Text style={styles.title}>CÔNG TY TNHH SX - TM</Text>
          <Text style={styles.subtitle}>NƯỚC ĐÁ MINH ĐỨC</Text>

          <View style={styles.infoGroup}>
            <InfoItem
              iconName="location-outline"
              title="Địa chỉ"
              value="Số 376A/1, đường An Phú 25, Khu phố 1A, Phường An Phú, Thành phố Hồ Chí Minh"
              color="#3498DB"
              onPress={() =>
                handleOpenLink(mapUrl, "Không thể mở Google Maps trên thiết bị này.")
              }
            />
            <InfoItem
              iconName="call-outline"
              title="Hotline"
              value={phone}
              color={BRAND_PRIMARY}
              onPress={() =>
                handleOpenLink(`tel:${phone}`, "Không thể gọi điện trên thiết bị này.")
              }
            />
            <InfoItem
              iconName="mail-outline"
              title="Email"
              value={email}
              color="#E74C3C"
              onPress={() =>
                handleOpenLink(
                  `mailto:${email}`,
                  "Không tìm thấy ứng dụng email để gửi thư."
                )
              }
            />
          </View>
        </View>

        {/* Bản đồ */}
        <TouchableOpacity
          style={styles.mapCard}
          onPress={() =>
            handleOpenLink(mapUrl, "Không thể mở bản đồ trên thiết bị này.")
          }
        >
<Image source={require("../../assets/image/map.png")} style={styles.mapImage} />

          <View style={styles.mapOverlay}>
            <Ionicons name="navigate-circle-outline" size={24} color="#fff" />
            <Text style={styles.mapText}>CHỈ DẪN ĐƯỜNG ĐI</Text>
          </View>
        </TouchableOpacity>

    </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: BACKGROUND_LIGHT,
  },
  scrollContent: {
    padding: 20,
    alignItems: "center",
  },
  logoContainer: {
    marginTop: 0,
    marginBottom: 10,
    alignItems: "center",
  },
  logo: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "#fff",
    resizeMode: "contain",
    elevation: 3,
  },
  card: {
    backgroundColor: CARD_BG,
    width: "100%",
    borderRadius: 18,
    padding: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  title: {
    fontSize: 15,
    fontWeight: "500",
    color: TEXT_GRAY,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 21,
    fontWeight: "800",
    color: BRAND_ACCENT,
    textAlign: "center",
    marginBottom: 10,
  },
  infoGroup: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: BACKGROUND_LIGHT,
  },
  infoItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: BACKGROUND_LIGHT,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 12,
    color: TEXT_GRAY,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: "600",
    color: "#333",
  },
  mapCard: {
    width: "100%",
    borderRadius: 15,
    overflow: "hidden",
    marginTop: 10,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
  },
  mapImage: {
    width: "100%",
    height: 180,
  },
  mapOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(22, 160, 133, 0.85)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
  },
  mapText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
    marginLeft: 10,
  },
  footerText: {
    marginTop: 20,
    color: "#777",
    fontSize: 12,
    textAlign: "center",
  },
});
