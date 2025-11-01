import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  ActivityIndicator,
} from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { NavigationContainer } from "@react-navigation/native";
import * as Location from "expo-location";
import MapView, { Marker } from "react-native-maps";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";

import { login, punchStartWork, getUserData } from "./services/api";

const Stack = createNativeStackNavigator();

/* ============================================================
   🔹 STORE (Auth)
============================================================ */
export const useAuthStore = create((set) => ({
  token: null,
  user: null,
  setToken: (token) => set({ token }),
  setUser: (user) => set({ user }),
  logout: async () => {
    try {
      await AsyncStorage.removeItem("auth_token");
      set({ token: null, user: null });
    } catch (error) {
      console.error("Erro ao fazer logout:", error);
    }
  },
}));

/* ============================================================
   🔹 COMPONENTE AUXILIAR
============================================================ */
function CustomButton({ title, onPress, type = "primary", loading = false }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={loading}
      style={[
        styles.button,
        type === "primary" && styles.buttonPrimary,
        type === "danger" && styles.buttonDanger,
      ]}
    >
      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <Text style={styles.buttonText}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

/* ============================================================
   🔹 LOGIN SCREEN
============================================================ */
function LoginScreen({ navigation }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const setToken = useAuthStore((s) => s.setToken);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Erro", "Preencha todos os campos!");
      return;
    }

    setLoading(true);
    try {
      const response = await login(email, password);

      if (response.access_token) {
        const token = response.access_token;
        setToken(token);
        await AsyncStorage.setItem("auth_token", token);

        const userData = await getUserData(token);
        useAuthStore.getState().setUser(userData);

        navigation.replace("HomeScreen");
      } else {
        Alert.alert("Erro", "Credenciais inválidas!");
      }
    } catch (error) {
      const message =
        error.response?.data?.error_description ||
        error.response?.data?.message ||
        "Falha ao realizar login. Tente novamente.";
      Alert.alert("Erro", message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <Text style={styles.titleHome}>Construção Civil</Text>
        <Text style={styles.subtitle}>Efetue seu login</Text>

        <TextInput
          placeholder="Digite seu e-mail"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          style={styles.input}
        />
        <TextInput
          placeholder="Digite sua senha"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          style={styles.input}
        />

        <CustomButton title="Entrar" onPress={handleLogin} loading={loading} />
      </ScrollView>
      <StatusBar style="auto" />
    </KeyboardAvoidingView>
  );
}

/* ============================================================
   🔹 HOME SCREEN
============================================================ */
function HomeScreen({ navigation }) {
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user); // pega o user da store

  const handleLogout = async () => {
    await logout();
    navigation.replace("LoginScreen");
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        Seja bem-vindo {"José Duarte"}
        {user?.user_metadata?.display_name || user?.email || ""}
      </Text>

      <CustomButton
        title="Bater Ponto"
        onPress={() => navigation.navigate("HitTheStop")}
      />

      <CustomButton title="Sair" type="danger" onPress={handleLogout} />
    </View>
  );
}

/* ============================================================
   🔹 HIT THE STOP SCREEN
============================================================ */
function HitTheStop({ navigation }) {
  const [location, setLocation] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);

  const handleRegisterPoint = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permissão negada", "Ative o acesso à localização.");
        return;
      }

      const loc = await Location.getCurrentPositionAsync({});
      setLocation(loc);
      setModalVisible(true);

      const time = new Date().toISOString();
      await punchStartWork(time);

      Alert.alert("Sucesso", "Ponto registrado com sucesso!");
    } catch (error) {
      console.log("❌ Erro ao registrar ponto:", error);
      Alert.alert("Erro", "Não foi possível registrar o ponto.");
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Batida de Ponto</Text>
      <CustomButton title="Registrar Ponto" onPress={handleRegisterPoint} />
      <CustomButton
        title="Voltar para Home"
        type="danger"
        onPress={() => navigation.goBack()}
      />
      t
    </View>
  );
}

/* ============================================================
   🔹 APP PRINCIPAL
============================================================ */
export default function App() {
  const [initialRoute, setInitialRoute] = useState(null);
  const setToken = useAuthStore((s) => s.setToken);

  useEffect(() => {
    const checkToken = async () => {
      const token = await AsyncStorage.getItem("auth_token");
      if (token) {
        setToken(token);
        setInitialRoute("HomeScreen");
      } else {
        setInitialRoute("LoginScreen");
      }
    };
    checkToken();
  }, []);

  if (!initialRoute) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName={initialRoute}
        screenOptions={{
          headerStyle: { backgroundColor: "blue" },
          headerTintColor: "#fff",
          headerTitleStyle: { fontWeight: "bold" },
        }}
      >
        <Stack.Screen
          name="LoginScreen"
          component={LoginScreen}
          options={{ title: "Login" }}
        />
        <Stack.Screen
          name="HomeScreen"
          component={HomeScreen}
          options={{ title: "Home" }}
        />
        <Stack.Screen
          name="HitTheStop"
          component={HitTheStop}
          options={{ title: "Bater Ponto" }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

/* ============================================================
   🔹 STYLES
============================================================ */
const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center" },
  scrollContainer: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  title: { fontSize: 20, fontWeight: "bold", marginBottom: 10 },
  titleHome: {
    fontSize: 32,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#0D47A1",
  },
  subtitle: { fontSize: 18, marginBottom: 20, color: "gray" },
  input: {
    height: 45,
    borderColor: "gray",
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 15,
    width: "100%",
    paddingHorizontal: 10,
  },
  button: {
    width: "100%",
    paddingVertical: 12,
    borderRadius: 8,
    marginVertical: 6,
    alignItems: "center",
  },
  buttonPrimary: { backgroundColor: "blue" },
  buttonDanger: { backgroundColor: "red" },
  buttonText: { color: "white", fontWeight: "bold", fontSize: 16 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 20,
  },
  modalContent: {
    backgroundColor: "white",
    borderRadius: 10,
    padding: 10,
    height: "80%",
  },
});
