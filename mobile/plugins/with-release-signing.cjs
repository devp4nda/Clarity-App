const { withAppBuildGradle } = require('expo/config-plugins');

module.exports = (config) =>
  withAppBuildGradle(config, (mod) => {
    const contents = mod.modResults.contents;
    if (contents.includes('CLARITY_RELEASE_KEYSTORE')) return mod;
    const debugRelease =
      /release\s*\{\s*(?:\/\/[^\r\n]*\s*)*signingConfig signingConfigs\.debug/;
    const unsignedRelease = contents.replace(
      debugRelease,
      `release {
            if (System.getenv("CLARITY_RELEASE_KEYSTORE")) {
                signingConfig signingConfigs.release
            }`,
    );
    if (unsignedRelease === contents)
      throw Error(
        'Review release signing after the Expo Android template change.',
      );
    mod.modResults.contents = unsignedRelease.replace(
      'signingConfigs {',
      `signingConfigs {
        release {
            def keystore = System.getenv("CLARITY_RELEASE_KEYSTORE")
            if (keystore) {
                storeFile file(keystore)
                storePassword System.getenv("CLARITY_RELEASE_STORE_PASSWORD")
                keyAlias System.getenv("CLARITY_RELEASE_KEY_ALIAS")
                keyPassword System.getenv("CLARITY_RELEASE_KEY_PASSWORD")
            }
        }`,
    );
    return mod;
  });
