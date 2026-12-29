import { Capacitor } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { Network } from "@capacitor/network";
import { PushNotifications } from "@capacitor/push-notifications";
import { SplashScreen } from "@capacitor/splash-screen";
import { StatusBar } from "@capacitor/status-bar";

window.AfroguideNative = {
  isNativePlatform: () => Capacitor.isNativePlatform(),
  App,
  Browser,
  Network,
  PushNotifications,
  SplashScreen,
  StatusBar,
};
