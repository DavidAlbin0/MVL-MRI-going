import React, { useState, useEffect, useRef, useCallback } from "react";
import * as Location from "expo-location";
import {
  Button,
  Dimensions,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  Linking,
  View,
  Modal,
} from "react-native";
import Carousel from "react-native-snap-carousel";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import carouselService, { DEFAULT_CAROUSEL_DATA } from "../services/carouselService";
import MriService from "../services/mriApi";

const GOOGLE_MAPS_KEY = "AIzaSyAiWGXT0nzkQepeXYBnAcBf7fJdaq99Neo";
const MAP_OVERVIEW_URL =
  `https://maps.googleapis.com/maps/api/staticmap?center=18.82,-99.13&zoom=10&size=650x420&scale=2&maptype=roadmap&markers=color:red%7Clabel:C%7C18.925979,-99.228794&markers=color:blue%7Clabel:J%7C18.898535,-99.171207&markers=color:blue%7Clabel:U%7C18.816393,-98.948435&markers=color:blue%7Clabel:O%7C18.617170,-99.192552&key=${GOOGLE_MAPS_KEY}`;

const SUCURSALES_STATIC = [
  {
    id: "cuernavaca",
    title: "Cuernavaca (Matriz)",
    shortName: "Cuernavaca",
    description: "Av. Cuauhtémoc, Cantarranas",
    address: "Av. Cuauhtémoc #100, Col. Cantarranas, Cuernavaca, Morelos",
    phone: "777 362 0260",
    horario: "Lun a Vie: 7:00 am - 8:00 pm | Sáb: 7:00 am - 3:00 pm",
    badge: "Matriz Principal",
    latlng: { latitude: 18.925978915069365, longitude: -99.22879388097707 },
    mapUrl:
      `https://maps.googleapis.com/maps/api/staticmap?center=18.925979,-99.228794&zoom=16&size=650x420&scale=2&maptype=roadmap&markers=color:red%7C18.925979,-99.228794&key=${GOOGLE_MAPS_KEY}`,
  },
  {
    id: "jiutepec",
    title: "Jiutepec (Sucursal)",
    shortName: "Jiutepec",
    description: "Insurgentes, Jiutepec",
    address: "Av. Insurgentes #45, Col. Centro, Jiutepec, Morelos",
    phone: "777 319 7500",
    horario: "Lun a Vie: 7:00 am - 7:00 pm | Sáb: 7:00 am - 2:00 pm",
    badge: "Sucursal Oriente",
    latlng: { latitude: 18.898535, longitude: -99.171207 },
    mapUrl:
      `https://maps.googleapis.com/maps/api/staticmap?center=18.898535,-99.171207&zoom=16&size=650x420&scale=2&maptype=roadmap&markers=color:red%7C18.898535,-99.171207&key=${GOOGLE_MAPS_KEY}`,
  },
  {
    id: "cuautla",
    title: "Cuautla (Sucursal)",
    shortName: "Cuautla",
    description: "Centro, Cuautla",
    address: "Calle Batalla 19 de Febrero #30, Centro, Cuautla, Morelos",
    phone: "735 354 5020",
    horario: "Lun a Sáb: 7:00 am - 3:00 pm",
    badge: "Sucursal Cuautla",
    latlng: { latitude: 18.816393, longitude: -98.948435 },
    mapUrl:
      `https://maps.googleapis.com/maps/api/staticmap?center=18.816393,-98.948435&zoom=16&size=650x420&scale=2&maptype=roadmap&markers=color:red%7C18.816393,-98.948435&key=${GOOGLE_MAPS_KEY}`,
  },
  {
    id: "jojutla",
    title: "Jojutla (Sucursal)",
    shortName: "Jojutla",
    description: "Centro, Jojutla",
    address: "Calle Zayas Enríquez #202, Col. Centro, Jojutla, Morelos",
    phone: "734 342 8110",
    horario: "Lun a Sáb: 7:00 am - 3:00 pm",
    badge: "Sucursal Sur",
    latlng: { latitude: 18.617170, longitude: -99.192552 },
    mapUrl:
      `https://maps.googleapis.com/maps/api/staticmap?center=18.617170,-99.192552&zoom=16&size=650x420&scale=2&maptype=roadmap&markers=color:red%7C18.617170,-99.192552&key=${GOOGLE_MAPS_KEY}`,
  },
];

