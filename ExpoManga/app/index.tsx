import { useRouter } from 'expo-router';
import LibraryScreen from '../src/screens/LibraryScreen';

export default function Index() {
  const router = useRouter();
  const navigation = {
    navigate: (screen, params) => router.push({
      pathname: `/${screen.toLowerCase()}`,
      params: {
        ...params,
        manga_id: String(params.manga_id),
        totalPages: String(params.totalPages),
        last_page: String(params.last_page ?? 0),
      },
    }),
  };
  return <LibraryScreen navigation={navigation} />;
}