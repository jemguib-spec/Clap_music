// Google Cast ne sert que sur Android (Chromecast) ; sur iPhone, la diffusion passe par AirPlay.
module.exports = {
  dependencies: {
    'react-native-google-cast': { platforms: { ios: null } },
  },
};
