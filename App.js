import React, { useState, useEffect } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { Image as ExpoImage } from "expo-image";
import { NavigationContainer } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { initializeApp } from "firebase/app";
import { ApolloProvider } from "@apollo/client";
import AsyncStorage from "@react-native-async-storage/async-storage";
import client from "./config/apollo";

import HomeScreen from "./screens/HomeScreen";
import HistorialStudio from "./screens/HistorialStudio";
import AnalisisClinicos from "./screens/Products/AnalisisClinicos";
import Cardiologia from "./screens/Products/Cardiologia";
import Colonscopia from "./screens/Products/Colposcopia";
import Densitometria from "./screens/Products/Densitometria";
import GastroEnter from "./screens/Products/GastroEnter";
import Mastogra from "./screens/Products/Mastogra";
import Neurofisiologia from "./screens/Products/Neurofisiologia";
import RayosX from "./screens/Products/RayosX";
import RayosxContrastados from "./screens/Products/RayosxContrastados";
import ResonanciaMagnetica from "./screens/Products/ResonanciaMagnetica";
import TomogrMultic from "./screens/Products/TomogrMultic";
import ProfileScreen from "./screens/ProfileScreen";
import Settings from "./screens/Settings";
import CrearCuenta from "./screens/CrearCuenta";
import DatosPer from "./screens/DatosPer";
import TiendaScreen from "./screens/TiendaScreen";
import UltrasonConDop from "./screens/Products/UltrasonConDop";
import { Ionicons } from "@expo/vector-icons";
import AllProducts from "./screens/Products/AllProducts";
import PromoDesc from "./screens/PromoDesc";
import RestablecerContra from "./screens/RestablecerContra";
import SucursalesScreen from "./screens/SucursalesScreen";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import MriService from "./services/mriApi";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const firebaseConfig = {
  apiKey: "AIzaSyAiWGXT0nzkQepeXYBnAcBf7fJdaq99Neo",
  projectId: "mrimagen-medica",
  storageBucket: "imagenmedicamri.appspot.com",
  messagingSenderId: "16572583283",
  appId: "1:486875083714:android:607f5bd592524b2c905c5b",
};

const app = initializeApp(firebaseConfig);

const HomeStackNavigator = createStackNavigator();

function MyStack() {
  return (
    <ApolloProvider client={client}>
      <HomeStackNavigator.Navigator screenOptions={{ headerShown: false }}>
        <HomeStackNavigator.Screen
          name="InicioScreen"
          component={HomeScreen}
          options={{
            headerShown: false,
            headerBackTitleVisible: false,
            headerTitle: null,
          }}
        />

        <HomeStackNavigator.Screen
          name="HistorialStudio"
          component={HistorialStudio}
          options={{
            headerShown: false,
          }}
        />

        <HomeStackNavigator.Screen
          name="AnalisisClinicos"
          component={AnalisisClinicos}
          options={{
            headerShown: false,
          }}
        />

        <HomeStackNavigator.Screen
          name="Cardiologia"
          component={Cardiologia}
          options={{
            headerShown: false,
          }}
        />

        <HomeStackNavigator.Screen
          name="Colposcopia"
          component={Colonscopia}
          options={{
            headerShown: false,
          }}
        />

        <HomeStackNavigator.Screen
          name="Densitometria"
          component={Densitometria}
          options={{
            headerShown: false,
          }}
        />

        <HomeStackNavigator.Screen
          name="GastroEnter"
          component={GastroEnter}
          options={{
            headerShown: false,
          }}
        />

        <HomeStackNavigator.Screen
          name="Mastogra"
          component={Mastogra}
          options={{
            headerShown: false,
          }}
        />

        <HomeStackNavigator.Screen
          name="Neurofisiologia"
          component={Neurofisiologia}
          options={{
            headerShown: false,
          }}
        />

        <HomeStackNavigator.Screen
          name="RayosX"
          component={RayosX}
          options={{
            headerShown: false,
          }}
        />

        <HomeStackNavigator.Screen
          name="RayosxContrastados"
          component={RayosxContrastados}
          options={{
            headerShown: false,
          }}
        />

        <HomeStackNavigator.Screen
          name="RestablecerContra"
          component={RestablecerContra}
          options={{
            headerShown: false,
          }}
        />

        <HomeStackNavigator.Screen
          name="ResonanciaMagnetica"
          component={ResonanciaMagnetica}
          options={{
            headerShown: false,
          }}
        />

        <HomeStackNavigator.Screen
          name="TomogrMultic"
          component={TomogrMultic}
          options={{
            headerShown: false,
          }}
        />

        <HomeStackNavigator.Screen
          name="UltrasonConDop"
          component={UltrasonConDop}
          options={{
            headerShown: false,
          }}
        />

        <HomeStackNavigator.Screen
          name="PromoDesc"
          component={PromoDesc}
          options={{
            headerShown: false,
          }}
        />

        <HomeStackNavigator.Screen
          name="AllProducts"
          component={AllProducts}
          options={{
            headerShown: false,
          }}
        />

        <HomeStackNavigator.Screen
          name="CrearCuenta"
          component={CrearCuenta}
          options={{
            headerShown: false,
          }}
        />

        <HomeStackNavigator.Screen
          name="Datos Personales"
          component={DatosPer}
          options={{
            headerShown: false,
          }}
        />

        <HomeStackNavigator.Screen
          name="Sucursales"
          component={SucursalesScreen}
          options={{
            headerShown: false,
          }}
        />

        <HomeStackNavigator.Screen
          name="Perfil"
          component={ProfileScreen}
          options={{
            headerShown: false,
          }}
        />

        <HomeStackNavigator.Screen
          name="Configuracion"
          component={Settings}
          options={{
            headerShown: false,
          }}
        />
      </HomeStackNavigator.Navigator>
    </ApolloProvider>
  );
}

