// Dynamic Expo config: google-services.json is gitignored (it holds API
// keys), so on EAS builders it arrives via a FILE secret instead:
//
//   eas secret:create --scope project --name GOOGLE_SERVICES_JSON \
//     --type file --value ./google-services.json
//
// EAS exposes file secrets as env vars containing the file PATH.
// Locally it falls back to ./google-services.json.
const base = require("./app.json").expo;

module.exports = () => {
  const googleServicesFile =
    process.env.GOOGLE_SERVICES_JSON || "./google-services.json";

  // iOS Google Sign-In needs the reversed client ID as a URL scheme. Android
  // needs no plugin config (the OAuth client is matched by package + SHA-1),
  // so the plugin is only added once the iOS client ID exists.
  const iosUrlScheme = process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME;
  const plugins = [...(base.plugins ?? [])];
  if (iosUrlScheme) {
    plugins.push([
      "@react-native-google-signin/google-signin",
      { iosUrlScheme },
    ]);
  }

  return {
    expo: {
      ...base,
      plugins,
      android: {
        ...base.android,
        googleServicesFile,
      },
    },
  };
};
