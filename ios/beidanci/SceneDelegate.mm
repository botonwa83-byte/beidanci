#import "SceneDelegate.h"
#import "AppDelegate.h"
#import <React/RCTBridge.h>
#import <React/RCTRootView.h>

@implementation SceneDelegate

- (void)scene:(UIScene *)scene willConnectToSession:(UISceneSession *)session options:(UISceneConnectionOptions *)connectionOptions
{
  if (![scene isKindOfClass:[UIWindowScene class]]) {
    return;
  }
  AppDelegate *appDelegate = (AppDelegate *)[UIApplication sharedApplication].delegate;
  RCTBridge *bridge = appDelegate.bridge;
  if (!bridge) {
    NSLog(@"WP_DEBUG bridge nil in SceneDelegate");
    return;
  }
  NSDictionary *initProps = appDelegate.initialProps ?: @{};
  UIView *rootView = [[RCTRootView alloc] initWithBridge:bridge
                                              moduleName:appDelegate.moduleName
                                       initialProperties:initProps];
  UIViewController *rootVC = [[UIViewController alloc] init];
  rootVC.view = rootView;

  UIWindowScene *windowScene = (UIWindowScene *)scene;
  self.window = [[UIWindow alloc] initWithWindowScene:windowScene];
  self.window.rootViewController = rootVC;
  [self.window makeKeyAndVisible];
}

- (void)sceneDidDisconnect:(UIScene *)scene
{
  self.window = nil;
}

@end