const CuentaStackNavigator = createStackNavigator();

function CuentaStack() {
  return (
    <ApolloProvider client={client}>
      <CuentaStackNavigator.Navigator screenOptions={{ headerShown: false }}>
        <CuentaStackNavigator.Screen name="CuentaMain" component={Settings} />
        <CuentaStackNavigator.Screen name="CrearCuenta" component={CrearCuenta} />
        <CuentaStackNavigator.Screen name="RestablecerContra" component={RestablecerContra} />
        <CuentaStackNavigator.Screen name="Perfil" component={ProfileScreen} />
        <CuentaStackNavigator.Screen name="Datos Personales" component={DatosPer} />
      </CuentaStackNavigator.Navigator>
    </ApolloProvider>
  );
}

const Tab = createBottomTabNavigator();

function App() {
  const [userToken, setUserToken] = useState(null);
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const splashTimer = setTimeout(() => {
      setShowSplash(false);
    }, 8030);
    return () => clearTimeout(splashTimer);
  }, []);

  useEffect(() => {
    registerForPushNotificationsAsync();
  }, [userToken]);

  useEffect(() => {
    const checkToken = async () => {
      try {
        const storedToken = await AsyncStorage.getItem("token");
        setUserToken(storedToken);
        MriService.setAuthToken(storedToken);
      } catch (err) {
        console.log("Error al consultar token de sesion:", err);
      }
    };
    checkToken();
    const interval = setInterval(checkToken, 2000);
    return () => clearInterval(interval);
  }, []);

  const registerForPushNotificationsAsync = async () => {
    try {
      if (Platform.OS === "android") {
        await Notifications.setNotificationChannelAsync("default", {
          name: "MRI Imagen Médica",
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: "#000684",
        });
      }
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;
      if (existingStatus !== "granted") {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }
      if (finalStatus !== "granted") {
        return;
      }
      const projectId =
        Constants?.expoConfig?.extra?.eas?.projectId ??
        Constants?.easConfig?.projectId ??
        "ad72bbf5-6dfb-4741-9d9e-5abed7df6917";
      const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
      console.log("Expo Push Token:", tokenData.data);
      // Asociar el Expo Push Token con el correo del paciente para notificaciones personalizadas (ej. citas)
      let userId = "dispositivo-mri";
      try {
        const rawProfile = await AsyncStorage.getItem("userProfile");
        if (rawProfile) {
          const prof = JSON.parse(rawProfile);
          if (prof?.email) userId = String(prof.email).trim().toLowerCase();
          else if (prof?.curp) userId = String(prof.curp).trim().toUpperCase();
        } else {
          const tokenSesion = await AsyncStorage.getItem("token");
          if (tokenSesion) userId = tokenSesion;
        }
      } catch (_) {}
      MriService.registrarExpoToken(userId, tokenData.data);
    } catch (err) {
      console.log("Notificaciones no configuradas en entorno local:", err.message);
    }
  };

  if (showSplash) {
    return (
      <View style={{ flex: 1, backgroundColor: "#fcfcfc", justifyContent: "center", alignItems: "center" }}>
        <ExpoImage
          source={require("./assets/Logo_MRI_Splash.gif")}
          style={{ width: "100%", height: "100%" }}
          contentFit="contain"
        />
      </View>
    );
  }

  return (
    <ApolloProvider client={client}>
      <NavigationContainer>
        <Tab.Navigator
          initialRouteName="Inicio"
          screenOptions={({ route }) => ({
            tabBarIcon: ({ focused, color, size }) => {
              let iconName;
              if (route.name === "Inicio") {
                iconName = focused ? "home" : "home-outline";
              } else if (route.name === "Servicios") {
                iconName = focused ? "grid" : "grid-outline";
              } else if (route.name === "Resultados") {
                iconName = focused ? "document-text" : "document-text-outline";
              } else if (route.name === "Sucursales") {
                iconName = focused ? "location" : "location-outline";
              } else if (route.name === "Cuenta") {
                iconName = focused ? "person-circle" : "person-circle-outline";
              }
              return <Ionicons name={iconName} size={22} color={color} />;
            },
            headerShown: false,
            tabBarActiveTintColor: "#000066",
            tabBarInactiveTintColor: "#64748B",
            tabBarStyle: {
              height: 58,
              paddingBottom: 6,
              paddingTop: 6,
              backgroundColor: "#FFFFFF",
              borderTopWidth: 1,
              borderTopColor: "#E2E8F0",
              elevation: 8,
            },
            tabBarLabelStyle: {
              fontSize: 11,
              fontWeight: "600",
            },
          })}
        >
          <Tab.Screen
            name="Inicio"
            component={MyStack}
            listeners={({ navigation }) => ({
              tabPress: (e) => {
                e.preventDefault();
                navigation.navigate("Inicio", { screen: "InicioScreen" });
              },
            })}
          />
          <Tab.Screen name="Servicios" component={AllProducts} />
          <Tab.Screen name="Resultados" component={HistorialStudio} />
          <Tab.Screen name="Sucursales" component={SucursalesScreen} />
          <Tab.Screen
            name="Cuenta"
            component={CuentaStack}
            options={{
              tabBarLabel: "Cuenta",
            }}
          />
        </Tab.Navigator>
      </NavigationContainer>
    </ApolloProvider>
  );
}

export default App;
