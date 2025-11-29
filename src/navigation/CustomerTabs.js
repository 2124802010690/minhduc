import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";

// import các màn hình
import HomeScreen from "../screens/HomeScreen";
import OrdersListScreen from "../screens/OrdersListScreen"; 
import OrderScreen from "../screens/OrderScreen"; // dùng lại màn hình hiển thị sản phẩm
import ProfileScreen from "../screens/ProfileScreen";
import InvoiceScreen from "../screens/InvoiceScreen";
import NotificationScreen from "../screens/NotificationScreen"; // có thể là màn hình rỗng trước

const Tab = createBottomTabNavigator();

export default function CustomerTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
       
        tabBarActiveTintColor: "#009688",
        tabBarInactiveTintColor: "gray",
        tabBarStyle: { backgroundColor: "#fff", height: 60, paddingBottom: 8 },
        tabBarIcon: ({ color }) => {
          let iconName;

          if (route.name === "Home") iconName = "home-outline";
          else if (route.name === "Order") iconName = "cart-outline"; // 🛒 đổi icon phù hợp
          else if (route.name === "OrdersList") iconName = "cube-outline"; // 🛒 đổi icon phù hợp
          else if (route.name === "Invoices") iconName = "receipt-outline";
          else if (route.name === "Notifications") iconName = "notifications-outline";
          else if (route.name === "Profile") iconName = "person-outline";

          return <Ionicons name={iconName} size={24} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{ title: "Trang chủ" , headerShown: false}}
      />
      <Tab.Screen
        name="Order" // 🟢 đổi từ Products -> Order
        component={OrderScreen} // vẫn dùng màn ProductListScreen để hiển thị danh sách
        options={{ title: "Đặt hàng" , headerShown: false}} // hiển thị trên thanh tab
      />     
       <Tab.Screen
        name="OrdersList" // 🟢 đổi từ Products -> Order
        component={OrdersListScreen} // vẫn dùng màn ProductListScreen để hiển thị danh sách
        options={{ title: "Đơn hàng", headerShown: false }} // hiển thị trên thanh tab
      />
      
      <Tab.Screen
        name="Invoices"
        component={InvoiceScreen}
        options={{ title: "Hóa đơn" }}
      />
      <Tab.Screen
        name="Notifications"
        component={NotificationScreen}
        options={{ title: "Thông báo", headerShown: false }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: "Cá nhân", headerShown: false }}
      />
    </Tab.Navigator>
  );
}
