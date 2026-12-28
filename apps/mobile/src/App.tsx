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
import { useMobileAccessibility } from './accessibility/AccessibilityProvider';
import type { RootStackParamList } from './navigation/types';
import { ChildHomeScreen } from './screens/ChildHomeScreen';
import { GuardianLoginScreen } from './screens/GuardianLoginScreen';
import { GuardianQuickScreen } from './screens/GuardianQuickScreen';
import { ProfileSelectorScreen } from './screens/ProfileSelectorScreen';
import { MobileSessionProvider, useMobileSession } from './session/MobileSessionContext';

const Stack = createNativeStackNavigator<RootStackParamList>();

function RootNavigator() {
  const { guardianSession } = useMobileSession();
  const { preferences, theme } = useMobileAccessibility();

  return (
    <NavigationContainer>
      <StatusBar style={preferences.theme === 'dark' ? 'light' : 'dark'} />
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: theme.palette.surface },
          headerTintColor: theme.palette.textPrimary,
          headerTitleStyle: { fontFamily: theme.fonts.display },
        }}
      >
        {!guardianSession ? (
          <Stack.Screen
            name="GuardianLogin"
            component={GuardianLoginScreen}
            options={{ title: 'Autonominhos · Login' }}
          />
        ) : (
          <>
            <Stack.Screen
              name="ProfileSelector"
              component={ProfileSelectorScreen}
              options={{ title: 'Perfis da Família' }}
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
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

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
      <MobileSessionProvider>
        <RootNavigator />
      </MobileSessionProvider>
    </SafeAreaProvider>
  );
}
