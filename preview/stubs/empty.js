// Modules natifs absents dans le navigateur : l'aperçu les remplace par des versions vides.
import React from 'react';
import { View } from 'react-native';
const noop = () => {};
const Video = React.forwardRef((props, ref) => React.createElement(View, { style: [props.style, { backgroundColor: '#000' }] }));
export default new Proxy(Object.assign(Video, {
  lockToPortrait: noop, lockToLandscape: noop, unlockAllOrientations: noop, addOrientationListener: noop, removeOrientationListener: noop,
  get: async () => ({}), set: async () => true, clearAll: async () => true, flush: async () => true,
  CachesDirectoryPath: '/cache', DocumentDirectoryPath: '/doc', readFile: async () => { throw new Error('absent'); },
}), { get: (t, k) => (k in t ? t[k] : noop) });
export const SelectedTrackType = { INDEX: 'index', DISABLED: 'disabled', LANGUAGE: 'language', SYSTEM: 'system' };
export const ViewType = { TEXTURE: 0, SURFACE: 1, SURFACE_SECURE: 2 };
export const ResizeMode = { CONTAIN: 'contain', COVER: 'cover' };
export const DocumentDirectoryPath = '/doc';
export const exists = async () => false; export const mkdir = async () => {}; export const readDir = async () => []; export const unlink = async () => {};
export const writeFile = async () => {}; export const readFile = async () => ''; export const stat = async () => ({ size: 0 });
export const downloadFile = () => ({ promise: Promise.resolve({ statusCode: 200 }) });
export const checkForExistingDownloads = async () => []; export const download = () => ({ begin: () => ({ progress: () => ({ done: () => ({ error: () => {} }) }) }) });
export const createDownloadTask = () => ({ begin: () => ({}), progress: () => ({}), done: () => ({}), error: () => ({}), start: noop });
export const getExistingDownloadTasks = async () => [];
export const directories = { documents: '/doc' };
export const completeHandler = noop; export const setConfig = noop;
export const CastButton = () => null; export const MediaPlayerState = {}; export const useCastDevice = () => null; export const useMediaStatus = () => null;
export const useRemoteMediaClient = () => null; export const useStreamPosition = () => null;
