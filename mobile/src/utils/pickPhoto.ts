import * as ImagePicker from 'expo-image-picker';
import { Alert, Platform } from 'react-native';

/** A photo the user picked: uri, width, height, exif... (from expo-image-picker). */
export type PickedPhoto = ImagePicker.ImagePickerAsset;

/** The camera button is only shown on phones. */
export const canUseCamera = Platform.OS !== 'web';

const OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  quality: 1, // full quality: we measure sharpness, so don't compress
  exif: true, // gives us the date the photo was taken (for the "recent photo" check)
  // iPhones save photos as HEIC; ask for a JPEG copy, which the server can read.
  preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
};

/** Opens the photo library. Returns the chosen photo, or null if the user cancelled. */
export async function pickFromLibrary(): Promise<PickedPhoto | null> {
  const result = await ImagePicker.launchImageLibraryAsync(OPTIONS);
  return result.canceled ? null : result.assets[0];
}

/** Opens the camera (phones only). Asks for permission first. */
export async function takePhoto(): Promise<PickedPhoto | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) {
    Alert.alert('Camera access needed', 'Allow camera access in Settings, or choose a photo from your library instead.');
    return null;
  }
  const result = await ImagePicker.launchCameraAsync(OPTIONS);
  return result.canceled ? null : result.assets[0];
}
