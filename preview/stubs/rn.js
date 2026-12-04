// react-native-web, plus les quelques modules que le navigateur n'a pas.
export * from 'react-native-web';
export const DevSettings = { reload: () => location.reload() };
export const TurboModuleRegistry = { get: () => null, getEnforcing: () => ({}) };
export const requireNativeComponent = () => () => null;
