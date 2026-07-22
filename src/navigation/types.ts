import { PlaylistItem } from '../screens/PlaylistScreen/hooks/usePlaylists';

export type RootStackParamList = {
  Main: undefined;
  VideoPlayer: {
    uri: string;
    title: string;
    duration?: number;
    startTime?: number;
    playlist?: PlaylistItem[];  // nếu có → dùng playlist thay vì CameraRoll
    startIndex?: number;        // vị trí bắt đầu trong playlist
  };
  PlaylistDetail: {
    playlistId: string;
  };
  AllVideos: undefined;
};

export type BottomTabParamList = {
  Home: undefined;
};
