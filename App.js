import React from 'react';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RobotProvider } from './src/context/RobotContext';
import HomeScreen from './src/screens/HomeScreen';
import ScanScreen from './src/screens/ScanScreen';
import WifiSetupScreen from './src/screens/WifiSetupScreen';
import ApiKeyScreen from './src/screens/ApiKeyScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import DevicesScreen from './src/screens/DevicesScreen';
import RobotControlScreen from './src/screens/RobotControlScreen';

const Stack = createNativeStackNavigator();

const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: '#121212',
    card: '#1E1E1E',
    text: '#FFFFFF',
    border: '#2A2A2A',
  },
};

export default function App() {
  return (
    <RobotProvider>
      <NavigationContainer theme={navTheme}>
        <Stack.Navigator
          initialRouteName="Home"
          screenOptions={{
            headerStyle: { backgroundColor: '#1E1E1E' },
            headerTintColor: '#FFF',
          }}
        >
          <Stack.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Scan" component={ScanScreen} />
          <Stack.Screen name="WifiSetup" component={WifiSetupScreen} options={{ title: 'WiFi Setup' }} />
          <Stack.Screen name="ApiKey" component={ApiKeyScreen} options={{ title: 'Robot IP' }} />
          <Stack.Screen name="Devices" component={DevicesScreen} options={{ title: 'Mes Robots' }} />
          <Stack.Screen name="Dashboard" component={DashboardScreen} />
          <Stack.Screen name="RobotControl" component={RobotControlScreen} options={{ headerShown: false }} />
          <Stack.Screen name="History" component={HistoryScreen} options={{ title: 'Historique' }} />
        </Stack.Navigator>
      </NavigationContainer>
    </RobotProvider>
  );
}