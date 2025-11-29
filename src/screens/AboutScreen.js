import React from "react";
import { View, Text, StyleSheet, Image, ScrollView } from "react-native";

export default function AboutScreen() {
  return (
    <ScrollView style={styles.container}>
      {/* Ảnh banner công ty */}
      <Image
        source={require("../../assets/image/banner1.jpg")}
        style={styles.banner}
      />

      {/* Tên công ty */}
      <Text style={styles.title}>CÔNG TY TNHH NƯỚC ĐÁ MINH ĐỨC</Text>

      {/* Giới thiệu tổng quan */}
      <Text style={styles.text}>
        CÔNG TY TNHH NƯỚC ĐÁ MINH ĐỨC là doanh nghiệp chuyên sản xuất và phân
        phối nước đá, hơi nước, nước nóng và các thiết bị điều hoà không khí tại
        Bình Dương. Công ty được thành lập vào ngày{" "}
        <Text style={styles.bold}>16/11/2023</Text> với mã số thuế{" "}
        <Text style={styles.bold}>3703170025</Text>.
      </Text>

      {/* Địa chỉ & liên hệ */}
      <Text style={styles.text}>
        <Text style={styles.bold}>Địa chỉ:</Text> Số 376A/1, đường An Phú 25,
        Khu phố 1A, Phường An Phú, Thành phố Thuận An, Tỉnh Bình Dương, Việt
        Nam.
      </Text>
      <Text style={styles.text}>
        <Text style={styles.bold}>Điện thoại:</Text> 0933 629 759
      </Text>

      {/* Giới thiệu chi tiết */}
      <Text style={styles.text}>
        CÔNG TY TNHH NƯỚC ĐÁ MINH ĐỨC chuyên cung cấp các loại nước đá với độ
        ẩm thích hợp, nguồn gốc rõ ràng và được sản xuất bằng công nghệ hiện
        đại. Tất cả các nguyên liệu và quy trình sản xuất đều được kiểm tra kỹ
        lưỡng để đảm bảo chất lượng sản phẩm tốt nhất đến tay khách hàng.
      </Text>

      <Text style={styles.text}>
        Với nhiều năm kinh nghiệm, công ty đã xây dựng hệ thống phân phối nước
        đá rộng khắp và trở thành một trong những đơn vị uy tín hàng đầu trong
        lĩnh vực sản xuất nước đá tại Việt Nam.
      </Text>

      {/* Sứ mệnh */}
      <Text style={styles.subtitle}>🎯 Sứ mệnh</Text>
      <Text style={styles.text}>
        Cung cấp các sản phẩm nước đá hữu cơ, an toàn và các dịch vụ tốt nhất
        cho khách hàng. CÔNG TY TNHH NƯỚC ĐÁ MINH ĐỨC luôn nỗ lực hết mình để
        mang đến trải nghiệm tốt nhất, đáp ứng mọi nhu cầu của khách hàng.
      </Text>

      {/* Đội ngũ */}
      <Text style={styles.subtitle}>👷‍♂️ Đội ngũ chuyên nghiệp</Text>
      <Text style={styles.text}>
        Đội ngũ nhân viên của công ty luôn làm việc với tinh thần trách nhiệm
        cao, tận tâm, và chuyên nghiệp, đảm bảo mỗi sản phẩm và dịch vụ đều đạt
        chất lượng cao nhất.
      </Text>

      {/* Footer */}
      <Text style={styles.footer}>Phiên bản ứng dụng: 1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#E6FFFA", padding: 16 },
  banner: {
    width: "100%",
    height: 200,
    borderRadius: 12,
    marginBottom: 20,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#00796B",
    textAlign: "center",
    marginBottom: 15,
  },
  subtitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#009688",
    marginTop: 15,
    marginBottom: 5,
  },
  text: {
    fontSize: 15,
    color: "#333",
    lineHeight: 22,
    marginBottom: 10,
    textAlign: "justify",
  },
  bold: { fontWeight: "600", color: "#000" },
  footer: {
    textAlign: "center",
    marginTop: 20,
    fontSize: 13,
    color: "#777",
  },
});
