import fs from 'fs';
import path from 'path';

const root = path.resolve(__dirname, '../..');
const appConfig = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));

describe('home-screen widget configuration', () => {
  const plugin = appConfig.expo.plugins.find(
    (entry: any) => Array.isArray(entry) && entry[0] === 'expo-widgets'
  );

  it('enables the Android widget and names it TodayWidget', () => {
    expect(plugin).toBeTruthy();
    expect(plugin[1].enableAndroid).toBe(true);
    expect(plugin[1].widgets).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          name: 'TodayWidget',
          displayName: 'Lumi Today',
        }),
      ])
    );
  });

  it('points both platforms at their widget layouts', () => {
    const widget = plugin[1].widgets[0];
    expect(widget.ios.initialLayout).toBe('./widgets/TodayWidget.ios.tsx');
    expect(widget.android.initialLayout).toBe('./widgets/TodayWidget.tsx');
    expect(fs.existsSync(path.join(root, widget.ios.initialLayout))).toBe(true);
    expect(fs.existsSync(path.join(root, widget.android.initialLayout))).toBe(true);
  });

  it('generated the Android provider and manifest receiver', () => {
    const provider = path.join(
      root,
      'android/app/src/main/java/com/lumi/mobile/TodayWidgetProvider.kt'
    );
    const manifest = fs.readFileSync(
      path.join(root, 'android/app/src/main/AndroidManifest.xml'),
      'utf8'
    );

    expect(fs.existsSync(provider)).toBe(true);
    expect(manifest).toContain('android:name=".TodayWidgetProvider"');
    expect(manifest).toContain('expo.modules.widgets.NAME');
    expect(manifest).toContain('android:value="TodayWidget"');
  });
});
