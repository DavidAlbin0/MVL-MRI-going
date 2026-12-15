import React, { useState, useEffect, Fragment, useCallback } from "react";
import {
  SafeAreaView,
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  ScrollView,
  Modal,
  FlatList,
  ActivityIndicator,
  Linking,
  StatusBar,
  TextInput,
} from "react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { gql, useLazyQuery } from "@apollo/client";
import { Ionicons, MaterialIcons } from "@expo/vector-icons";
import base64 from "base-64";
import * as ImagePicker from "expo-image-picker";
import MriService from "../services/mriApi";

const OBTENER_COMPRAS = gql`
  query obtenerComprasPorCurp($curp: String!) {
    obtenerComprasPorCurp(curp: $curp) {
      id
      curp
      producto
      precio
      fechaCompra
      estatus
      folio
      monederoUsado
    }
  }
`;

const OBTENER_MONEDERO = gql`
  query obtenerMonederoPorCurp($curp: String!) {
    obtenerMonederoPorCurp(curp: $curp) {
      curp
      saldoPuntos
      saldoPesos
    }
  }
`;

const parseJwt = (tokenStr) => {
  try {
    const base64Url = tokenStr.split(".")[1];
    const base64String = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      base64
        .decode(base64String)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    try {
      return JSON.parse(base64.decode(tokenStr.split(".")[1]));
    } catch (err) {
      return null;
    }
  }
};

