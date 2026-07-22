export type RootStackParamList = {
  Main: undefined;
  VideoPlayer: {
    uri: string;
    title: string;
    duration?: number;
    startTime?: number; // resume từ vị trí đã xem
  };
};

export type BottomTabParamList = {
  Home: undefined;
};
