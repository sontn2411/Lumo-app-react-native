import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import { readDir, ExternalStorageDirectoryPath } from '@dr.pogodin/react-native-fs';
import { FolderItem } from '../types';
import { requestStoragePermission } from '../utils';

interface UseFoldersResult {
  folders: FolderItem[];
  loading: boolean;
  permissionDenied: boolean;
  loadFolders: () => Promise<void>;
}

export function useFolders(): UseFoldersResult {
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const loadFolders = useCallback(async () => {
    setLoading(true);
    setPermissionDenied(false);

    const granted = await requestStoragePermission();
    if (!granted) {
      setPermissionDenied(true);
      setLoading(false);
      return;
    }

    try {
      const items = await readDir(ExternalStorageDirectoryPath);
      const dirs = items
        .filter(item => item.isDirectory())
        .map(item => ({ name: item.name, path: item.path, mtime: item.mtime }))
        .sort((a, b) => a.name.localeCompare(b.name));
      setFolders(dirs);
    } catch (err) {
      Alert.alert('Lỗi', 'Không thể đọc thư mục: ' + String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  return { folders, loading, permissionDenied, loadFolders };
}
