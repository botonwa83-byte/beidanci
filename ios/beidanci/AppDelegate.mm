#import "AppDelegate.h"

#import <React/RCTBundleURLProvider.h>
#import "RCTAppSetupUtils.h"

@implementation AppDelegate

- (BOOL)application:(UIApplication *)application didFinishLaunchingWithOptions:(NSDictionary *)launchOptions
{
  self.moduleName = @"wordpulse";
  // You can add your custom initial props in the dictionary below.
  // They will be passed down to the ViewController used by React Native.
  self.initialProps = @{};

  // 不调用 RCTAppDelegate 的 super：它会自建 window 和 rootView（老式无 Scene 方案），
  // 与 SceneDelegate 重复创建 rootView 会用同一个 bridge 建两个根视图而崩溃。
  // 这里只做底层初始化 + bridge，window/rootView 由 SceneDelegate 唯一创建。
  RCTAppSetupPrepareApp(application, NO);
  if (!self.bridge) {
    self.bridge = [self createBridgeWithDelegate:self launchOptions:launchOptions];
  }
  return YES;
}

- (NSURL *)sourceURLForBridge:(RCTBridge *)bridge
{
  // 优先使用 App 内打包的 bundle（Build Phase 已强制 FORCE_BUNDLING），真机/上架都不依赖 Metro
  NSURL *bundledURL = [[NSBundle mainBundle] URLForResource:@"main" withExtension:@"jsbundle"];
  if (bundledURL) {
    return bundledURL;
  }
#if DEBUG
  return [[RCTBundleURLProvider sharedSettings] jsBundleURLForBundleRoot:@"index"];
#else
  return bundledURL;
#endif
}

@end
