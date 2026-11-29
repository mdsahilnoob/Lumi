import { fireEvent, render } from '@testing-library/react-native';
import { ReflectionPrompt } from '@/app/components/ReflectionPrompt';

describe('ReflectionPrompt', () => {
  it('renders a prompt and the tap hint', async () => {
    const { getByText } = await render(<ReflectionPrompt onPromptSelect={jest.fn()} />);

    expect(getByText('Tap prompt to select')).toBeTruthy();
  });

  it('sends the prompt when tapped', async () => {
    const onPromptSelect = jest.fn();
    const { getByTestId } = await render(<ReflectionPrompt onPromptSelect={onPromptSelect} />);

    await fireEvent.press(getByTestId('reflection-prompt'));

    expect(onPromptSelect).toHaveBeenCalledTimes(1);
    expect(typeof onPromptSelect.mock.calls[0][0]).toBe('string');
    expect(onPromptSelect.mock.calls[0][0].length).toBeGreaterThan(0);
  });

  it('refreshes the prompt without selecting it', async () => {
    const onPromptSelect = jest.fn();
    const { getByTestId } = await render(<ReflectionPrompt onPromptSelect={onPromptSelect} />);

    await fireEvent.press(getByTestId('reflection-prompt-refresh'));

    expect(onPromptSelect).not.toHaveBeenCalled();
  });

  it('shows a selected state when a prompt is chosen', async () => {
    const { getByText } = await render(
      <ReflectionPrompt onPromptSelect={jest.fn()} selectedPrompt="What made you smile today?" />
    );

    expect(getByText(/Selected/)).toBeTruthy();
  });
});
