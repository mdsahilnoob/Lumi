import { useMessageStore } from '@/app/store/messageStore';
import { SYSTEM_MESSAGE } from '@/utils/system-message';

beforeEach(() => {
  useMessageStore.getState().clearMessageHistory();
});

describe('useMessageStore', () => {
  it('starts with the system prompt and a greeting', () => {
    const history = useMessageStore.getState().messageHistory;

    expect(history).toHaveLength(2);
    expect(history[0]).toEqual(SYSTEM_MESSAGE);
    expect(history[1]).toEqual(
      expect.objectContaining({ role: 'assistant', content: expect.stringContaining('Hello') })
    );
  });

  it('appends messages', () => {
    useMessageStore.getState().addMessage({ role: 'user', content: 'hello' });

    expect(useMessageStore.getState().messageHistory.at(-1)).toEqual({
      role: 'user',
      content: 'hello',
    });
  });

  it('replaces the whole history', () => {
    const next = [{ role: 'user' as const, content: 'only' }];

    useMessageStore.getState().updateMessageHistory(next);

    expect(useMessageStore.getState().messageHistory).toEqual(next);
  });

  it('resets to the initial history', () => {
    useMessageStore.getState().addMessage({ role: 'user', content: 'x' });

    useMessageStore.getState().clearMessageHistory();

    expect(useMessageStore.getState().messageHistory).toHaveLength(2);
    expect(useMessageStore.getState().messageHistory[0]).toEqual(SYSTEM_MESSAGE);
  });
});
