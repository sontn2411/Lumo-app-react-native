import React, { memo } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Play, Video } from 'lucide-react-native';
import { VideoItem } from '../../HomeScreen/hooks/useVideos';
import { formatTime } from './playerViewUtils';

interface VideoListItemProps {
  item: VideoItem;
  isActive: boolean;
  onPress: (item: VideoItem) => void;
}

const THUMB_W = 100;
const THUMB_H = 62;

const VideoListItem = memo(function VideoListItem({
  item,
  isActive,
  onPress,
}: VideoListItemProps) {
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => onPress(item)}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        paddingVertical: 10,
        marginHorizontal: 8,
        marginBottom: 4,
        borderRadius: 12,
        backgroundColor: isActive ? 'rgba(124,58,237,0.15)' : '#1A1530',
        borderWidth: isActive ? 1 : 0,
        borderColor: 'rgba(124,58,237,0.4)',
      }}
    >
      {/* Thumbnail placeholder */}
      <View style={{
        width: THUMB_W,
        height: THUMB_H,
        borderRadius: 8,
        overflow: 'hidden',
        marginRight: 10,
        backgroundColor: '#2D2449',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        {/* Gradient-like tím */}
        <View style={{
          position: 'absolute', inset: 0,
          backgroundColor: isActive ? 'rgba(124,58,237,0.3)' : 'rgba(45,36,73,0.8)',
        }} />
        {isActive
          ? <Play size={22} color="#A78BFA" fill="#A78BFA" />
          : <Video size={20} color="#6B4FA0" />
        }
        {/* Duration badge */}
        {item.duration > 0 && (
          <View style={{
            position: 'absolute', bottom: 4, right: 4,
            backgroundColor: 'rgba(0,0,0,0.75)',
            paddingHorizontal: 5, paddingVertical: 1,
            borderRadius: 4,
          }}>
            <Text style={{ color: '#fff', fontSize: 11 }}>
              {formatTime(item.duration)}
            </Text>
          </View>
        )}
      </View>

      {/* Info */}
      <View style={{ flex: 1 }}>
        <Text
          style={{
            color: isActive ? '#A78BFA' : '#FFFFFF',
            fontSize: 13,
            fontWeight: isActive ? '700' : '500',
            lineHeight: 18,
          }}
          numberOfLines={2}
        >
          {item.filename}
        </Text>
        {item.duration > 0 && (
          <Text style={{ color: '#6B7280', fontSize: 11, marginTop: 3 }}>
            {formatTime(item.duration)}
          </Text>
        )}
      </View>

      {/* Playing bar indicator */}
      {isActive && (
        <View style={{ width: 3, height: 36, borderRadius: 2, backgroundColor: '#7C3AED', marginLeft: 8 }} />
      )}
    </TouchableOpacity>
  );
});

export default VideoListItem;
