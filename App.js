import React, { useContext } from "react";
import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { AuthProvider, AuthContext } from "./src/contexts/AuthContext";

import AdminCustomerInvoiceDetailScreen from "./src/screens/AdminCustomerInvoiceDetailScreen"
import LoginScreen from "./src/screens/LoginScreen";
import RegisterScreen from "./src/screens/RegisterScreen";
import HomeScreen from "./src/screens/HomeScreen";
import AdminCustomerInvoiceScreen from "./src/screens/AdminCustomerInvoiceScreen";
import FactoryScreen from "./src/screens/FactoryScreen";
import ManageCustomersScreen from "./src/screens/ManageCustomersScreen";
import ManageProductsScreen from "./src/screens/ManageProductsScreen";
import ManageEmployeesScreen from "./src/screens/ManageEmployeesScreen";
import ManageOrdersScreen from "./src/screens/ManageOrdersScreen";
import ManageInvoicesScreen from "./src/screens/ManageInvoicesScreen";
import ManageDeliveriesScreen from "./src/screens/ManageDeliveriesScreen";
import ChangePasswordScreen from "./src/screens/ChangePasswordScreen";
import QuickOrderScreen from "./src/screens/QuickOrderScreen";

// 🔹 Các màn hình cho khách hàng
import ProfileScreen from "./src/screens/ProfileScreen";
import ProductListScreen from "./src/screens/ProductListScreen";
import OrderScreen from "./src/screens/OrderScreen";
import EditOrderScreen from "./src/screens/EditOrderScreen";
import PaymentStatusScreen from "./src/screens/PaymentStatusScreen";
import CustomerTabs from "./src/navigation/CustomerTabs";
import OrderDetailScreen from "./src/screens/OrderDetailScreen";
import OrdersListScreen from "./src/screens/OrdersListScreen";


const Stack = createNativeStackNavigator();

// 🎨 Giao diện theme xanh ngọc
const appTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: "#E6FFFA",
    primary: "#009688",
    text: "#003B36",
    card: "#FFFFFF",
    border: "#B2DFDB",
  },
};

function AppNavigator() {
  const { user } = useContext(AuthContext);

  return (
    <NavigationContainer theme={appTheme}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: "#009688" },
          headerTintColor: "#fff",
          headerTitleStyle: { fontWeight: "700" },
          animation: "slide_from_right",
        }}
      >
        {/* 🔹 Nếu chưa đăng nhập */}
        {!user ? (
          <>
            <Stack.Screen
              name="Login"
              component={LoginScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="Register"
              component={RegisterScreen}
              options={{ headerShown: false }}
            />
          </>
        ) : user.role === "manager" ? (
          // 🔹 Giao diện dành cho Quản lý
          <>
            <Stack.Screen
              name="Factory"
              component={FactoryScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="ManageCustomers"
              component={ManageCustomersScreen}
              options={{ title: "👥 Khách hàng" }}
            />
            <Stack.Screen
              name="ManageProducts"
              component={ManageProductsScreen}
              options={{ title: "📦 Quản lý Sản phẩm" }}
            />
            <Stack.Screen
              name="ManageEmployees"
              component={ManageEmployeesScreen}
              options={{ title: "👷 Quản lý Nhân viên" }}
            />
            <Stack.Screen
              name="AdminCustomerInvoice"
              component={AdminCustomerInvoiceScreen}
              options={{ title: "Chi tiết hóa đơn" }}
            />
                        <Stack.Screen
              name="AdminCustomerInvoiceDetail"
              component={AdminCustomerInvoiceDetailScreen}
              options={{ title: "Chi tiết hóa đơn" }}
            />
                        <Stack.Screen
              name="ManageOrders"
              component={ManageOrdersScreen}
              options={{ title: "Quản lý đơn hàng" }}
            />
            <Stack.Screen
              name="ManageInvoices"
              component={ManageInvoicesScreen}
              options={{ title: "Quản lý hóa đơn" }}
            />
            <Stack.Screen
              name="ManageDeliveries"
              component={ManageDeliveriesScreen}
              options={{ title: "Quản lý giao hàng" }}
            />
            <Stack.Screen
              name="QuickOrders"
              component={QuickOrderScreen}
              options={{ title: "🛒 Đặt Đơn Nhanh" }}
            />
          </>
        ) : (
          // 🔹 Giao diện dành cho Khách hàng
  <>
    <Stack.Screen
      name="CustomerTabs"
      component={CustomerTabs}
      options={{ headerShown: false }}
    />
      <Stack.Screen
    name="About"
    component={require("./src/screens/AboutScreen").default}
    options={{ title: "Giới thiệu" }}
  />
  <Stack.Screen
    name="ProductList"
    component={require("./src/screens/ProductListScreen").default}
    options={{ title: "🛍️ Sản phẩm" }}
  />
  <Stack.Screen
    name="Contact"
    component={require("./src/screens/ContactScreen").default}
    options={{ title: "📞 Thông tin liên hệ" }}
  />
  <Stack.Screen
  name="OrdersListScreen"
  component={OrdersListScreen}
  options={{ title: "Đơn hàng" }}
/>
<Stack.Screen
  name="OrderDetailScreen"
  component={OrderDetailScreen}
  options={{ title: "Chi tiết đơn" }}
/>
<Stack.Screen
  name="EditOrderScreen"
  component={EditOrderScreen}
  options={{ title: "Chỉnh sửa đơn hàng" }}
/>
    <Stack.Screen
  name="ChangePassword"
  component={ChangePasswordScreen}
  options={{ title: "🔒 Đổi mật khẩu" }}
/>
    <Stack.Screen name="Order" component={OrderScreen} options={{ title: "🛒 Đặt hàng" }} />
  </>   )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppNavigator />
    </AuthProvider>
  );
}
