import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Linking,
  StatusBar,
  Dimensions,
  Image,
} from "react-native";
import { Ionicons, MaterialIcons, FontAwesome5 } from "@expo/vector-icons";

const { width } = Dimensions.get("window");

const SUCURSALES = [
  {
    id: "cuernavaca",
    title: "Cuernavaca (Matriz)",
    shortName: "Cuernavaca",
    badge: "Matriz Principal",
    address: "Av. Teopanzolco #417, Col. Vista Hermosa, Cuernavaca, Mor.",
    phone: "777 362 0260",
    horario: "Lun a Vie: 7:00 am - 8:00 pm\nSáb: 7:00 am - 3:00 pm",
    latlng: { latitude: 18.925978915069365, longitude: -99.22879388097707 },
  },
  {
    id: "jiutepec",
    title: "Jiutepec (Sucursal)",
    shortName: "Jiutepec",
    badge: "Sucursal Oriente",
    address: "Av. Insurgentes #45, Col. Centro, Jiutepec, Morelos",
    phone: "777 319 7500",
    horario: "Lun a Vie: 7:00 am - 7:00 pm\nSáb: 7:00 am - 2:00 pm",
    latlng: { latitude: 18.898535, longitude: -99.171207 },
  },
  {
    id: "cuautla",
    title: "Cuautla (Sucursal)",
    shortName: "Cuautla",
    badge: "Sucursal Cuautla",
    address: "Calle Batalla 19 de Febrero #30, Centro, Cuautla, Morelos",
    phone: "735 354 5020",
    horario: "Lun a Sáb: 7:00 am - 3:00 pm",
    latlng: { latitude: 18.816393, longitude: -98.948435 },
  },
  {
    id: "jojutla",
    title: "Jojutla (Sucursal)",
    shortName: "Jojutla",
    badge: "Sucursal Sur",
    address: "Calle Zayas Enríquez #202, Col. Centro, Jojutla, Morelos",
    phone: "734 342 8110",
    horario: "Lun a Sáb: 7:00 am - 3:00 pm",
    latlng: { latitude: 18.618032, longitude: -99.182285 },
  },
];

