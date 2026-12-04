#import <AVKit/AVKit.h>
#import <React/RCTViewManager.h>

/**
 * Bouton AirPlay du lecteur (« ClapAirPlayButton » côté JavaScript) : le sélecteur d'appareils du système.
 * La vidéo en cours (AVPlayer de react-native-video) passe sur l'Apple TV ou la télé choisie.
 */
@interface ClapAirPlayButtonManager : RCTViewManager
@end

@implementation ClapAirPlayButtonManager

RCT_EXPORT_MODULE()

- (UIView *)view
{
  AVRoutePickerView *picker = [AVRoutePickerView new];
  picker.prioritizesVideoDevices = YES;
  return picker;
}

RCT_EXPORT_VIEW_PROPERTY(tintColor, UIColor)
RCT_EXPORT_VIEW_PROPERTY(activeTintColor, UIColor)

@end
