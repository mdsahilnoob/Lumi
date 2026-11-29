jest.mock('expo-speech-recognition', () => {
  const handlers: Record<string, (event: any) => void> = {};
  (globalThis as any).__speechHandlers = handlers;

  return {
    ExpoSpeechRecognitionModule: {
      requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
      isRecognitionAvailable: jest.fn(() => true),
      start: jest.fn(),
      stop: jest.fn(async () => undefined),
      abort: jest.fn(async () => undefined),
    },
    useSpeechRecognitionEvent: (name: string, callback: (event: any) => void) => {
      handlers[name] = callback;
    },
  };
});

import { act, renderHook } from '@testing-library/react-native';
import { useVoiceRecognition } from '@/hooks/useVoiceRecognition';
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';

const speech = ExpoSpeechRecognitionModule as unknown as {
  requestPermissionsAsync: jest.Mock;
  isRecognitionAvailable: jest.Mock;
  start: jest.Mock;
  stop: jest.Mock;
  abort: jest.Mock;
};

const handlers = () =>
  (globalThis as any).__speechHandlers as Record<string, (event: any) => void>;

beforeEach(() => {
  jest.clearAllMocks();
  speech.requestPermissionsAsync.mockResolvedValue({ granted: true });
  speech.isRecognitionAvailable.mockReturnValue(true);
});

describe('useVoiceRecognition', () => {
  it('does not request microphone permission on mount', async () => {
    const { result } = await renderHook(() => useVoiceRecognition());

    expect(speech.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(result.current.state.hasPermission).toBe(false);
  });

  it('reports a denied permission when asked', async () => {
    speech.requestPermissionsAsync.mockResolvedValueOnce({ granted: false });

    const { result } = await renderHook(() => useVoiceRecognition());

    await act(async () => {
      const granted = await result.current.checkPermissions();
      expect(granted).toBe(false);
    });

    expect(result.current.state.hasPermission).toBe(false);
    expect(result.current.state.isAvailable).toBe(true);
  });

  it('reports when recognition is unavailable', async () => {
    speech.isRecognitionAvailable.mockReturnValue(false);

    const { result } = await renderHook(() => useVoiceRecognition());

    await act(async () => {
      const granted = await result.current.checkPermissions();
      expect(granted).toBe(false);
    });

    expect(result.current.state.isAvailable).toBe(false);
    expect(result.current.state.hasPermission).toBe(true);
  });

  it('starts listening with English and sets isRecording', async () => {
    const { result } = await renderHook(() => useVoiceRecognition());

    await act(async () => {
      await result.current.startRecognizing();
    });

    expect(speech.requestPermissionsAsync).toHaveBeenCalled();
    expect(speech.start).toHaveBeenCalledWith(
      expect.objectContaining({ lang: 'en-US', continuous: true })
    );
    expect(result.current.state.isRecording).toBe(true);
  });

  it('stores transcripts from the result event', async () => {
    const { result } = await renderHook(() => useVoiceRecognition());

    await act(async () => {
      handlers().result({ results: [{ transcript: 'hello world' }], isFinal: false });
    });

    expect(result.current.state.results).toEqual(['hello world']);
    expect(result.current.state.isRecording).toBe(true);
  });

  it('stops recording on a final result', async () => {
    const { result } = await renderHook(() => useVoiceRecognition());

    await act(async () => {
      handlers().result({ results: [{ transcript: 'done' }], isFinal: true });
    });

    expect(result.current.state.results).toEqual(['done']);
    expect(result.current.state.isRecording).toBe(false);
  });

  it('exposes speech errors and stops recording', async () => {
    const { result } = await renderHook(() => useVoiceRecognition());

    await act(async () => {
      handlers().error({ error: 'network', message: 'No connection' });
    });

    expect(result.current.state.error).toBe('No connection');
    expect(result.current.state.isRecording).toBe(false);
  });

  it('calls stop and abort on the native module', async () => {
    const { result } = await renderHook(() => useVoiceRecognition());

    await act(async () => {
      await result.current.stopRecognizing();
      await result.current.cancelRecognizing();
    });

    expect(speech.stop).toHaveBeenCalledTimes(1);
    expect(speech.abort).toHaveBeenCalledTimes(1);
  });

  it('resets the result state but keeps permissions', async () => {
    const { result } = await renderHook(() => useVoiceRecognition());

    await act(async () => {
      await result.current.checkPermissions();
      handlers().result({ results: [{ transcript: 'temp' }], isFinal: true });
      result.current.resetState();
    });

    expect(result.current.state.recognized).toBe('');
    expect(result.current.state.results).toEqual([]);
    expect(result.current.state.isRecording).toBe(false);
    expect(result.current.state.hasPermission).toBe(true);
  });
});
