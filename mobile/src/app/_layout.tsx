import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../theme';

/**
 * The root layout. It loads the fonts, then wraps every screen in a "Stack" navigator:
 * screens slide in on top of each other, and going back removes the top one.
 *
 * Expo Router rule: every file in src/app/ is a screen, and its file name is its URL
 * (index.tsx → "/", analyze.tsx → "/analyze", compare.tsx → "/compare").
 */
export default function RootLayout() {
  // The names on the left are the family names used in theme.ts (fonts.regular etc.).
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  // Draw nothing for the moment the fonts take to load. If they fail, carry on with the system font.
  if (!fontsLoaded && !fontError) return null;

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false, // we draw our own top bar (components/TopBar.tsx), so it lines up with the content
          contentStyle: { backgroundColor: colors.page },
        }}
      >
        {/* `title` is the name of the browser tab on the web. */}
        <Stack.Screen name="index" options={{ title: 'Profile Photo Analyzer' }} />
        <Stack.Screen name="analyze" options={{ title: 'Rate one photo' }} />
        <Stack.Screen name="compare" options={{ title: 'Compare photos' }} />
      </Stack>
    </>
  );
}
