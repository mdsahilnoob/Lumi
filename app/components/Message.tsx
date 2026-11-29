import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import InfoContainer, { InfoMessageProps } from './InfoContainer';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

interface Message {
  role: 'user' | 'assistant' | 'tool';
  content: string;
  tool_calls?: any[];
}

interface MessageProps {
  message: Message;
}

const Message: React.FC<MessageProps> = ({ message }) => {
  const [messageContent, setMessageContent] = useState<string>(message.content);
  const [infoMessage, setInfoMessage] = useState<InfoMessageProps>({ items: [] });

  useEffect(() => {
    try {
      const contentStr = message.content;
      if (contentStr.includes('"display_message"')) {
        const match = contentStr.match(/\{[\s\S]*"display_message"[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          if (parsed.display_message) {
            setInfoMessage(parsed.display_message);
            setMessageContent(contentStr.replace(match[0], '').trim());
          }
        }
      }

      if (contentStr.includes('App Usage Stats:')) {
        setMessageContent('');
        setInfoMessage({ items: [] });
      }
    } catch (e) {
      console.warn('Failed to parse display_message:', e);
    }
  }, [message]);

  const isUser = message.role === 'user';

  return (
    <View className={cn('mb-3 gap-2', isUser ? 'items-end' : 'items-start')}>
      {messageContent ? (
        <View
          className={cn(
            'max-w-[85%] rounded-2xl px-4 py-3',
            isUser ? 'bg-primary' : 'bg-muted'
          )}>
          <Text
            className={cn(
              'text-base leading-6',
              isUser ? 'text-primary-foreground' : 'text-foreground'
            )}>
            {messageContent}
          </Text>
        </View>
      ) : null}
      {infoMessage.items.length > 0 && <InfoContainer items={infoMessage.items} />}
    </View>
  );
};

const styles = {};

export default Message;
