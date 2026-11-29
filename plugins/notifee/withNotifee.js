const { withAndroidManifest, withProjectBuildGradle } = require('@expo/config-plugins');

/**
 * Notifee ships a local Maven repository inside the npm package. Expo's
 * prebuild template does not add it, and `prebuild --clean` removes manual
 * edits to android/build.gradle — so add it from a config plugin.
 */
function withNotifeeMavenRepo(config) {
  return withProjectBuildGradle(config, (config) => {
    const marker = '@notifee/react-native/android/libs';
    if (!config.modResults.contents.includes(marker)) {
      config.modResults.contents = config.modResults.contents.replace(
        /(allprojects\s*\{\s*repositories\s*\{)/,
        `$1\n        maven { url "$rootDir/../node_modules/${marker}" }`
      );
    }
    return config;
  });
}

module.exports = function withNotifee(config) {
  config = withNotifeeMavenRepo(config);

  return withAndroidManifest(config, async (config) => {
    const androidManifest = config.modResults;

    // Add permissions
    const permissions = androidManifest.manifest['uses-permission'] || [];
    androidManifest.manifest['uses-permission'] = permissions;

    // Add required permissions if they don't exist
    const requiredPermissions = [
      'android.permission.POST_NOTIFICATIONS',
      'android.permission.SCHEDULE_EXACT_ALARM',
      'android.permission.USE_EXACT_ALARM',
    ];

    requiredPermissions.forEach((permission) => {
      if (!permissions.find((p) => p.$['android:name'] === permission)) {
        permissions.push({
          $: {
            'android:name': permission,
          },
        });
      }
    });

    return config;
  });
};
