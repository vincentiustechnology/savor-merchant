import React, { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useFonts, Poppins_400Regular, Poppins_600SemiBold, Poppins_700Bold } from '@expo-google-fonts/poppins';
import { StoreProvider, useStore } from './src/store';
import { setUnauthorizedHandler } from './src/api';
import { C, F } from './src/theme';
import { ToastHost } from './src/ui';
import { ResultScreen } from './src/screens/Result';
import { Splash, Login, Register, RegisterDone, Docs, VerifyStatus, Forgot, Otp, NewPass, ServerScreen, ConsentScreen } from './src/screens/Auth';
import { Home, Notifications } from './src/screens/Home';
import { MenuList, MenuForm, Restock } from './src/screens/Menu';
import { OrdersList, OrderDetail, CancelReason, CancelConfirm, VerifyCode, NoShow } from './src/screens/Orders';
import { WalletHome, Withdraw, WithdrawConfirm, WithdrawStatus, WithdrawHistory, Bank } from './src/screens/Wallet';
import { ShopHome, EditShop, Hours } from './src/screens/Shop';
import { Help, Terms, Privacy, PrivacyData, Offline } from './src/screens/Misc';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const navRef = createNavigationContainerRef<any>();
const ICON: Record<string, [any, any]> = { Beranda: ['home', 'home-outline'], Menu: ['restaurant', 'restaurant-outline'], Pesanan: ['receipt', 'receipt-outline'], Saldo: ['wallet', 'wallet-outline'], Toko: ['storefront', 'storefront-outline'] };

function MainTabs() {
  const { pending } = useStore();
  return (
    <Tab.Navigator screenOptions={({ route }) => ({
      headerShown: false, tabBarActiveTintColor: C.primary, tabBarInactiveTintColor: C.muted, tabBarLabelStyle: { fontFamily: F.s, fontSize: 11 },
      tabBarIcon: ({ focused, color, size }) => <Ionicons name={ICON[route.name][focused ? 0 : 1]} size={size} color={color} />,
    })}>
      <Tab.Screen name="Beranda" component={Home} />
      <Tab.Screen name="Menu" component={MenuList} />
      <Tab.Screen name="Pesanan" component={OrdersList} options={{ tabBarBadge: pending || undefined }} />
      <Tab.Screen name="Saldo" component={WalletHome} />
      <Tab.Screen name="Toko" component={ShopHome} />
    </Tab.Navigator>
  );
}

function Root() {
  const { logout, showToast } = useStore();
  useEffect(() => {
    setUnauthorizedHandler(() => { logout().then(() => { showToast('Sesi berakhir', 'Silakan masuk lagi.', 'warn'); if (navRef.isReady()) navRef.reset({ index: 0, routes: [{ name: 'Login' }] }); }); });
  }, []);
  return (
    <NavigationContainer ref={navRef}>
      <StatusBar style="dark" />
      <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName="Splash">
        <Stack.Screen name="Splash" component={Splash} />
        <Stack.Screen name="Login" component={Login} />
        <Stack.Screen name="Register" component={Register} />
        <Stack.Screen name="RegisterDone" component={RegisterDone} />
        <Stack.Screen name="Docs" component={Docs} />
        <Stack.Screen name="Verify" component={VerifyStatus} />
        <Stack.Screen name="Forgot" component={Forgot} />
        <Stack.Screen name="Otp" component={Otp} />
        <Stack.Screen name="NewPass" component={NewPass} />
        <Stack.Screen name="Server" component={ServerScreen} />
        <Stack.Screen name="Result" component={ResultScreen} />
        <Stack.Screen name="Main" component={MainTabs} />
        <Stack.Screen name="Notifications" component={Notifications} />
        <Stack.Screen name="MenuForm" component={MenuForm} />
        <Stack.Screen name="Restock" component={Restock} />
        <Stack.Screen name="OrderDetail" component={OrderDetail} />
        <Stack.Screen name="CancelReason" component={CancelReason} />
        <Stack.Screen name="CancelConfirm" component={CancelConfirm} />
        <Stack.Screen name="VerifyCode" component={VerifyCode} />
        <Stack.Screen name="NoShow" component={NoShow} />
        <Stack.Screen name="Withdraw" component={Withdraw} />
        <Stack.Screen name="WithdrawConfirm" component={WithdrawConfirm} />
        <Stack.Screen name="WithdrawStatus" component={WithdrawStatus} />
        <Stack.Screen name="WithdrawHistory" component={WithdrawHistory} />
        <Stack.Screen name="Bank" component={Bank} />
        <Stack.Screen name="EditShop" component={EditShop} />
        <Stack.Screen name="Hours" component={Hours} />
        <Stack.Screen name="Help" component={Help} />
        <Stack.Screen name="Terms" component={Terms} />
        <Stack.Screen name="Privacy" component={Privacy} />
        <Stack.Screen name="PrivacyData" component={PrivacyData} />
        <Stack.Screen name="Consent" component={ConsentScreen} />
        <Stack.Screen name="Offline" component={Offline} />
      </Stack.Navigator>
      <ToastHost />
    </NavigationContainer>
  );
}

export default function App() {
  const [ok] = useFonts({ Poppins_400Regular, Poppins_600SemiBold, Poppins_700Bold });
  if (!ok) return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg }}><ActivityIndicator color={C.primary} /></View>;
  return <SafeAreaProvider><StoreProvider><Root /></StoreProvider></SafeAreaProvider>;
}
