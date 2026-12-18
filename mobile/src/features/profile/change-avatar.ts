import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { launchImageLibraryAsync } from 'expo-image-picker';
import { uploadAvatar } from '../../api/client';
import { refreshUser } from '../auth/session';
import { withToken } from '../auth/with-token';

const SIZE = 512;

/** Opens the photo picker and saves a small square picture. */
export async function changeAvatar(): Promise<void> {
  const picked = await launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
  });
  const photo = picked.assets?.[0];
  if (!photo) return;

  const image = await ImageManipulator.manipulate(photo.uri).resize({ width: SIZE }).renderAsync();
  const small = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
  await withToken((token) => uploadAvatar(token, small.uri));
  await refreshUser();
}
