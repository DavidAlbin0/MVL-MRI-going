import React, { useState } from 'react';
import { SafeAreaView, StyleSheet, TextInput, Text, Button, Image, ScrollView } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { gql, useMutation } from '@apollo/client';
import { ApolloProvider } from '@apollo/client/react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import client from '../config/apollo';
import MriService from '../services/mriApi';

const AUTENTICAR_USER = gql`
  mutation autenticarUsuario($input: AutenticarInput)  {
    autenticarUsuario(input: $input){
      token
    }
  }
`;

const Settings = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mensaje, setMensaje] = useState(null); // Cambiado 'null' a null

  const navigation = useNavigation();

  const [autenticarUsuario] = useMutation(AUTENTICAR_USER);
 
  const handleSubmit = async () => {  
    if(email.trim() === '' || password === '') {
      setMensaje('Debes de completar todos los campos');
      return;
    }

    if(password.length < 6){
      setMensaje('El password debe de tener al menos 6 caracteres');
      return;
    }

    try {
      const { data } = await autenticarUsuario({
        variables: {
          input: {
            email: email.trim().toLowerCase(),
            password: password.trim(),
          },
        },
      });

      const token = data?.autenticarUsuario?.token;

      if (!token) {
        throw new Error('Credenciales incorrectas o servidor no disponible.');
      }

      setMensaje(null);
      await AsyncStorage.setItem('token', token);
      MriService.setAuthToken(token);

      navigation.navigate('Perfil');
      console.log('Token guardado con éxito en Login.js:', token);
      
    } catch (error) {
      console.log('Error login:', error);
      const msg = error.graphQLErrors?.[0]?.message || error.networkError?.message || error.message;
      setMensaje(msg || 'Error al iniciar sesión. Por favor, verifica tus credenciales.');
    }
  };

  return (
    <ApolloProvider client={client}>
      <SafeAreaView style={styles.background}>
        <ScrollView contentContainerStyle={styles.container}>
          <Image
            source={require('../assets/logos/logoph.png')}
            style={styles.imglogo}
          />
          <TextInput
            style={styles.input}
            autoCompleteType="email"
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="Correo@example.com"
            onChangeText={texto => setEmail(texto)}
          />
          <TextInput
            style={styles.input}
            secureTextEntry={true}
            placeholder="Contraseña"
            onChangeText={texto => setPassword(texto)}
          />
          <Button
            title="Iniciar Sesión"
            color="#0086BD"
            style={styles.button}
            onPress={() => handleSubmit()}
          />
          <Text style={styles.crear}>¿Olvidaste tu contraseña?</Text>
          <Text style={styles.crear} onPress={() => navigation.navigate('CrearCuenta')}>Crear Cuenta</Text>
          {mensaje && <Text style={styles.error}>{mensaje}</Text>}
        </ScrollView>
      </SafeAreaView>
    </ApolloProvider>
  );
};

const styles = StyleSheet.create({
  input: {
    height: 40,
    margin: 12,
    borderWidth: 1,
    padding: 10,
    backgroundColor: '#FFFFFF',
  },
  button: {
    height: 30,
    margin: 22,
    backgroundColor: '#FFFFFF',
  },
  imglogo: {
    width: 130,
    height: 65,
    marginStart: 135,
    marginVertical: 0,
    backgroundColor: '#FFFFFF',
  },
  container: {
    flexGrow: 1, // Agregado para permitir que ScrollView se expanda verticalmente
    backgroundColor: '#FFFFFF',
    alignItems: 'center', // Centra los elementos verticalmente
    justifyContent: 'center', // Centra los elementos horizontalmente
  },
  crear: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 30,
    backgroundColor: '#FFFFFF',
  },
  background: {
    flex: 1, // Cambiado a 'flex: 1' para que el fondo ocupe toda la pantalla
    backgroundColor: '#FFFFFF',
  },
  error: {
    color: 'red',
    marginTop: 10,
    textAlign: 'center',
  },
});

export default Settings;
