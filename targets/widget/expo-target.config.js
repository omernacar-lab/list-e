/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: "widget",
  name: "ListeWidget",
  displayName: "List-e",
  bundleIdentifier: ".widget",
  // containerBackground ve kilit ekranı widget'ları için iOS 17 yeterli
  deploymentTarget: "17.0",
  colors: {
    $accent: "#2ecc71",
    $widgetBackground: { light: "#ffffff", dark: "#1e1e1e" },
    // constants/colors.ts ile aynı tonlar
    brand: "#2ecc71",
    surface: { light: "#ffffff", dark: "#1e1e1e" },
    chipText: { light: "#1e8449", dark: "#2ecc71" },
  },
  entitlements: {
    // Uygulama listeyi bu ortak alana yazar (utils/widget.ts)
    "com.apple.security.application-groups":
      config.ios.entitlements["com.apple.security.application-groups"],
  },
});
