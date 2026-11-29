import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import InputContainer from '@/app/components/inputContainer';

const speech = ExpoSpeechRecognitionModule as unknown as { start: jest.Mock };

const props = () => ({
  userResponse: '',
  setUserResponse: jest.fn(),
  handleSubmit: jest.fn(),
  isRecording: false,
  setIsRecording: jest.fn(),
  placeholder: 'Ask Lumi...',
});

beforeEach(() => {
  jest.clearAllMocks();
});

describe('InputContainer', () => {
  it('renders the placeholder and current value', async () => {
    const p = props();
    const { getByPlaceholderText, getByDisplayValue } = await render(
      <InputContainer {...p} userResponse="typed" />
    );

    expect(getByPlaceholderText('Ask Lumi...')).toBeTruthy();
    expect(getByDisplayValue('typed')).toBeTruthy();
  });

  it('forwards text changes', async () => {
    const p = props();
    const { getByPlaceholderText } = await render(<InputContainer {...p} />);

    await fireEvent.changeText(getByPlaceholderText('Ask Lumi...'), 'hello');

    expect(p.setUserResponse).toHaveBeenCalledWith('hello');
  });

  it('submits and clears when there is text', async () => {
    const p = props();
    const { getByTestId } = await render(<InputContainer {...p} userResponse="hello" />);

    await fireEvent.press(getByTestId('input-action'));

    expect(p.handleSubmit).toHaveBeenCalledTimes(1);
    expect(p.setUserResponse).toHaveBeenCalledWith('');
    expect(speech.start).not.toHaveBeenCalled();
  });

  it('starts recording when the input is empty', async () => {
    const p = props();
    const { getByTestId } = await render(<InputContainer {...p} />);

    await fireEvent.press(getByTestId('input-action'));

    expect(p.setIsRecording).toHaveBeenCalledWith(true);
    await waitFor(() => expect(speech.start).toHaveBeenCalledTimes(1));
  });

  it('shows "Listening..." while recording', async () => {
    const p = props();
    const { getByPlaceholderText } = await render(<InputContainer {...p} isRecording />);

    expect(getByPlaceholderText('Listening...')).toBeTruthy();
  });

  it('submits directly in recording-only mode', async () => {
    const p = props();
    const { getByTestId, queryByPlaceholderText } = await render(
      <InputContainer {...p} userResponse="voice text" onlyRecording />
    );

    expect(queryByPlaceholderText('Ask Lumi...')).toBeNull();
    await fireEvent.press(getByTestId('input-action'));

    expect(p.handleSubmit).toHaveBeenCalledTimes(1);
    expect(p.setUserResponse).toHaveBeenCalledWith('');
  });

  it('stops recording on a second tap', async () => {
    const p = props();
    const { getByTestId } = await render(
      <InputContainer {...p} isRecording setIsRecording={p.setIsRecording} />
    );

    await fireEvent.press(getByTestId('input-action'));

    expect(p.setIsRecording).toHaveBeenCalledWith(false);
    expect(speech.start).not.toHaveBeenCalled();
  });
});