const HomeScreen = () => {
  const carouselRef = useRef(null);
  const mapRef = useRef(null);
  const [isCarouselSnapping, setCarouselSnapping] = useState(false);
  const navigation = useNavigation();
  const [origin, setOrigin] = useState(null);
  const scrollViewRef = useRef(null);
  const [token, setToken] = useState(null);

  const [selectedBranch, setSelectedBranch] = useState(null); // null = todas
  const [modalSucursales, setModalSucursales] = useState(false);
  const [modalLoginPromo, setModalLoginPromo] = useState(false);
  const [refreshKey, setRefreshKey] = useState(Date.now());
  const [carouselImages, setCarouselImages] = useState([]);

  const cargarCarrusel = useCallback(async () => {
    try {
      const imagenes = await MriService.getBanners();
      setCarouselImages(Array.isArray(imagenes) ? imagenes : []);
    } catch (err) {
      console.warn("Error cargando carrusel:", err);
      setCarouselImages([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      cargarCarrusel();
      setRefreshKey(Date.now());
    }, [cargarCarrusel])
  );

  useEffect(() => {
    setRefreshKey(Date.now());
    setTimeout(() => {
      getLocationPermission();
    }, 100);
  }, []);

  useEffect(() => {
    const getToken = async () => {
      try {
        const storedToken = await AsyncStorage.getItem("token");
        setToken(storedToken);
      } catch (error) {
        console.error("Error al obtener el token:", error);
      }
    };
    getToken();
    const interval = setInterval(getToken, 5000);
    return () => clearInterval(interval);
  }, []);

  const getLocationPermission = async () => {
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        return;
      }
      let location = await Location.getLastKnownPositionAsync({});
      if (!location) {
        location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Low,
        });
      }
      if (location && location.coords) {
        const currentLocation = {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        };
        setOrigin(currentLocation);
      }
    } catch (error) {
      console.log("Error al obtener ubicación:", error);
    }
  };

  const handleWhatsApp = () => {
    const phoneNumber = "+52 1 777 362 0260";
    const message =
      "¡Hola! Estoy utilizando tu Aplicación Móvil y quiero cotizar un servicio";
    const url = `whatsapp://send?phone=${phoneNumber}&text=${encodeURIComponent(
      message
    )}`;
    Linking.openURL(url).catch((err) => console.log("Error al abrir WhatsApp:", err));
  };

  const handlePress = () => {
    navigation.navigate("HistorialStudio");
  };

  const handleOpenPromo = () => {
    if (token) {
      navigation.navigate("PromoDesc");
    } else {
      setModalLoginPromo(true);
    }
  };

  const handleScrollToSucursales = () => {
    setModalSucursales(true);
  };

  const handleSelectBranch = (branch) => {
    setSelectedBranch(branch);
    setModalSucursales(false);

    if (mapRef.current) {
      if (branch) {
        mapRef.current.animateToRegion({
          latitude: branch.latlng.latitude,
          longitude: branch.latlng.longitude,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        }, 600);
      } else {
        mapRef.current.animateToRegion({
          latitude: 18.82,
          longitude: -99.13,
          latitudeDelta: 0.45,
          longitudeDelta: 0.45,
        }, 600);
      }
    }

    setTimeout(() => {
      if (scrollViewRef.current) {
        scrollViewRef.current.scrollTo({
          y: 620,
          animated: true,
        });
      }
    }, 150);
  };

  const handleCentrarMiUbicacion = async () => {
    try {
      if (origin && mapRef.current) {
        mapRef.current.animateToRegion(
          {
            latitude: origin.latitude,
            longitude: origin.longitude,
            latitudeDelta: 0.03,
            longitudeDelta: 0.03,
          },
          700
        );
      } else {
        await getLocationPermission();
        if (origin && mapRef.current) {
          mapRef.current.animateToRegion(
            {
              latitude: origin.latitude,
              longitude: origin.longitude,
              latitudeDelta: 0.03,
              longitudeDelta: 0.03,
            },
            700
          );
        }
      }
    } catch (e) {
      console.log("Error al centrar mi ubicación:", e);
    }
  };

  const handleNavegarSucursal = (branch) => {
    if (!branch) return;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${branch.latlng.latitude},${branch.latlng.longitude}`;
    Linking.openURL(url);
  };

  const handleLlamarSucursal = (phone) => {
    if (!phone) return;
    Linking.openURL(`tel:${phone.replace(/\s+/g, "")}`);
  };

  const handleWhatsAppSucursal = (branch) => {
    const phoneNumber = "+52 1 777 362 0260";
    const branchName = branch ? branch.title : "Imagen Médica MRI";
    const message = `¡Hola! Me gustaría cotizar o solicitar informes para la sucursal *${branchName}*.`;
    const url = `whatsapp://send?phone=${phoneNumber}&text=${encodeURIComponent(message)}`;
    Linking.openURL(url).catch(() => {
      Linking.openURL(`https://wa.me/5217773620260?text=${encodeURIComponent(message)}`);
    });
  };

  const handleSnapToItem = () => {
    if (carouselRef.current && isCarouselSnapping) {
      setTimeout(() => {
        carouselRef.current.snapToItem(0);
        setCarouselSnapping(false);
      }, 5000);
    }
  };

  const _renderItem = ({ item }) => {
    const imageUrl = item?.image || item?.imageUri;
    if (!imageUrl) return null;
    const connector = imageUrl.includes('?') ? '&' : '?';
    return (
      <SafeAreaView>
        <Image
          source={{ uri: `${imageUrl}${connector}${refreshKey}` }}
          style={{
            height: Dimensions.get("window").width * 0.65,
            width: Dimensions.get("window").width,
            resizeMode: "cover",
          }}
        />
      </SafeAreaView>
    );
  };

  return (
    <SafeAreaView style={styles.colordelfondo}>
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView ref={scrollViewRef}>
          {/* Header Logo ALIGNED LEFT */}
          <SafeAreaView style={styles.container}>
            <Image
              source={require("../assets/logos/logoph.png")}
              style={styles.mid}
            />
          </SafeAreaView>

          {/* Carousel: se muestra únicamente si el microservicio tiene al menos 1 banner */}
          {carouselImages && carouselImages.length > 0 && (
            <SafeAreaView style={styles.backg}>
              <Carousel
                ref={carouselRef}
                data={carouselImages}
                renderItem={_renderItem}
                sliderWidth={Dimensions.get("window").width}
                itemWidth={Dimensions.get("window").width}
                autoplay={carouselImages.length > 1}
                autoplayInterval={4000}
                loop={carouselImages.length > 1}
                lockScrollWhileSnapping={true}
                onSnapToItem={handleSnapToItem}
              />
            </SafeAreaView>
          )}

          {/* Compact Green WhatsApp Button */}
          <View style={styles.whaty}>
            <TouchableOpacity style={styles.botonwhat} onPress={handleWhatsApp}>
              <View style={styles.whatsappContainer}>
                <Ionicons name="logo-whatsapp" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                <Text style={styles.subtitulowhats}>
                  ¿Necesitas Cotizar? Cotiza vía WhatsApp
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Bienvenido Section */}
          <SafeAreaView style={{ marginTop: 5 }}>
            <SafeAreaView style={styles.tituloBienvenido}>
              <Text style={styles.subtitulo1}>¡BIENVENIDO!</Text>
            </SafeAreaView>

            <SafeAreaView style={styles.flexIcon}>
              <TouchableOpacity
                style={styles.imageContainer}
                onPress={handleScrollToSucursales}
              >
                <Image
                  source={require("../assets/iconos/Ubicaciones.png")}
                  style={styles.imageNav}
                />
                <Text style={{ marginTop: 6, fontWeight: "600", color: "#333" }}>Sucursales</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.imageContainer}
                onPress={() => navigation.navigate("AllProducts")}
              >
                <Image
                  source={require("../assets/iconos/Estetoscopio.png")}
                  style={styles.imageNav}
                />
                <Text style={{ marginTop: 6, fontWeight: "600", color: "#333" }}>Servicios</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.imageContainer}
                onPress={handlePress}
              >
                <Image
                  source={require("../assets/iconos/Agenda.png")}
                  style={styles.imageNav}
                />
                <Text style={{ marginTop: 6, fontWeight: "600", color: "#333" }}>Resultados</Text>
              </TouchableOpacity>
            </SafeAreaView>

            {/* Banner de Promociones y Descuentos */}
            <TouchableOpacity
              style={styles.promoBannerHome}
              onPress={handleOpenPromo}
              activeOpacity={0.88}
            >
              <View style={styles.promoBannerLeft}>
                <View style={styles.promoTagHome}>
                  <Ionicons name="flame" size={12} color="#FFF" style={{ marginRight: 4 }} />
                  <Text style={styles.promoTagHomeText}>OFERTAS Y CUPONES</Text>
                </View>
                <Text style={styles.promoTitleHome}>Promociones y Descuentos</Text>
                <Text style={styles.promoSubHome}>Hasta 30% OFF en Resonancias, Check-ups y más →</Text>
              </View>
              <View style={styles.promoIconRight}>
                <Ionicons name="pricetag" size={24} color="#000684" />
              </View>
            </TouchableOpacity>
          </SafeAreaView>

          {/* Sucursales & Map */}
          <SafeAreaView style={styles.contaComp}>
            <SafeAreaView style={styles.tituloBanner}>
              <Text style={styles.subtitulo11}>
                ¿NO CONOCES TU SUCURSAL MÁS CERCANA?
              </Text>
              <Text style={styles.subtitulo2}>
                {selectedBranch ? `Mostrando: ${selectedBranch.title}` : "Encuéntrala aquí"}
              </Text>
            </SafeAreaView>

            {/* Chips selector de sucursales en el mapa */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.branchChipsScroll}
            >
              <TouchableOpacity
                style={[styles.branchChip, selectedBranch === null && styles.branchChipActive]}
                onPress={() => handleSelectBranch(null)}
                activeOpacity={0.75}
              >
                <Text style={[styles.branchChipText, selectedBranch === null && styles.branchChipTextActive]}>
                  Todas (4)
                </Text>
              </TouchableOpacity>
              {SUCURSALES_STATIC.map((sucursal) => {
                const isSelected = selectedBranch?.id === sucursal.id;
                return (
                  <TouchableOpacity
                    key={sucursal.id}
                    style={[styles.branchChip, isSelected && styles.branchChipActive]}
                    onPress={() => handleSelectBranch(sucursal)}
                    activeOpacity={0.75}
                  >
                    <Ionicons
                      name="location"
                      size={13}
                      color={isSelected ? "#FFFFFF" : "#000684"}
                      style={{ marginRight: 4 }}
                    />
                    <Text style={[styles.branchChipText, isSelected && styles.branchChipTextActive]}>
                      {sucursal.shortName}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* CONTENEDOR DEL MAPA REAL */}
            <View style={styles.realMapContainer}>
              {/* Barra superior con estado y botón reset */}
              <View style={styles.realMapTopBar}>
                <View style={styles.realMapBadge}>
                  <Ionicons name="map" size={14} color="#000684" style={{ marginRight: 6 }} />
                  <Text style={styles.realMapBadgeText}>
                    {selectedBranch ? selectedBranch.title : "Red Sucursales Morelos (4)"}
                  </Text>
                </View>
                {selectedBranch ? (
                  <TouchableOpacity
                    style={styles.realMapResetBtn}
                    onPress={() => handleSelectBranch(null)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="refresh-outline" size={12} color="#000684" style={{ marginRight: 4 }} />
                    <Text style={styles.realMapResetText}>Ver todas</Text>
                  </TouchableOpacity>
                ) : (
                  <Text style={styles.realMapHint}>Toca una sucursal arriba</Text>
                )}
              </View>

              {/* MAPA GOOGLE EN VIVO INTERACTIVO CON PINES Y CALLES REALES */}
              <View style={styles.realMapImageWrap}>
                <MapView
                  ref={mapRef}
                  provider={PROVIDER_GOOGLE}
                  style={styles.realMapImg}
                  initialRegion={{
                    latitude: 18.82,
                    longitude: -99.13,
                    latitudeDelta: 0.45,
                    longitudeDelta: 0.45,
                  }}
                  showsUserLocation={true}
                  showsMyLocationButton={false}
                  showsCompass={true}
                >
                  {/* Pines de Sucursales con Logo MRI personalizado */}
                  {SUCURSALES_STATIC.map((sucursal) => {
                    const isSelected = selectedBranch?.id === sucursal.id;
                    return (
                      <Marker
                        key={sucursal.id}
                        coordinate={sucursal.latlng}
                        title={sucursal.title}
                        description={sucursal.address}
                        onPress={() => handleSelectBranch(sucursal)}
                        anchor={{ x: 0.5, y: 1.0 }}
                      >
                        <View style={[styles.mriPinWrapper, isSelected && styles.mriPinWrapperSelected]}>
                          <View style={[styles.mriPinBadge, isSelected && styles.mriPinBadgeSelected]}>
                            <Image
                              source={require("../assets/iconos/IMAGENLOGOMRISUC.png")}
                              style={styles.mriPinImg}
                              resizeMode="contain"
                            />
                          </View>
                          <View style={[styles.mriPinPointer, isSelected && styles.mriPinPointerSelected]} />
                        </View>
                      </Marker>
                    );
                  })}

                  {/* Ubicación actual de la persona en color verde esmeralda */}
                  {origin && (
                    <Marker
                      coordinate={origin}
                      title="Tu Ubicación Actual"
                      description="Te encuentras aquí"
                      anchor={{ x: 0.5, y: 0.5 }}
                    >
                      <View style={styles.userPinWrapper}>
                        <View style={styles.userPinHalo} />
                        <View style={styles.userPinDot}>
                          <Ionicons name="person" size={12} color="#FFFFFF" />
                        </View>
                      </View>
                    </Marker>
                  )}
                </MapView>

                {/* Badge indicadora sobre el mapa */}
                <View style={styles.mapPinOverlay}>
                  <Ionicons name="location" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
                  <Text style={styles.mapPinOverlayText}>
                    {selectedBranch ? selectedBranch.shortName : "4 Sucursales Google Maps"}
                  </Text>
                </View>

                {/* Botón flotante para centrar en mi ubicación (verde) */}
                <TouchableOpacity
                  style={styles.mapBtnUserLocation}
                  activeOpacity={0.85}
                  onPress={handleCentrarMiUbicacion}
                >
                  <Ionicons name="locate" size={20} color="#059669" />
                </TouchableOpacity>

                {/* Botón flotante para abrir ruta real en Google Maps */}
                <TouchableOpacity
                  style={styles.mapOpenGpsFloating}
                  activeOpacity={0.88}
                  onPress={() => {
                    const target = selectedBranch || SUCURSALES_STATIC[0];
                    handleNavegarSucursal(target);
                  }}
                >
                  <Ionicons name="navigate-circle" size={17} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.mapOpenGpsFloatingText}>
                    {selectedBranch
                      ? `Cómo llegar a ${selectedBranch.shortName} (GPS)`
                      : "Abrir Matriz en Google Maps"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Tarjeta de información de la sucursal seleccionada */}
            {selectedBranch && (
              <View style={styles.branchCard}>
                <View style={styles.branchCardHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.branchCardTitle}>{selectedBranch.title}</Text>
                    <View style={styles.branchBadgeRow}>
                      <View style={styles.branchBadge}>
                        <Text style={styles.branchBadgeText}>{selectedBranch.badge}</Text>
                      </View>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={styles.branchCloseSelect}
                    onPress={() => handleSelectBranch(null)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Text style={styles.branchCloseSelectText}>Ver todas</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.branchInfoRow}>
                  <Ionicons name="location-outline" size={17} color="#000684" style={{ marginRight: 8, marginTop: 1 }} />
                  <Text style={styles.branchInfoText}>{selectedBranch.address}</Text>
                </View>

                <View style={styles.branchInfoRow}>
                  <Ionicons name="time-outline" size={17} color="#000684" style={{ marginRight: 8, marginTop: 1 }} />
                  <Text style={styles.branchInfoText}>{selectedBranch.horario}</Text>
                </View>

                <View style={styles.branchInfoRow}>
                  <Ionicons name="call-outline" size={17} color="#000684" style={{ marginRight: 8, marginTop: 1 }} />
                  <Text style={styles.branchInfoText}>{selectedBranch.phone}</Text>
                </View>

                {/* Botones de acción rápida */}
                <View style={styles.branchActionsRow}>
                  <TouchableOpacity
                    style={styles.btnNavigate}
                    onPress={() => handleNavegarSucursal(selectedBranch)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="navigate" size={14} color="#FFFFFF" style={{ marginRight: 5 }} />
                    <Text style={styles.btnNavigateText}>Cómo Llegar</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.btnCall}
                    onPress={() => handleLlamarSucursal(selectedBranch.phone)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="call" size={14} color="#000684" style={{ marginRight: 5 }} />
                    <Text style={styles.btnCallText}>Llamar</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.btnBranchWhatsApp}
                    onPress={() => handleWhatsAppSucursal(selectedBranch)}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="logo-whatsapp" size={16} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Prompt cuando no hay sucursal seleccionada */}
            {!selectedBranch && (
              <View style={styles.branchEmptyPrompt}>
                <Ionicons name="information-circle-outline" size={20} color="#000684" style={{ marginRight: 8, marginTop: 1 }} />
                <Text style={styles.branchEmptyPromptText}>
                  Toca una sucursal en el mapa o en los botones para consultar horarios, teléfono y cómo llegar.
                </Text>
              </View>
            )}

            <Text style={styles.calidadCalid}>
              Calidad y calidez, para tu salud{" "}
            </Text>
          </SafeAreaView>
        </ScrollView>

        {/* MODAL SELECTOR DE SUCURSALES */}
        <Modal
          visible={modalSucursales}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setModalSucursales(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalSucursalContent}>
              <View style={styles.modalSucursalHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalSucursalTitle}>Nuestras Sucursales</Text>
                  <Text style={styles.modalSucursalSub}>
                    Selecciona una para ver su ubicación en el mapa
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.modalCloseBtn}
                  onPress={() => setModalSucursales(false)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons name="close" size={24} color="#333" />
                </TouchableOpacity>
              </View>

              <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
                {SUCURSALES_STATIC.map((sucursal) => {
                  const isSelected = selectedBranch?.id === sucursal.id;
                  return (
                    <TouchableOpacity
                      key={sucursal.id}
                      style={[styles.sucursalModalItem, isSelected && styles.sucursalModalItemActive]}
                      onPress={() => handleSelectBranch(sucursal)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.sucursalItemIconBox}>
                        <Ionicons name="location" size={22} color="#000684" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: "row", alignItems: "center" }}>
                          <Text style={styles.sucursalItemTitle}>{sucursal.title}</Text>
                          <View style={styles.sucursalItemBadge}>
                            <Text style={styles.sucursalItemBadgeText}>{sucursal.badge}</Text>
                          </View>
                        </View>
                        <Text style={styles.sucursalItemAddress} numberOfLines={2}>
                          {sucursal.address}
                        </Text>
                        <Text style={styles.sucursalItemHours}>
                          🕒 {sucursal.horario}
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" size={20} color="#000684" />
                    </TouchableOpacity>
                  );
                })}

                <TouchableOpacity
                  style={styles.btnVerTodasModal}
                  onPress={() => handleSelectBranch(null)}
                  activeOpacity={0.8}
                >
                  <Ionicons name="map-outline" size={18} color="#000684" style={{ marginRight: 8 }} />
                  <Text style={styles.btnVerTodasModalText}>Ver todas las sucursales en el mapa</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* MODAL INICIO DE SESIÓN REQUERIDO PARA PROMOCIONES */}
        <Modal
          visible={modalLoginPromo}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setModalLoginPromo(false)}
        >
          <View style={styles.modalCenterOverlay}>
            <View style={styles.promoModalBox}>
              <View style={styles.promoModalIconCircle}>
                <Ionicons name="pricetag" size={30} color="#000684" />
              </View>
              <Text style={styles.promoModalTitle}>Inicia Sesión Requerido</Text>
              <Text style={styles.promoModalDesc}>
                Para consultar las promociones, cupones y descuentos exclusivos de Imagen Médica MRI, es necesario que inicies sesión con tu cuenta de paciente.
              </Text>

              <TouchableOpacity
                style={styles.promoModalBtnLogin}
                onPress={() => {
                  setModalLoginPromo(false);
                  navigation.navigate("Configuracion");
                }}
                activeOpacity={0.85}
              >
                <Ionicons name="log-in-outline" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={styles.promoModalBtnLoginText}>Iniciar Sesión</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.promoModalBtnCancel}
                onPress={() => setModalLoginPromo(false)}
                activeOpacity={0.7}
              >
                <Text style={styles.promoModalBtnCancelText}>Continuar explorando</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#ffffff",
    height: 65,
    marginTop: 35,
    marginBottom: 5,
    justifyContent: "center",
    alignItems: "flex-start",
  },
  colordelfondo: {
    backgroundColor: "#ffffff",
    flex: 1,
  },
  mid: {
    height: 60,
    width: 120,
    marginStart: 15,
    resizeMode: "contain",
  },
  tituloBienvenido: {
    backgroundColor: "#000684",
    minHeight: 48,
    marginHorizontal: 25,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  tituloBanner: {
    backgroundColor: "#000684",
    minHeight: 60,
    marginHorizontal: 25,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  backg: {
    backgroundColor: "#ffffff",
  },
  // ESTILOS MAPA REAL (react-native-maps)
  realMapContainer: {
    width: "92%",
    alignSelf: "center",
    marginTop: 15,
    marginBottom: 8,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#CBDCF0",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    overflow: "hidden",
  },
  realMapTopBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "#F8FAFC",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  realMapBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EEF2FF",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 6,
  },
  realMapBadgeText: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#000684",
  },
  realMapResetBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#CBDCF0",
  },
  realMapResetText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#000684",
  },
  realMapHint: {
    fontSize: 11,
    color: "#64748B",
  },
  realMapImageWrap: {
    width: "100%",
    height: 330,
    position: "relative",
    backgroundColor: "#E2E8F0",
    overflow: "hidden",
  },
  realMapImg: {
    width: "100%",
    height: "100%",
  },
  mapPinOverlay: {
    position: "absolute",
    top: 12,
    left: 12,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#000684",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  mapPinOverlayText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "bold",
  },
  mapOpenGpsFloating: {
    position: "absolute",
    bottom: 12,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#000684",
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  mapOpenGpsFloatingText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "bold",
  },
  mapBtnUserLocation: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  // PINES PERSONALIZADOS CON LOGO MRI
  mriPinWrapper: {
    alignItems: "center",
    justifyContent: "center",
  },
  mriPinWrapperSelected: {
    transform: [{ scale: 1.15 }],
  },
  mriPinBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#FFFFFF",
    borderWidth: 2,
    borderColor: "#000684",
    justifyContent: "center",
    alignItems: "center",
    elevation: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
  },
  mriPinBadgeSelected: {
    borderColor: "#E11D48",
    backgroundColor: "#FFF1F2",
    borderWidth: 2.5,
  },
  mriPinImg: {
    width: 25,
    height: 25,
  },
  mriPinPointer: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 7,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: "#000684",
    alignSelf: "center",
    marginTop: -1,
  },
  mriPinPointerSelected: {
    borderTopColor: "#E11D48",
  },

  // UBICACION DEL USUARIO (COLOR VERDE ESMERALDA)
  userPinWrapper: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  userPinHalo: {
    position: "absolute",
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(16, 185, 129, 0.25)",
    borderWidth: 1.5,
    borderColor: "rgba(16, 185, 129, 0.6)",
  },
  userPinDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#10B981",
    borderWidth: 2,
    borderColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
  },

  // PROMPT CUANDO NO HAY SUCURSAL
  branchEmptyPrompt: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0F4FA",
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#D2E0F2",
  },
  branchEmptyPromptText: {
    flex: 1,
    fontSize: 12,
    color: "#4A5568",
    lineHeight: 17,
  },
  subtitulo1: {
    textAlign: "center",
    textTransform: "uppercase",
    fontSize: 18,
    color: "#ffffff",
    fontWeight: "bold",
    letterSpacing: 1,
  },
  subtitulo11: {
    textAlign: "center",
    textTransform: "uppercase",
    fontSize: 13,
    color: "#ffffff",
    fontWeight: "bold",
    lineHeight: 18,
  },
  subtitulo2: {
    textAlign: "center",
    fontSize: 13,
    color: "#E0E0E0",
    marginTop: 3,
  },
  whaty: {
    marginVertical: 12,
    alignItems: "center",
  },
  botonwhat: {
    backgroundColor: "#25D366",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 3,
  },
  whatsappContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  subtitulowhats: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 13,
  },
  flexIcon: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    backgroundColor: "#ffffff",
    marginTop: 25,
    marginBottom: 10,
  },
  imageContainer: {
    flex: 1,
    alignItems: "center",
  },
  imageNav: {
    height: 70,
    width: 70,
    resizeMode: "contain",
  },
  calidadCalid: {
    textAlign: "center",
    fontSize: 15,
    color: "#0056BD",
    fontWeight: "600",
    marginTop: 15,
    marginBottom: 25,
  },
  contaComp: {
    marginTop: 20,
  },
  promoBannerHome: {
    marginHorizontal: 16,
    marginTop: 15,
    marginBottom: 5,
    padding: 14,
    backgroundColor: "#F0F4FA",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#D2E0F2",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#000684",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  promoBannerLeft: {
    flex: 1,
    paddingRight: 10,
  },
  promoTagHome: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "#FF3B30",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    marginBottom: 4,
  },
  promoTagHomeText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "bold",
    letterSpacing: 0.5,
  },
  promoTitleHome: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#000684",
  },
  promoSubHome: {
    fontSize: 12,
    color: "#4A5568",
    marginTop: 2,
  },
  promoIconRight: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#D2E0F2",
  },

  // CHIPS SELECTOR DE SUCURSALES
  branchChipsScroll: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: "center",
  },
  branchChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0F4FA",
    borderWidth: 1,
    borderColor: "#CBDCF0",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    marginRight: 8,
  },
  branchChipActive: {
    backgroundColor: "#000684",
    borderColor: "#000684",
  },
  branchChipText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#000684",
  },
  branchChipTextActive: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },

  // TARJETA DE SUCURSAL SELECCIONADA
  branchCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
  },
  branchCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 10,
  },
  branchCardTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#0F172A",
  },
  branchBadgeRow: {
    marginTop: 3,
  },
  branchBadge: {
    backgroundColor: "#EEF2FF",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: "flex-start",
  },
  branchBadgeText: {
    fontSize: 11,
    color: "#000684",
    fontWeight: "600",
  },
  branchCloseSelect: {
    backgroundColor: "#F1F5F9",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  branchCloseSelectText: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "600",
  },
  branchInfoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 6,
  },
  branchInfoText: {
    flex: 1,
    fontSize: 12,
    color: "#334155",
    lineHeight: 18,
  },
  branchActionsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
  },
  btnNavigate: {
    flex: 1.2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#000684",
    paddingVertical: 9,
    borderRadius: 8,
  },
  btnNavigateText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "bold",
  },
  btnCall: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F0F4FA",
    borderWidth: 1,
    borderColor: "#CBDCF0",
    paddingVertical: 9,
    borderRadius: 8,
  },
  btnCallText: {
    color: "#000684",
    fontSize: 12,
    fontWeight: "600",
  },
  btnBranchWhatsApp: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: "#25D366",
    justifyContent: "center",
    alignItems: "center",
  },

  // MODAL SUCURSALES
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "flex-end",
  },
  modalSucursalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    paddingBottom: 28,
    maxHeight: "85%",
  },
  modalSucursalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  modalSucursalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#000684",
  },
  modalSucursalSub: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  modalCloseBtn: {
    padding: 4,
  },
  sucursalModalItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  sucursalModalItemActive: {
    borderColor: "#000684",
    backgroundColor: "#EEF2FF",
  },
  sucursalItemIconBox: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  sucursalItemTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#0F172A",
    marginRight: 6,
  },
  sucursalItemBadge: {
    backgroundColor: "#E2E8F0",
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 4,
  },
  sucursalItemBadgeText: {
    fontSize: 10,
    color: "#475569",
    fontWeight: "600",
  },
  sucursalItemAddress: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
    lineHeight: 16,
  },
  sucursalItemHours: {
    fontSize: 11,
    color: "#000684",
    marginTop: 3,
  },
  btnVerTodasModal: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    backgroundColor: "#F0F4FA",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#CBDCF0",
    marginTop: 6,
  },
  btnVerTodasModalText: {
    color: "#000684",
    fontSize: 13,
    fontWeight: "bold",
  },

  // MODAL PROMO LOGIN
  modalCenterOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  promoModalBox: {
    backgroundColor: "#FFFFFF",
    width: "100%",
    maxWidth: 340,
    borderRadius: 20,
    padding: 22,
    alignItems: "center",
    elevation: 6,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  promoModalIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#EEF2FF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  promoModalTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#0F172A",
    textAlign: "center",
    marginBottom: 8,
  },
  promoModalDesc: {
    fontSize: 13,
    color: "#475569",
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 20,
  },
  promoModalBtnLogin: {
    backgroundColor: "#000684",
    width: "100%",
    paddingVertical: 12,
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  promoModalBtnLoginText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
  },
  promoModalBtnCancel: {
    paddingVertical: 10,
    width: "100%",
    alignItems: "center",
  },
  promoModalBtnCancelText: {
    color: "#64748B",
    fontSize: 13,
    fontWeight: "500",
  },
});

export default HomeScreen;
