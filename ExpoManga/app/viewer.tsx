import { useLocalSearchParams, useRouter } from 'expo-router';
import ViewerScreen from '../src/screens/ViewerScreen';

export default function Viewer() {
  const params = useLocalSearchParams();
  const router = useRouter();

  const route = {
    params: {
      manga_id: params.manga_id,
      totalPages: Number(params.totalPages),
      title: params.title,
      last_page: Number(params.last_page ?? 0),
    },
  };

  const navigation = {
    goBack: () => router.back(),
  };

  return <ViewerScreen route={route} navigation={navigation} />;
}