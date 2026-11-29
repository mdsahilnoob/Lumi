import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { Mic, Send } from '@/lib/icons';
import { useVoiceRecognition } from '@/hooks/useVoiceRecognition';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { useTranslation } from '@/utils/i18n';

export default function InputContainer({
  userResponse,
  setUserResponse,
  setStreamedResponse,
  handleSubmit,
  isRecording,
  setIsRecording,
  onlyRecording,
  placeholder,
  containerStyle,
}: {
  userResponse: string;
  setUserResponse: (text: string) => void;
  setStreamedResponse?: (text: string) => void;
  handleSubmit: () => void;
  isRecording: boolean;
  setIsRecording: (recording: boolean) => void;
  onlyRecording?: boolean;
  placeholder?: string;
  containerStyle?: StyleProp<ViewStyle>;
}) {
  const processedResultsRef = React.useRef<Set<string>>(new Set());
  const { t } = useTranslation();
  const { state, startRecognizing, stopRecognizing, resetState } = useVoiceRecognition();
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (state.error) {
      resetState();
      setIsRecording(false);
    }
  }, [state.error]);

  React.useEffect(() => {
    if (state.results[0] && !isRecording) {
      const result = state.results[0];
      if (!processedResultsRef.current.has(result)) {
        processedResultsRef.current.add(result);
        setUserResponse(result);
        setStreamedResponse?.(result);
      }
    }
  }, [state.results, isRecording]);

  const handleAction = () => {
    if (userResponse) {
      handleSubmit();
      setUserResponse('');
    } else if (isRecording) {
      stopRecognizing();
      setIsRecording(false);
    } else {
      startRecognizing();
      setIsRecording(true);
      processedResultsRef.current.clear();
    }
  };

  if (onlyRecording) {
    return (
      <Button
        testID="input-action"
        size="icon"
        className="rounded-full"
        onPress={handleAction}>
        {loading ? <ActivityIndicator size="small" /> : <Icon as={Mic} size={22} />}
      </Button>
    );
  }

  return (
    <View
      className="flex-row items-end gap-2 rounded-3xl border border-input bg-card py-1.5 pl-4 pr-1.5"
      style={containerStyle}>
      <Input
        className="min-h-11 flex-1 border-0 bg-transparent px-0 py-2"
        placeholder={isRecording ? t('input.listening') : placeholder || t('input.ask')}
        onChangeText={setUserResponse}
        value={userResponse}
        multiline
      />

      <Button
        testID="input-action"
        size="icon"
        className="size-10 rounded-full"
        onPress={handleAction}>
        {loading ? (
          <ActivityIndicator size="small" />
        ) : (
          <Icon as={userResponse || isRecording ? Send : Mic} size={18} />
        )}
      </Button>
    </View>
  );
}
