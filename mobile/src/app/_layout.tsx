import { InstrumentSerif_400Regular, InstrumentSerif_400Regular_Italic } from '@expo-google-fonts/instrument-serif';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { JetBrainsMono_500Medium } from '@expo-google-fonts/jetbrains-mono';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { colors, fonts } from '../theme';

/**
 * The root layout. It loads the fonts, then wraps every screen in a "Stack" navigator:
 * screens slide in on top of each other, with a back button in the header.
 *
 * Expo Router rule: every file in src/app/ is a screen, and its file name is its URL
 * (index.tsx → "/", analyze.tsx → "/analyze", compare.tsx → "/compare").
 */
export default function RootLayout() {
  // The names on the left are the family names used in theme.ts (fonts.display etc.).
  const [fontsLoaded, fontError] = useFonts({
    InstrumentSerif_400Regular,
    InstrumentSerif_400Regular_Italic,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    JetBrainsMono_500Medium,
  });

  // Draw nothing for the moment the fonts take to load. If they fail, carry on with the system font.
  if (!fontsLoaded && !fontError) return null;

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.paper },
          headerShadowVisible: false, // no line under the header: it blends into the page
          headerTintColor: colors.ink,
          headerTitleStyle: { fontFamily: fonts.display, fontSize: 22 },
          contentStyle: { backgroundColor: colors.paper },
        }}
      >
        <Stack.Screen name="index" options={{ title: 'Profile Photo Analyzer' }} />
        <Stack.Screen name="analyze" options={{ title: 'Rate one photo' }} />
        <Stack.Screen name="compare" options={{ title: 'Compare photos' }} />
      </Stack>
    </>
  );
}
