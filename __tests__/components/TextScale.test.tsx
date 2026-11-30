import React from 'react';
import { render } from '@testing-library/react-native';
import { Text } from '@/components/ui/text';
import { Input } from '@/components/ui/input';
import { useAppearanceStore } from '@/app/store/appearanceStore';

describe('scaled Text', () => {
  afterEach(() => {
    useAppearanceStore.setState({ compactMode: false, textScale: 1 });
  });

  it('applies the selected text scale', async () => {
    useAppearanceStore.setState({ textScale: 1.3 });

    const { toJSON } = await render(<Text className="text-lg">Large</Text>);

    expect(JSON.stringify(toJSON())).toContain('"fontSize":23.4');
  });

  it('leaves typography untouched at 100%', async () => {
    const { toJSON } = await render(<Text className="text-lg">Normal</Text>);

    expect(JSON.stringify(toJSON())).not.toContain('fontSize');
  });

  it('scales text inputs too', async () => {
    useAppearanceStore.setState({ textScale: 1.15 });

    const { toJSON } = await render(
      <Input className="text-lg" value="Input" onChangeText={() => undefined} />
    );

    expect(JSON.stringify(toJSON())).toContain('"fontSize":20.7');
  });
});
