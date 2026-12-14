import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  AtkinsonHyperlegibleNext_400Regular,
  AtkinsonHyperlegibleNext_600SemiBold,
} from '@expo-google-fonts/atkinson-hyperlegible-next';
import { Lexend_400Regular, Lexend_600SemiBold } from '@expo-google-fonts/lexend';
import { Nunito_700Bold, Nunito_800ExtraBold } from '@expo-google-fonts/nunito';
import type { RootStackParamList } from './navigation/types';
import { ChildHomeScreen } from './screens/ChildHomeScreen';
import { GuardianQuickScreen } from './screens/GuardianQuickScreen';
import { ProfileSelectorScreen } from './screens/ProfileSelectorScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function App() {
  const [fontsLoaded] = useFonts({
    Nunito_700Bold,
    Nunito_800ExtraBold,
    AtkinsonHyperlegibleNext_400Regular,
    AtkinsonHyperlegibleNext_600SemiBold,
    Lexend_400Regular,
    Lexend_600SemiBold,
  });

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" accessibilityLabel="Carregando fontes" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar style="auto" />
        <Stack.Navigator initialRouteName="ProfileSelector">
          <Stack.Screen
            name="ProfileSelector"
            component={ProfileSelectorScreen}
            options={{ title: 'Autonominhos' }}
          />
          <Stack.Screen
            name="ChildHome"
            component={ChildHomeScreen}
            options={{ title: 'Meu Dia' }}
          />
          <Stack.Screen
            name="GuardianQuick"
            component={GuardianQuickScreen}
            options={{ title: 'Área dos Pais' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