export default function SucursalesScreen() {
  const [selectedFilter, setSelectedFilter] = useState("all");

  const filteredBranches =
    selectedFilter === "all"
      ? SUCURSALES
      : SUCURSALES.filter((b) => b.id === selectedFilter);

  const handleLlamar = (phone) => {
    Linking.openURL(`tel:${phone.replace(/\s+/g, "")}`);
  };

  const handleNavegar = (branch) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${branch.latlng.latitude},${branch.latlng.longitude}`;
    Linking.openURL(url);
  };

  const handleWhatsApp = (branch) => {
    const phoneNumber = "+52 1 777 362 0260";
    const message = `¡Hola! Me gustaría cotizar o solicitar informes para la sucursal *${branch.title}*.`;
    const url = `whatsapp://send?phone=${phoneNumber}&text=${encodeURIComponent(message)}`;
    Linking.openURL(url).catch(() => {
      Linking.openURL(`https://wa.me/5217773620260?text=${encodeURIComponent(message)}`);
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000684" />
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Nuestras Sucursales</Text>
        <Text style={styles.headerSubtitle}>
          Encuentra tu centro de atención más cercano, horarios y contacto
        </Text>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          <TouchableOpacity
            style={[styles.filterPill, selectedFilter === "all" && styles.filterPillActive]}
            onPress={() => setSelectedFilter("all")}
          >
            <Text style={[styles.filterPillText, selectedFilter === "all" && styles.filterPillTextActive]}>
              Todas ({SUCURSALES.length})
            </Text>
          </TouchableOpacity>
          {SUCURSALES.map((b) => (
            <TouchableOpacity
              key={b.id}
              style={[styles.filterPill, selectedFilter === b.id && styles.filterPillActive]}
              onPress={() => setSelectedFilter(b.id)}
            >
              <Text style={[styles.filterPillText, selectedFilter === b.id && styles.filterPillTextActive]}>
                {b.shortName}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Branch Cards */}
      <ScrollView contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
        {filteredBranches.map((branch) => (
          <View key={branch.id} style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.titleBox}>
                <Text style={styles.cardTitle}>{branch.title}</Text>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{branch.badge}</Text>
                </View>
              </View>
            </View>

            {/* Dirección */}
            <View style={styles.infoRow}>
              <Ionicons name="location-sharp" size={18} color="#000684" style={styles.infoIcon} />
              <Text style={styles.infoText}>{branch.address}</Text>
            </View>

            {/* Teléfono */}
            <TouchableOpacity
              style={styles.infoRow}
              onPress={() => handleLlamar(branch.phone)}
              activeOpacity={0.7}
            >
              <Ionicons name="call" size={17} color="#007ACC" style={styles.infoIcon} />
              <Text style={[styles.infoText, styles.phoneText]}>{branch.phone}</Text>
            </TouchableOpacity>

            {/* Horario */}
            <View style={styles.infoRow}>
              <Ionicons name="time" size={17} color="#059669" style={styles.infoIcon} />
              <Text style={styles.infoText}>{branch.horario}</Text>
            </View>

            {/* Botones de acción */}
            <View style={styles.actionButtonsRow}>
              <TouchableOpacity
                style={[styles.btnAction, styles.btnMaps]}
                onPress={() => handleNavegar(branch)}
                activeOpacity={0.8}
              >
                <Ionicons name="navigate" size={15} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={styles.btnActionText}>Cómo llegar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.btnAction, styles.btnWhatsapp]}
                onPress={() => handleWhatsApp(branch)}
                activeOpacity={0.8}
              >
                <FontAwesome5 name="whatsapp" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={styles.btnActionText}>WhatsApp</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.btnAction, styles.btnCall]}
                onPress={() => handleLlamar(branch.phone)}
                activeOpacity={0.8}
              >
                <Ionicons name="call-outline" size={15} color="#000684" />
              </TouchableOpacity>
            </View>
          </View>
        ))}

        {/* Central de informes footer banner */}
        <View style={styles.centralBanner}>
          <Ionicons name="headset" size={26} color="#000684" style={{ marginRight: 12 }} />
          <View style={{ flex: 1 }}>
            <Text style={styles.centralTitle}>Central de Citas y Estudios</Text>
            <Text style={styles.centralSub}>Llámanos al 777 362 0260 o escribe vía WhatsApp para cotizaciones inmediatas.</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  header: {
    backgroundColor: "#000684",
    paddingTop: 16,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
    elevation: 4,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#FFFFFF",
    letterSpacing: 0.3,
  },
  headerSubtitle: {
    fontSize: 13,
    color: "#CBD5E1",
    marginTop: 4,
    lineHeight: 18,
  },
  filterContainer: {
    paddingVertical: 12,
    backgroundColor: "#F8FAFC",
  },
  filterScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginRight: 6,
  },
  filterPillActive: {
    backgroundColor: "#000684",
    borderColor: "#000684",
  },
  filterPillText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#475569",
  },
  filterPillTextActive: {
    color: "#FFFFFF",
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingBottom: 28,
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.07,
    shadowRadius: 4,
    borderWidth: 1,
    borderColor: "#EEF2F6",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  titleBox: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#0F172A",
  },
  badge: {
    backgroundColor: "#E0E7FF",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 11,
    color: "#3730A3",
    fontWeight: "600",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 10,
  },
  infoIcon: {
    width: 24,
    marginTop: 1,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: "#334155",
    lineHeight: 18,
  },
  phoneText: {
    color: "#007ACC",
    fontWeight: "600",
  },
  actionButtonsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  btnAction: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  btnMaps: {
    flex: 1,
    backgroundColor: "#000684",
  },
  btnWhatsapp: {
    flex: 1,
    backgroundColor: "#25D366",
  },
  btnCall: {
    backgroundColor: "#E2E8F0",
    paddingHorizontal: 14,
  },
  btnActionText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "bold",
  },
  centralBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EFF6FF",
    borderRadius: 12,
    padding: 14,
    marginTop: 6,
    borderWidth: 1,
    borderColor: "#BFDBFE",
  },
  centralTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#1E3A8A",
  },
  centralSub: {
    fontSize: 12,
    color: "#3B82F6",
    marginTop: 2,
    lineHeight: 16,
  },
});