const ProfileScreen = () => {
  const navigation = useNavigation();
  const [token, setToken] = useState(null);
  const [nombreUsuario, setNombreUsuario] = useState("");
  const [curpUsuario, setCurpUsuario] = useState("");
  const [emailUsuario, setEmailUsuario] = useState("");
  const [modalCompras, setModalCompras] = useState(false);
  const [modalMonedero, setModalMonedero] = useState(false);

  // Estados para Monedero REST Microservicio + Subida de tickets
  const [saldoRest, setSaldoRest] = useState(null);
  const [cargandoSaldoRest, setCargandoSaldoRest] = useState(false);
  const [uuidTicketInput, setUuidTicketInput] = useState("");
  const [montoTicketInput, setMontoTicketInput] = useState("");
  const [ticketImageUri, setTicketImageUri] = useState(null);
  const [subiendoTicket, setSubiendoTicket] = useState(false);

  // Estados para Pre-Citas Call Center (Microservicio :8084)
  const [modalCitas, setModalCitas] = useState(false);
  const [tabCitas, setTabCitas] = useState("agendar"); // 'agendar' | 'historial'
  const [sucursalCita, setSucursalCita] = useState("Cuernavaca Matriz (Plan de Ayala)");
  const [catalogoEstudios, setCatalogoEstudios] = useState([]);
  const [estudioCita, setEstudioCita] = useState("");
  const [modalEstudioCita, setModalEstudioCita] = useState(false);
  const [modalCalendarioCita, setModalCalendarioCita] = useState(false);
  const [calMonth, setCalMonth] = useState(() => new Date().getMonth());
  const [calYear, setCalYear] = useState(() => new Date().getFullYear());
  const [fechaCita, setFechaCita] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0];
  });
  const [horaCita, setHoraCita] = useState("10:00");
  const [telefonoCita, setTelefonoCita] = useState("777 362 0260");
  const [agendandoCita, setAgendandoCita] = useState(false);
  const [misCitas, setMisCitas] = useState([]);
  const [cargandoMisCitas, setCargandoMisCitas] = useState(false);

  const consultarSaldoMicroservicio = async (curp, email) => {
    setCargandoSaldoRest(true);
    try {
      if (curp) {
        const res = await MriService.getMonederoPorCurp(curp);
        const saldoVal = typeof res === 'object' && res !== null ? (res.saldoActual ?? 0) : res;
        setSaldoRest({
          saldoPesos: `$${Number(saldoVal).toFixed(2)} MXN`,
          saldoPuntos: Math.round(Number(saldoVal) * 0.4),
          ...(typeof res === 'object' ? res : {}),
        });
      } else if (email) {
        const res = await MriService.getSaldoMonedero(email);
        const saldoVal = typeof res === 'object' && res !== null ? (res.saldoActual ?? 0) : res;
        setSaldoRest({
          saldoPesos: `$${Number(saldoVal).toFixed(2)} MXN`,
          saldoPuntos: Math.round(Number(saldoVal) * 0.4),
        });
      }
    } catch (err) {
      // Ignorar de manera silenciosa si el microservicio está en proceso de arranque
    } finally {
      setCargandoSaldoRest(false);
    }
  };

  const cargarMisCitas = async () => {
    setCargandoMisCitas(true);
    try {
      const data = await MriService.listarCitas();
      if (Array.isArray(data)) {
        const filtradas = data.filter((c) => {
          const matchEmail = emailUsuario && c.pacienteEmail?.toLowerCase() === emailUsuario.toLowerCase();
          const matchCurp = curpUsuario && c.pacienteCurp?.toUpperCase() === curpUsuario.toUpperCase();
          return matchEmail || matchCurp;
        });
        setMisCitas(filtradas);
      }
    } catch (e) {
      // Ignorar de forma segura si el microservicio está arrancando
    } finally {
      setCargandoMisCitas(false);
    }
  };

  const cargarCatalogoSucursal = useCallback(async () => {
    try {
      const data = await MriService.getCatalogoEstudios();
      if (Array.isArray(data) && data.length > 0) {
        setCatalogoEstudios(data);
      }
    } catch (_) {}
  }, []);

  useEffect(() => {
    cargarCatalogoSucursal();
  }, [cargarCatalogoSucursal]);

  const estudiosDisponiblesSucursal = React.useMemo(() => {
    const sucShort = sucursalCita.split(" (")[0].toLowerCase();
    const list = catalogoEstudios.filter((p) => {
      if (!p.sucursales || p.sucursales.length === 0) return true;
      return p.sucursales.some((s) => s.toLowerCase().includes(sucShort));
    });
    if (list.length > 0) return list.map((p) => p.nombre);
    return [
      "Resonancia Magnética de Cráneo",
      "Resonancia de Columna",
      "Tomografía Multicorte",
      "Mastografía + Ultrasonido",
      "Química Sanguínea",
    ];
  }, [catalogoEstudios, sucursalCita]);

  useEffect(() => {
    if (!estudiosDisponiblesSucursal.includes(estudioCita)) {
      setEstudioCita(estudiosDisponiblesSucursal[0] || "");
    }
  }, [estudiosDisponiblesSucursal]);

  const handleAgendarCita = async () => {
    if (!estudioCita.trim() || !fechaCita.trim() || !horaCita.trim()) {
      alert("Por favor selecciona el estudio, fecha y horario de la cita.");
      return;
    }
    setAgendandoCita(true);
    try {
      const payload = {
        pacienteNombre: nombreUsuario || "Paciente MRI",
        pacienteTelefono: telefonoCita.trim() || "777 362 0260",
        pacienteEmail: emailUsuario || "paciente@mri.com",
        pacienteCurp: curpUsuario || "",
        estudio: estudioCita.trim(),
        sucursal: sucursalCita,
        fechaCita: fechaCita.trim(),
        horaCita: horaCita.trim(),
      };
      const res = await MriService.agendarCita(payload);
      if (res.success && res.cita) {
        alert(
          `¡Pre-Cita Registrada!\n\nFolio: ${res.cita.folioCita || "CITA-MRI"}\nEstado: PENDIENTE\n\nNuestro Call Center confirmará tu cita.`
        );
        setTabCitas("historial");
        cargarMisCitas();
      } else {
        alert(res.error || "No se pudo agendar la cita médica.");
      }
    } catch (err) {
      alert(err.message || "Error al conectar con el microservicio de citas.");
    } finally {
      setAgendandoCita(false);
    }
  };

  const seleccionarImagenTicket = async (usarCamara) => {
    try {
      if (usarCamara) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          alert("Se requiere permiso de cámara para fotografiar el ticket.");
          return;
        }
        const res = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.75 });
        if (!res.canceled && res.assets?.[0]?.uri) {
          setTicketImageUri(res.assets[0].uri);
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          alert("Se requiere permiso de galería para seleccionar la imagen del ticket.");
          return;
        }
        const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.75 });
        if (!res.canceled && res.assets?.[0]?.uri) {
          setTicketImageUri(res.assets[0].uri);
        }
      }
    } catch (e) {
      alert("No se pudo abrir el selector de imagen.");
    }
  };

  const handleSubirTicket = async () => {
    if (!uuidTicketInput.trim()) {
      alert("Por favor ingresa el Folio / UUID del Ticket impreso.");
      return;
    }
    if (!montoTicketInput.trim() || Number(montoTicketInput) <= 0) {
      alert("Por favor ingresa un monto de compra válido.");
      return;
    }
    setSubiendoTicket(true);
    try {
      const res = await MriService.subirTicket({
        imageUri: ticketImageUri,
        uuidTicket: uuidTicketInput.trim(),
        userId: emailUsuario || "paciente@mrimagen.com",
        pacienteNombre: nombreUsuario,
        pacienteCurp: curpUsuario,
        montoCompra: Number(montoTicketInput || 0),
      });
      if (!res?.success) {
        if (res?.code === 409) {
          alert("⚠️ Este ticket ya fue registrado previamente en el sistema.");
        } else {
          alert(res?.error || "Error al subir el ticket.");
        }
        return;
      }
      alert("¡Ticket registrado con éxito! Tu saldo se actualizará cuando sea validado.");
      setUuidTicketInput("");
      setMontoTicketInput("");
      setTicketImageUri(null);
      consultarSaldoMicroservicio(curpUsuario, emailUsuario);
      if (curpUsuario) getMonedero({ variables: { curp: curpUsuario } });
    } catch (err) {
      if (err.code === 409 || err.message?.includes("409")) {
        alert("⚠️ Este ticket ya fue registrado previamente en el sistema.");
      } else {
        alert(err.message || "Error al subir el ticket.");
      }
    } finally {
      setSubiendoTicket(false);
    }
  };

  const [getCompras, { loading: loadingCompras, data: dataCompras }] = useLazyQuery(OBTENER_COMPRAS, {
    fetchPolicy: "network-only",
  });
  const [getMonedero, { loading: loadingMonedero, data: dataMonedero }] = useLazyQuery(OBTENER_MONEDERO, {
    fetchPolicy: "network-only",
  });

  const getToken = async () => {
    try {
      const storedToken = await AsyncStorage.getItem("token");
      setToken(storedToken);
      if (storedToken) {
        MriService.setAuthToken(storedToken);
        const decoded = parseJwt(storedToken);
        let localProfile = {};
        try {
          const rawProfile = await AsyncStorage.getItem("userProfile");
          if (rawProfile) localProfile = JSON.parse(rawProfile);
        } catch (_) {}

        const emailResolved = decoded?.userEmail || decoded?.email || decoded?.sub || localProfile.email || "";
        const useLocal = !localProfile.email || !emailResolved || localProfile.email === emailResolved;
        const curpResolved = decoded?.curp || (useLocal ? localProfile.curp : "") || "";
        const nombreResolved = decoded?.nombre || decoded?.username || (useLocal ? localProfile.nombre : "") || "Paciente";

        setNombreUsuario(nombreResolved);
        setCurpUsuario(curpResolved);
        setEmailUsuario(emailResolved);
        if (curpResolved) {
          getMonedero({ variables: { curp: curpResolved } });
          consultarSaldoMicroservicio(curpResolved, emailResolved);
        } else if (emailResolved) {
          consultarSaldoMicroservicio("", emailResolved);
        }
      } else {
        setNombreUsuario("");
        setCurpUsuario("");
      }
    } catch (error) {
      console.log("Error al obtener token:", error);
    }
  };

  useFocusEffect(
    useCallback(() => {
      getToken();
    }, [])
  );

  const abrirMisCompras = () => {
    if (curpUsuario) {
      getCompras({ variables: { curp: curpUsuario } });
    }
    setModalCompras(true);
  };

  const abrirMonedero = () => {
    consultarSaldoMicroservicio(curpUsuario, emailUsuario);
    if (curpUsuario) {
      getMonedero({ variables: { curp: curpUsuario } });
    }
    setModalMonedero(true);
  };

  const handleWhatsApp = () => {
    const phoneNumber = "+52 1 777 362 0260";
    const message = "¡Hola! Estoy utilizando la aplicación móvil de Imagen Médica MRI y quiero cotizar un servicio.";
    const url = `whatsapp://send?phone=${phoneNumber}&text=${encodeURIComponent(message)}`;
    Linking.openURL(url).catch(() => {
      Linking.openURL(`https://wa.me/5217773620260?text=${encodeURIComponent(message)}`);
    });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle={token ? "light-content" : "dark-content"} backgroundColor={token ? "#000684" : "#FFFFFF"} />

      {/* MODAL MONEDERO ELECTRÓNICO */}
      <Modal visible={modalMonedero} transparent animationType="fade" onRequestClose={() => setModalMonedero(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCardLarge, { maxHeight: "90%" }]}>
            <ScrollView style={{ width: "100%" }} showsVerticalScrollIndicator={false} contentContainerStyle={{ alignItems: "center", paddingBottom: 8 }}>
              <View style={styles.modalIconBoxBig}>
                <MaterialIcons name="account-balance-wallet" size={40} color="#137333" />
              </View>
              <Text style={styles.modalTitleCenter}>Monedero Electrónico MRI</Text>
              <Text style={styles.modalSubCenter}>Beneficios exclusivos de lealtad médica</Text>

              <View style={styles.monederoCardBox}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={styles.monederoPesosLabel}>SALDO DISPONIBLE EN DINERO</Text>
                  <TouchableOpacity
                    onPress={() => consultarSaldoMicroservicio(curpUsuario, emailUsuario)}
                    style={{ padding: 4 }}
                  >
                    <Ionicons name="refresh" size={16} color="#0056BD" />
                  </TouchableOpacity>
                </View>
                <Text style={styles.monederoPesosValue}>
                  {saldoRest?.saldoPesos ?? dataMonedero?.obtenerMonederoPorCurp?.saldoPesos ?? "$0.00 MXN"}
                </Text>
              </View>

              {/* SECCIÓN REGISTRO DE TICKET FÍSICO */}
              <View style={{ width: '100%', backgroundColor: '#F8FAFC', borderRadius: 12, padding: 14, marginTop: 12, borderWidth: 1, borderColor: '#E2E8F0' }}>
                <Text style={{ fontSize: 14, fontWeight: '700', color: '#000684', marginBottom: 10 }}>
                  📄 Registrar Ticket Físico
                </Text>

                <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 4 }}>
                  Número de Folio / UUID del Ticket *
                </Text>
                <TextInput
                  style={{ backgroundColor: '#FFF', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 9, fontSize: 13, color: '#0F172A', marginBottom: 10 }}
                  placeholder="Ej. FOL-12345 o UUID impreso en tu recibo"
                  placeholderTextColor="#94A3B8"
                  value={uuidTicketInput}
                  onChangeText={setUuidTicketInput}
                  autoCapitalize="characters"
                />

                <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 4 }}>
                  Monto Total Pagado (MXN) *
                </Text>
                <TextInput
                  style={{ backgroundColor: '#FFF', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 9, fontSize: 13, color: '#0F172A', marginBottom: 10 }}
                  placeholder="Ej. 1499.00"
                  placeholderTextColor="#94A3B8"
                  value={montoTicketInput}
                  onChangeText={setMontoTicketInput}
                  keyboardType="numeric"
                />

                <Text style={{ fontSize: 12, fontWeight: '700', color: '#334155', marginBottom: 6 }}>
                  Foto del Ticket (Opcional pero recomendada)
                </Text>
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
                  <TouchableOpacity
                    style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#BFDBFE', borderRadius: 8, paddingVertical: 9 }}
                    onPress={() => seleccionarImagenTicket(true)}
                  >
                    <Ionicons name="camera-outline" size={16} color="#000684" style={{ marginRight: 6 }} />
                    <Text style={{ fontSize: 12, fontWeight: '600', color: '#000684' }}>Tomar Foto</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#BFDBFE', borderRadius: 8, paddingVertical: 9 }}
                    onPress={() => seleccionarImagenTicket(false)}
                  >
                    <Ionicons name="image-outline" size={16} color="#000684" style={{ marginRight: 6 }} />
                    <Text style={{ fontSize: 12, fontWeight: '600', color: '#000684' }}>Galería</Text>
                  </TouchableOpacity>
                </View>

                {ticketImageUri ? (
                  <View style={{ marginBottom: 10, alignItems: 'center' }}>
                    <Image source={{ uri: ticketImageUri }} style={{ width: '100%', height: 130, borderRadius: 8 }} resizeMode="cover" />
                    <TouchableOpacity onPress={() => setTicketImageUri(null)} style={{ marginTop: 4 }}>
                      <Text style={{ fontSize: 12, color: '#DC2626', fontWeight: '600' }}>Quitar imagen</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}

                <TouchableOpacity
                  style={{ backgroundColor: '#137333', borderRadius: 8, paddingVertical: 11, alignItems: 'center' }}
                  onPress={handleSubirTicket}
                  disabled={subiendoTicket}
                >
                  <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 13 }}>
                    {subiendoTicket ? "Validando ticket..." : "Subir Ticket y Sumar Saldo"}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.monederoTip}>
                <Ionicons name="bulb-outline" size={18} color="#0056BD" style={{ marginRight: 8, marginTop: 1 }} />
                <Text style={styles.monederoTipText}>
                  Tu saldo en pesos se acredita al validarse tu ticket en caja y puedes utilizarlo en tus próximos estudios.
                </Text>
              </View>

              <TouchableOpacity
                style={[styles.btnCerrarModal, { width: '100%', paddingVertical: 13 }]}
                onPress={() => setModalMonedero(false)}
              >
                <Text style={styles.btnCerrarText}>Entendido</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* MODAL CITAS Y SALAS MICROSERVICIO (:8084) */}
      <Modal visible={modalCitas} transparent animationType="slide" onRequestClose={() => setModalCitas(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCardLarge}>
            {/* Header del Modal */}
            <View style={styles.modalHeaderRow}>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                <View style={[styles.modalIconBadge, { backgroundColor: "#FEF3C7" }]}>
                  <Ionicons name="calendar" size={22} color="#D97706" />
                </View>
                <View>
                  <Text style={styles.modalTitle}>Agendar Cita Médica</Text>
                  <Text style={styles.modalSubtitle}>Pre-agenda tu estudio en sucursal</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setModalCitas(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="close-circle" size={26} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            {/* Selector de pestañas */}
            <View style={styles.citasTabContainer}>
              <TouchableOpacity
                style={[styles.citasTabBtn, tabCitas === "agendar" && styles.citasTabBtnActive]}
                onPress={() => setTabCitas("agendar")}
              >
                <Text style={[styles.citasTabBtnText, tabCitas === "agendar" && styles.citasTabBtnTextActive]}>
                  Nueva Pre-Cita
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.citasTabBtn, tabCitas === "historial" && styles.citasTabBtnActive]}
                onPress={() => {
                  setTabCitas("historial");
                  cargarMisCitas();
                }}
              >
                <Text style={[styles.citasTabBtnText, tabCitas === "historial" && styles.citasTabBtnTextActive]}>
                  Mis Pre-Citas ({misCitas.length})
                </Text>
              </TouchableOpacity>
            </View>

            {tabCitas === "agendar" ? (
              <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 420, width: "100%" }}>
                {/* Paciente Info Chip */}
                <View style={styles.citaInfoPatient}>
                  <Text style={styles.citaInfoPatientTitle}>Paciente Registrado:</Text>
                  <Text style={styles.citaInfoPatientName}>{nombreUsuario} • {emailUsuario}</Text>
                  <Text style={styles.citaInfoPatientCurp}>CURP: {curpUsuario || "No especificado"}</Text>
                </View>

                {/* Teléfono */}
                <Text style={styles.citaLabel}>Teléfono de Contacto:</Text>
                <TextInput
                  style={styles.citaInput}
                  placeholder="Ej. 777 362 0260"
                  value={telefonoCita}
                  onChangeText={setTelefonoCita}
                  keyboardType="phone-pad"
                />

                {/* Sucursal */}
                <Text style={styles.citaLabel}>Sucursal:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                  {[
                    "Cuernavaca Matriz (Plan de Ayala)",
                    "Jiutepec (Plaza Jiutepec)",
                    "Cuautla (Centro)",
                    "Jojutla (Centro)",
                  ].map((suc) => (
                    <TouchableOpacity
                      key={suc}
                      style={[styles.citaChip, sucursalCita === suc && styles.citaChipActive]}
                      onPress={() => setSucursalCita(suc)}
                    >
                      <Text style={[styles.citaChipText, sucursalCita === suc && styles.citaChipTextActive]}>
                        {suc.split(" (")[0]}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                {/* Estudio Clínico (Lista por Sucursal, sin texto libre) */}
                <Text style={styles.citaLabel}>Estudio a Realizar:</Text>
                <TouchableOpacity
                  style={[styles.citaInput, { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12 }]}
                  onPress={() => setModalEstudioCita(true)}
                  activeOpacity={0.8}
                >
                  <Text style={{ fontSize: 14, color: "#0F172A", flex: 1 }} numberOfLines={1}>
                    {estudioCita || "Selecciona un estudio de esta sucursal"}
                  </Text>
                  <Ionicons name="chevron-down" size={18} color="#64748B" />
                </TouchableOpacity>

                {/* Fecha con Calendario Interactivo */}
                <Text style={styles.citaLabel}>Fecha de la Cita:</Text>
                <TouchableOpacity
                  style={[styles.citaInput, { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 12 }]}
                  onPress={() => setModalCalendarioCita(true)}
                  activeOpacity={0.8}
                >
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <Ionicons name="calendar-outline" size={18} color="#000684" style={{ marginRight: 8 }} />
                    <Text style={{ fontSize: 14, color: "#0F172A", fontWeight: "600" }}>{fechaCita}</Text>
                  </View>
                  <Text style={{ fontSize: 12, color: "#0056BD", fontWeight: "600" }}>Elegir en calendario</Text>
                </TouchableOpacity>

                {/* Horario (06:00 a 22:00) */}
                <Text style={styles.citaLabel}>Horario Operativo (06:00 a 22:00):</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
                  {["07:00", "08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00", "20:00"].map((hr) => (
                    <TouchableOpacity
                      key={hr}
                      style={[styles.citaHourChip, horaCita === hr && styles.citaHourChipActive]}
                      onPress={() => setHoraCita(hr)}
                    >
                      <Text style={[styles.citaHourChipText, horaCita === hr && styles.citaHourChipTextActive]}>
                        {hr}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                {/* Explicación del flujo */}
                <View style={styles.citaNoticeBox}>
                  <Ionicons name="information-circle-outline" size={18} color="#0056BD" style={{ marginRight: 6 }} />
                  <Text style={styles.citaNoticeText}>
                    Al enviar, se creará tu Pre-Cita con folio CITA-XXXX y estado PENDIENTE. El Call Center confirmará tu cita.
                  </Text>
                </View>

                {/* Botón Agendar */}
                <TouchableOpacity
                  style={styles.btnAgendarCitaSubmit}
                  onPress={handleAgendarCita}
                  disabled={agendandoCita}
                >
                  {agendandoCita ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <View style={{ flexDirection: "row", alignItems: "center" }}>
                      <Ionicons name="calendar-outline" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
                      <Text style={styles.btnAgendarCitaSubmitText}>Enviar Pre-Cita al Microservicio</Text>
                    </View>
                  )}
                </TouchableOpacity>
              </ScrollView>
            ) : (
              <View style={{ width: "100%", maxHeight: 420 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <Text style={{ fontSize: 13, color: "#64748B", fontWeight: "600" }}>
                    Historial de Pre-Citas solicitadas:
                  </Text>
                  <TouchableOpacity onPress={cargarMisCitas} style={{ padding: 4 }}>
                    <Ionicons name="refresh" size={18} color="#000684" />
                  </TouchableOpacity>
                </View>

                {cargandoMisCitas ? (
                  <ActivityIndicator size="large" color="#000684" style={{ marginVertical: 36 }} />
                ) : misCitas.length > 0 ? (
                  <FlatList
                    data={misCitas}
                    keyExtractor={(item, idx) => item.idCita || idx.toString()}
                    showsVerticalScrollIndicator={false}
                    renderItem={({ item }) => {
                      const isPendiente = item.estado === "PENDIENTE";
                      const isConfirmada = item.estado === "CONFIRMADA";
                      const isCancelada = item.estado === "CANCELADA";
                      const badgeColor = isConfirmada ? "#10B981" : isPendiente ? "#F59E0B" : "#EF4444";
                      const badgeBg = isConfirmada ? "#D1FAE5" : isPendiente ? "#FEF3C7" : "#FEE2E2";

                      let caducidadLabel = null;
                      let caducada = false;
                      if ((isConfirmada || isCancelada) && item.fechaCita) {
                        const horaStr = (item.horaCita || "23:59").slice(0, 5);
                        const targetDate = new Date(`${item.fechaCita}T${horaStr}:00`);
                        if (!isNaN(targetDate.getTime())) {
                          const diffMs = targetDate.getTime() - Date.now();
                          if (diffMs <= 0 || isCancelada) {
                            caducada = diffMs <= 0;
                            if (diffMs <= 0) {
                              caducidadLabel = "Caducada";
                            } else {
                              const totalMins = Math.floor(diffMs / 60000);
                              const dias = Math.floor(totalMins / (60 * 24));
                              const horas = Math.floor((totalMins % (60 * 24)) / 60);
                              const mins = totalMins % 60;
                              caducidadLabel = dias > 0
                                ? `Caduca en ${dias}d ${horas}h`
                                : `Caduca en ${horas}h ${mins}m`;
                            }
                          } else {
                            const totalMins = Math.floor(diffMs / 60000);
                            const dias = Math.floor(totalMins / (60 * 24));
                            const horas = Math.floor((totalMins % (60 * 24)) / 60);
                            const mins = totalMins % 60;
                            caducidadLabel = dias > 0
                              ? `Caduca en ${dias}d ${horas}h`
                              : `Caduca en ${horas}h ${mins}m`;
                          }
                        }
                      }

                      const estadoVisual = isCancelada ? "RECHAZADA" : (item.estado || "PENDIENTE");
                      const motivoDetalle = item.motivoCancelacion || item.notasCallCenter;

                      return (
                        <TouchableOpacity
                          activeOpacity={0.8}
                          style={styles.citaCardItem}
                          onPress={() => {
                            Alert.alert(
                              `Pre-Cita ${item.folioCita || "CITA-MRI"} (${estadoVisual})`,
                              `Estudio: ${item.estudio}\nSucursal: ${item.sucursal}\nFecha: ${item.fechaCita} a las ${item.horaCita} hrs\n\n` +
                              (motivoDetalle
                                ? `Motivo / Nota: ${motivoDetalle}`
                                : isPendiente
                                  ? "Tu solicitud sigue en espera de confirmación por parte de Call Center."
                                  : "Sin observaciones adicionales registradas.")
                            );
                          }}
                        >
                          <View style={styles.citaCardHeader}>
                            <Text style={styles.citaCardFolio}>Folio: {item.folioCita || "CITA-MRI"}</Text>
                            <View style={[styles.citaStatusBadge, { backgroundColor: badgeBg }]}>
                              <Text style={[styles.citaStatusBadgeText, { color: badgeColor }]}>
                                {estadoVisual}
                              </Text>
                            </View>
                          </View>
                          <Text style={styles.citaCardEstudio}>{item.estudio}</Text>
                          <Text style={styles.citaCardSucursal}>📍 {item.sucursal}</Text>
                          <View style={[styles.citaCardFooter, { flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }]}>
                            <Text style={styles.citaCardFecha}>📅 {item.fechaCita} a las {item.horaCita} hrs</Text>
                            {caducidadLabel ? (
                              <View style={{
                                paddingHorizontal: 8,
                                paddingVertical: 3,
                                borderRadius: 6,
                                backgroundColor: caducada ? "#FEE2E2" : "#DBEAFE",
                              }}>
                                <Text style={{
                                  fontSize: 11,
                                  fontWeight: "700",
                                  color: caducada ? "#DC2626" : "#1D4ED8",
                                }}>
                                  ⏱ {caducidadLabel}
                                </Text>
                              </View>
                            ) : null}
                          </View>
                          {motivoDetalle ? (
                            <Text style={styles.citaCardNotas}>
                              {isCancelada ? "Motivo: " : "Nota: "}{motivoDetalle}
                            </Text>
                          ) : null}
                          <Text style={{ fontSize: 11, color: "#64748B", marginTop: 4 }}>
                            Toca para ver detalles
                          </Text>
                        </TouchableOpacity>
                      );
                    }}
                    style={{ width: "100%" }}
                  />
                ) : (
                  <View style={styles.emptyContainer}>
                    <Ionicons name="calendar-outline" size={44} color="#CBD5E1" />
                    <Text style={styles.emptyTitle}>No tienes citas registradas</Text>
                    <Text style={styles.emptyText}>
                      Tus solicitudes de pre-cita aparecerán aquí en cuanto las envíes.
                    </Text>
                  </View>
                )}
              </View>
            )}

            <TouchableOpacity style={styles.btnCerrarModal} onPress={() => setModalCitas(false)}>
              <Text style={styles.btnCerrarText}>Cerrar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* MODAL SELECTOR DE ESTUDIO POR SUCURSAL */}
      <Modal visible={modalEstudioCita} transparent animationType="fade" onRequestClose={() => setModalEstudioCita(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCardLarge, { maxHeight: "70%" }]}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Estudios en {sucursalCita.split(" (")[0]}</Text>
              <TouchableOpacity onPress={() => setModalEstudioCita(false)}>
                <Ionicons name="close-circle" size={26} color="#94A3B8" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ width: "100%" }}>
              {estudiosDisponiblesSucursal.map((est) => {
                const active = estudioCita === est;
                return (
                  <TouchableOpacity
                    key={est}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "space-between",
                      paddingVertical: 12,
                      paddingHorizontal: 12,
                      borderRadius: 10,
                      backgroundColor: active ? "#EFF6FF" : "transparent",
                      borderBottomWidth: 1,
                      borderBottomColor: "#F1F5F9",
                    }}
                    onPress={() => {
                      setEstudioCita(est);
                      setModalEstudioCita(false);
                    }}
                  >
                    <Text style={{ fontSize: 14, color: active ? "#000684" : "#1E293B", fontWeight: active ? "700" : "500", flex: 1 }}>
                      {est}
                    </Text>
                    {active && <Ionicons name="checkmark-circle" size={20} color="#000684" />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* MODAL CALENDARIO INTERACTIVO PARA FECHA DE CITA */}
      <Modal visible={modalCalendarioCita} transparent animationType="fade" onRequestClose={() => setModalCalendarioCita(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCardLarge}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalTitle}>Selecciona la Fecha</Text>
              <TouchableOpacity onPress={() => setModalCalendarioCita(false)}>
                <Ionicons name="close-circle" size={26} color="#94A3B8" />
              </TouchableOpacity>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", width: "100%", marginBottom: 12 }}>
              <TouchableOpacity
                onPress={() => {
                  if (calMonth === 0) { setCalMonth(11); setCalYear(calYear - 1); } else { setCalMonth(calMonth - 1); }
                }}
                style={{ padding: 8 }}
              >
                <Ionicons name="chevron-back" size={22} color="#000684" />
              </TouchableOpacity>
              <Text style={{ fontSize: 16, fontWeight: "700", color: "#0F172A" }}>
                {["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"][calMonth]} {calYear}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  if (calMonth === 11) { setCalMonth(0); setCalYear(calYear + 1); } else { setCalMonth(calMonth + 1); }
                }}
                style={{ padding: 8 }}
              >
                <Ionicons name="chevron-forward" size={22} color="#000684" />
              </TouchableOpacity>
            </View>
            <View style={{ flexDirection: "row", width: "100%", justifyContent: "space-around", marginBottom: 6 }}>
              {["D","L","M","M","J","V","S"].map((d, i) => (
                <Text key={i} style={{ width: 36, textAlign: "center", fontSize: 12, fontWeight: "700", color: "#64748B" }}>{d}</Text>
              ))}
            </View>
            <View style={{ flexDirection: "row", flexWrap: "wrap", width: "100%" }}>
              {(() => {
                const firstDay = new Date(calYear, calMonth, 1).getDay();
                const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
                const todayIso = new Date().toISOString().split("T")[0];
                const cells = [];
                for (let b = 0; b < firstDay; b++) {
                  cells.push(<View key={`empty-${b}`} style={{ width: "14.28%", height: 38 }} />);
                }
                for (let day = 1; day <= daysInMonth; day++) {
                  const mm = String(calMonth + 1).padStart(2, "0");
                  const dd = String(day).padStart(2, "0");
                  const iso = `${calYear}-${mm}-${dd}`;
                  const isPast = iso < todayIso;
                  const isSel = fechaCita === iso;
                  cells.push(
                    <TouchableOpacity
                      key={iso}
                      disabled={isPast}
                      onPress={() => {
                        setFechaCita(iso);
                        setModalCalendarioCita(false);
                      }}
                      style={{
                        width: "14.28%",
                        height: 38,
                        alignItems: "center",
                        justifyContent: "center",
                        borderRadius: 19,
                        backgroundColor: isSel ? "#000684" : "transparent",
                      }}
                    >
                      <Text style={{ fontSize: 13, fontWeight: isSel ? "700" : "500", color: isPast ? "#CBD5E1" : isSel ? "#FFFFFF" : "#0F172A" }}>
                        {day}
                      </Text>
                    </TouchableOpacity>
                  );
                }
                return cells;
              })()}
            </View>
          </View>
        </View>
      </Modal>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 36 }}>
        {token ? (
          <Fragment>
            {/* ENCABEZADO PERFIL */}
            <View style={styles.profileHeader}>
              <View style={styles.profileHeaderTop}>
                <View style={styles.onlineBadge}>
                  <View style={styles.onlineDot} />
                  <Text style={styles.onlineBadgeText}>En Línea</Text>
                </View>
              </View>

              <View style={styles.userInfoRow}>
                <View style={styles.userAvatarBox}>
                  <Ionicons name="person" size={32} color="#000684" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.greetingText}>¡Hola de nuevo!</Text>
                  <Text style={styles.userNameText}>{nombreUsuario}</Text>
                  <Text style={styles.userCurpText}>{curpUsuario ? `CURP: ${curpUsuario}` : "Paciente Verificado"}</Text>
                </View>
              </View>
            </View>

            {/* WIDGET RÁPIDO DE MONEDERO */}
            <TouchableOpacity style={styles.walletWidgetCard} onPress={abrirMonedero} activeOpacity={0.85}>
              <View style={styles.walletWidgetLeft}>
                <View style={styles.walletIconCircle}>
                  <Ionicons name="wallet" size={24} color="#137333" />
                </View>
                <View>
                  <Text style={styles.walletWidgetLabel}>Monedero Electrónico</Text>
                  <Text style={styles.walletWidgetAmount}>
                    {saldoRest?.saldoPesos ?? dataMonedero?.obtenerMonederoPorCurp?.saldoPesos ?? "$0.00 MXN"}
                  </Text>
                </View>
              </View>
              <View style={styles.walletWidgetBtn}>
                <Text style={styles.walletWidgetBtnText}>Ver saldo</Text>
                <Ionicons name="chevron-forward" size={14} color="#137333" />
              </View>
            </TouchableOpacity>

            {/* GRUPO 1: MIS ESTUDIOS Y ACTIVIDAD */}
            <Text style={styles.groupHeading}>ACTIVIDAD Y ESTUDIOS</Text>
            <View style={styles.cardGroup}>
              <TouchableOpacity style={styles.optionRow} onPress={abrirMonedero} activeOpacity={0.7}>
                <View style={[styles.iconBox, { backgroundColor: "#E8F8EE" }]}>
                  <Ionicons name="wallet-outline" size={22} color="#137333" />
                </View>
                <View style={styles.optionContent}>
                  <Text style={styles.optionTitle}>Monedero Electrónico MRI</Text>
                  <Text style={styles.optionSub}>Saldo acumulable para tus estudios</Text>
                </View>
                <View style={styles.walletBadgeMini}>
                  <Text style={styles.walletBadgeMiniText}>ACTIVO</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
              </TouchableOpacity>

              <View style={styles.groupSeparator} />

              <TouchableOpacity
                style={styles.optionRow}
                onPress={() => navigation.navigate("HistorialStudio")}
                activeOpacity={0.7}
              >
                <View style={[styles.iconBox, { backgroundColor: "#F0F9FF" }]}>
                  <Ionicons name="document-text-outline" size={22} color="#0284C7" />
                </View>
                <View style={styles.optionContent}>
                  <Text style={styles.optionTitle}>Historial de Estudios</Text>
                  <Text style={styles.optionSub}>Resultados, reportes y archivos descargables</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
              </TouchableOpacity>

              <View style={styles.groupSeparator} />

              <TouchableOpacity
                style={styles.optionRow}
                onPress={() => {
                  setModalCitas(true);
                  cargarMisCitas();
                }}
                activeOpacity={0.7}
              >
                <View style={[styles.iconBox, { backgroundColor: "#FEF3C7" }]}>
                  <Ionicons name="calendar" size={22} color="#D97706" />
                </View>
                <View style={styles.optionContent}>
                  <Text style={styles.optionTitle}>Agendar Cita</Text>
                  <Text style={styles.optionSub}>Pre-agenda tu estudio clínico en sucursal</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            {/* GRUPO 2: BENEFICIOS Y CUENTA */}
            <Text style={styles.groupHeading}>BENEFICIOS Y CUENTA</Text>
            <View style={styles.cardGroup}>
              <TouchableOpacity
                style={styles.optionRow}
                onPress={() => navigation.navigate("PromoDesc")}
                activeOpacity={0.7}
              >
                <View style={[styles.iconBox, { backgroundColor: "#FEF2F2" }]}>
                  <Ionicons name="pricetag-outline" size={22} color="#DC2626" />
                </View>
                <View style={styles.optionContent}>
                  <Text style={styles.optionTitle}>Promociones y Descuentos</Text>
                  <Text style={styles.optionSub}>Cupones digitales y tarifas especiales</Text>
                </View>
                <View style={styles.hotBadge}>
                  <Text style={styles.hotBadgeText}>HOT</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
              </TouchableOpacity>

              <View style={styles.groupSeparator} />

              <TouchableOpacity
                style={styles.optionRow}
                onPress={() => navigation.navigate("Datos Personales")}
                activeOpacity={0.7}
              >
                <View style={[styles.iconBox, { backgroundColor: "#F5F3FF" }]}>
                  <Ionicons name="person-outline" size={22} color="#7C3AED" />
                </View>
                <View style={styles.optionContent}>
                  <Text style={styles.optionTitle}>Datos de la Cuenta</Text>
                  <Text style={styles.optionSub}>Información personal y de contacto</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            {/* GRUPO 3: ATENCIÓN AL PACIENTE */}
            <Text style={styles.groupHeading}>ATENCIÓN Y CONTACTO</Text>
            <View style={styles.cardGroup}>
              <TouchableOpacity style={styles.optionRow} onPress={handleWhatsApp} activeOpacity={0.7}>
                <View style={[styles.iconBox, { backgroundColor: "#E8F8EE" }]}>
                  <Ionicons name="logo-whatsapp" size={22} color="#25D366" />
                </View>
                <View style={styles.optionContent}>
                  <Text style={styles.optionTitle}>¿Necesitas Cotizar?</Text>
                  <Text style={styles.optionSub}>Asistencia directa por WhatsApp</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
              </TouchableOpacity>

              <View style={styles.groupSeparator} />

              <TouchableOpacity
                style={styles.optionRow}
                onPress={() => Linking.openURL("https://www.mrimagenmedica.com.mx/sobre-nosotros/")}
                activeOpacity={0.7}
              >
                <View style={[styles.iconBox, { backgroundColor: "#F1F5F9" }]}>
                  <Ionicons name="information-circle-outline" size={22} color="#475569" />
                </View>
                <View style={styles.optionContent}>
                  <Text style={styles.optionTitle}>Sobre Nosotros</Text>
                  <Text style={styles.optionSub}>Conoce la red de clínicas Imagen Médica MRI</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
              </TouchableOpacity>
            </View>
          </Fragment>
        ) : (
          /* VISTA INVITADO / SIN SESIÓN */
          <View style={styles.guestContainer}>
            <View style={styles.guestIconCircle}>
              <Ionicons name="person-circle-outline" size={72} color="#000684" />
            </View>

            <View style={styles.guestBadge}>
              <Ionicons name="shield-checkmark" size={12} color="#000684" style={{ marginRight: 4 }} />
              <Text style={styles.guestBadgeText}>PORTAL DE PACIENTES</Text>
            </View>

            <Text style={styles.guestTitle}>Accede a tu Perfil Médico</Text>
            <Text style={styles.guestSub}>
              Inicia sesión para descargar tus resultados de laboratorio, consultar tu monedero y gestionar tus citas.
            </Text>

            {/* BENEFICIOS DEL PACIENTE */}
            <View style={styles.guestFeaturesCard}>
              <View style={styles.guestFeatureRow}>
                <Ionicons name="checkmark-circle" size={18} color="#137333" style={{ marginRight: 10 }} />
                <Text style={styles.guestFeatureText}>Historial de estudios y reportes descargables</Text>
              </View>
              <View style={styles.guestFeatureRow}>
                <Ionicons name="checkmark-circle" size={18} color="#137333" style={{ marginRight: 10 }} />
                <Text style={styles.guestFeatureText}>Monedero electrónico con saldo y descuentos</Text>
              </View>
              <View style={styles.guestFeatureRow}>
                <Ionicons name="checkmark-circle" size={18} color="#137333" style={{ marginRight: 10 }} />
                <Text style={styles.guestFeatureText}>Seguimiento de citas y órdenes médicas</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.btnGuestLogin}
              onPress={() => navigation.navigate("Cuenta")}
              activeOpacity={0.85}
            >
              <Ionicons name="log-in-outline" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
              <Text style={styles.btnGuestLoginText}>Iniciar Sesión</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.btnGuestRegister}
              onPress={() => navigation.navigate("CrearCuenta")}
              activeOpacity={0.8}
            >
              <Text style={styles.btnGuestRegisterText}>Crear una Cuenta Nueva</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F7F9FC",
  },

  // HEADER LOGUEADO
  profileHeader: {
    backgroundColor: "#000684",
    paddingHorizontal: 20,
    paddingTop: 45,
    paddingBottom: 24,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
  },
  profileHeaderTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  headerLogo: {
    width: 120,
    height: 48,
  },
  onlineBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#25D366",
    marginRight: 6,
  },
  onlineBadgeText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "600",
  },
  userInfoRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  userAvatarBox: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  greetingText: {
    fontSize: 13,
    color: "#DCE4F0",
  },
  userNameText: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginVertical: 2,
  },
  userCurpText: {
    fontSize: 12,
    color: "#CBD5E1",
  },

  // WIDGET MONEDERO
  walletWidgetCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    marginTop: -14,
    marginBottom: 16,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#CBE7D3",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  walletWidgetLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  walletIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#E8F8EE",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  walletWidgetLabel: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "500",
  },
  walletWidgetAmount: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#137333",
    marginTop: 1,
  },
  walletWidgetBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#E8F8EE",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  walletWidgetBtnText: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#137333",
    marginRight: 2,
  },

  // GRUPOS DE OPCIONES
  groupHeading: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#64748B",
    letterSpacing: 0.8,
    marginBottom: 8,
    marginTop: 10,
    marginLeft: 20,
  },
  cardGroup: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    overflow: "hidden",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    marginBottom: 12,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  optionContent: {
    flex: 1,
    marginRight: 8,
  },
  optionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#0F172A",
    marginBottom: 2,
  },
  optionSub: {
    fontSize: 12,
    color: "#64748B",
  },
  groupSeparator: {
    height: 1,
    backgroundColor: "#F1F5F9",
    marginLeft: 72,
  },
  hotBadge: {
    backgroundColor: "#FF3B30",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    marginRight: 6,
  },
  hotBadgeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "bold",
  },
  walletBadgeMini: {
    backgroundColor: "#E8F8EE",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    marginRight: 6,
  },
  walletBadgeMiniText: {
    color: "#137333",
    fontSize: 10,
    fontWeight: "bold",
  },

  // ESTILOS INVITADO
  guestContainer: {
    padding: 24,
    alignItems: "center",
    paddingTop: 50,
  },
  guestIconCircle: {
    marginBottom: 12,
  },
  guestBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EEF2FF",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 10,
  },
  guestBadgeText: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#000684",
    letterSpacing: 0.5,
  },
  guestTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#0F172A",
    marginBottom: 6,
    textAlign: "center",
  },
  guestSub: {
    fontSize: 13,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 18,
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  guestFeaturesCard: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 22,
  },
  guestFeatureRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  guestFeatureText: {
    fontSize: 13,
    color: "#334155",
    flex: 1,
  },
  btnGuestLogin: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#000684",
    width: "100%",
    paddingVertical: 14,
    borderRadius: 12,
    elevation: 3,
    shadowColor: "#000684",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    marginBottom: 12,
  },
  btnGuestLoginText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
  btnGuestRegister: {
    alignItems: "center",
    paddingVertical: 8,
  },
  btnGuestRegisterText: {
    color: "#0056BD",
    fontSize: 13,
    fontWeight: "600",
  },

  // MODALES
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCardLarge: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 22,
    width: "100%",
    maxHeight: "85%",
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  modalHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  modalIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#000684",
  },
  modalSubtitle: {
    fontSize: 11,
    color: "#64748B",
  },
  modalIconBoxBig: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "#E8F8EE",
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
    marginBottom: 12,
  },
  modalTitleCenter: {
    fontSize: 19,
    fontWeight: "bold",
    color: "#000684",
    textAlign: "center",
  },
  modalSubCenter: {
    fontSize: 12,
    color: "#64748B",
    textAlign: "center",
    marginBottom: 16,
  },
  cardItemCompra: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderColor: "#E2E8F0",
    borderWidth: 1,
  },
  compraHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  folioText: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "bold",
  },
  badgeEstatus: {
    backgroundColor: "#E8F8EE",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeEstatusText: {
    color: "#137333",
    fontSize: 10,
    fontWeight: "bold",
  },
  compraProductoTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#0F172A",
    marginBottom: 6,
  },
  compraFooterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  compraFechaText: {
    fontSize: 11,
    color: "#64748B",
  },
  compraPrecioText: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#000684",
  },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: 32,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#334155",
    marginTop: 10,
    marginBottom: 4,
  },
  emptyText: {
    fontSize: 12,
    color: "#64748B",
    textAlign: "center",
    paddingHorizontal: 20,
  },
  monederoCardBox: {
    backgroundColor: "#F0FDF4",
    padding: 16,
    borderRadius: 14,
    alignItems: "center",
    borderColor: "#BBF7D0",
    borderWidth: 1,
    marginBottom: 14,
  },
  monederoPuntosLabel: {
    fontSize: 11,
    color: "#15803D",
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  monederoPuntosValue: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#15803D",
    marginTop: 2,
  },
  monederoDivider: {
    height: 1,
    backgroundColor: "#BBF7D0",
    marginVertical: 10,
    width: "100%",
  },
  monederoPesosLabel: {
    fontSize: 11,
    color: "#000684",
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  monederoPesosValue: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#000684",
    marginTop: 2,
  },
  monederoTip: {
    flexDirection: "row",
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  monederoTipText: {
    flex: 1,
    fontSize: 12,
    color: "#1E40AF",
    lineHeight: 16,
  },
  citasTabContainer: {
    flexDirection: "row",
    backgroundColor: "#F1F5F9",
    borderRadius: 10,
    padding: 3,
    marginBottom: 14,
    width: "100%",
  },
  citasTabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: "center",
  },
  citasTabBtnActive: {
    backgroundColor: "#000684",
  },
  citasTabBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#64748B",
  },
  citasTabBtnTextActive: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  citaInfoPatient: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 10,
    padding: 10,
    marginBottom: 12,
  },
  citaInfoPatientTitle: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#94A3B8",
    letterSpacing: 0.5,
  },
  citaInfoPatientName: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#0F172A",
    marginTop: 2,
  },
  citaInfoPatientCurp: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
  },
  citaLabel: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#334155",
    marginBottom: 6,
  },
  citaInput: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: "#0F172A",
    marginBottom: 10,
  },
  citaChip: {
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginRight: 8,
  },
  citaChipActive: {
    backgroundColor: "#000684",
    borderColor: "#000684",
  },
  citaChipText: {
    fontSize: 12,
    color: "#475569",
    fontWeight: "500",
  },
  citaChipTextActive: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  citaChipMini: {
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  citaChipMiniActive: {
    backgroundColor: "#000684",
    borderColor: "#000684",
  },
  citaChipMiniText: {
    fontSize: 11,
    color: "#475569",
  },
  citaChipMiniTextActive: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  citaHourChip: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 6,
  },
  citaHourChipActive: {
    backgroundColor: "#000684",
    borderColor: "#000684",
  },
  citaHourChipText: {
    fontSize: 12,
    color: "#334155",
    fontWeight: "600",
  },
  citaHourChipTextActive: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  citaNoticeBox: {
    flexDirection: "row",
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#BFDBFE",
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
    alignItems: "center",
  },
  citaNoticeText: {
    flex: 1,
    fontSize: 11,
    color: "#1E40AF",
    lineHeight: 15,
  },
  btnAgendarCitaSubmit: {
    backgroundColor: "#000684",
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  btnAgendarCitaSubmitText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
  },
  citaCardItem: {
    backgroundColor: "#F8FAFC",
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  citaCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  citaCardFolio: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#64748B",
  },
  citaStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  citaStatusBadgeText: {
    fontSize: 10,
    fontWeight: "bold",
  },
  citaCardEstudio: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#0F172A",
    marginBottom: 4,
  },
  citaCardSucursal: {
    fontSize: 12,
    color: "#475569",
    marginBottom: 6,
  },
  citaCardFooter: {
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
    paddingTop: 6,
    marginTop: 2,
  },
  citaCardFecha: {
    fontSize: 11,
    fontWeight: "600",
    color: "#000684",
  },
  citaCardNotas: {
    fontSize: 11,
    color: "#0369A1",
    fontStyle: "italic",
    marginTop: 4,
    backgroundColor: "#E0F2FE",
    padding: 6,
    borderRadius: 6,
  },
  btnCerrarModal: {
    backgroundColor: "#000684",
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 6,
  },
  btnCerrarText: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 14,
  },
});

export default ProfileScreen;

