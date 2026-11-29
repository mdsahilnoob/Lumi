import { render, waitFor } from '@testing-library/react-native';
import Message from '@/app/components/Message';

describe('Message', () => {
  it('renders an assistant message', async () => {
    const { getByText } = await render(
      <Message message={{ role: 'assistant', content: 'How was your day?' }} />
    );

    expect(getByText('How was your day?')).toBeTruthy();
  });

  it('renders a user message', async () => {
    const { getByText } = await render(
      <Message message={{ role: 'user', content: 'Pretty good' }} />
    );

    expect(getByText('Pretty good')).toBeTruthy();
  });

  it('strips a display_message payload from the visible text', async () => {
    const { getByText } = await render(
      <Message
        message={{
          role: 'assistant',
          content: 'Here you go {"display_message":{"items":[]}}',
        }}
      />
    );

    await waitFor(() => expect(getByText('Here you go')).toBeTruthy());
  });

  it('renders the original text when the payload is invalid JSON', async () => {
    const content = 'Broken {"display_message": nope}';
    const { getByText } = await render(<Message message={{ role: 'assistant', content }} />);

    expect(getByText(content)).toBeTruthy();
  });

  it('hides raw App Usage Stats output', async () => {
    const { queryByText } = await render(
      <Message message={{ role: 'tool', content: 'App Usage Stats: Chrome 2h' }} />
    );

    await waitFor(() => expect(queryByText('App Usage Stats: Chrome 2h')).toBeNull());
  });
});
