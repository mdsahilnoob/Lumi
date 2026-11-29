import React from 'react';
import { Linking, Modal, View } from 'react-native';
import { UpdateInfo, dismissUpdate } from '../../utils/versionChecker';
import { Text } from '@/components/ui/text';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Sparkles, X } from '@/lib/icons';
import { useTranslation } from '@/utils/i18n';

interface UpdateModalProps {
  visible: boolean;
  updateInfo: UpdateInfo | null;
  onClose: () => void;
  onDismiss: () => void;
}

export const UpdateModal: React.FC<UpdateModalProps> = ({
  visible,
  updateInfo,
  onClose,
  onDismiss,
}) => {
  const { t } = useTranslation();
  if (!updateInfo || !updateInfo.updateAvailable) {
    return null;
  }

  const handleUpdate = () => {
    if (updateInfo.storeUrl) {
      Linking.openURL(updateInfo.storeUrl);
    }
    onClose();
  };

  const handleDismiss = async () => {
    if (updateInfo.latestVersion) {
      await dismissUpdate(updateInfo.latestVersion);
    }
    onDismiss();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}>
      <View className="flex-1 items-center justify-center bg-black/60 p-6">
        <View className="w-full max-w-md gap-5 rounded-3xl border border-border bg-background p-6">
          <View className="flex-row items-start justify-between">
            <View className="size-12 items-center justify-center rounded-full bg-primary">
              <Icon as={Sparkles} size={22} className="text-primary-foreground" />
            </View>
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full"
              accessibilityLabel="Close update dialog"
              onPress={onClose}>
              <Icon as={X} size={18} />
            </Button>
          </View>

          <View className="gap-1">
            <Text className="text-2xl font-semibold tracking-tight">{t('update.title')}</Text>
            <Text className="text-sm text-muted-foreground">
              Version {updateInfo.latestVersion} · you have {updateInfo.currentVersion}
            </Text>
          </View>

          <Text className="text-sm leading-6 text-muted-foreground">
            A new version of Lumi is available with exciting features and improvements. Update
            now to get the latest experience.
          </Text>

          <View className="gap-2">
            <Button className="rounded-full" onPress={handleUpdate}>
              <Text>{t('update.now')}</Text>
            </Button>
            <Button variant="outline" className="rounded-full" onPress={handleDismiss}>
              <Text>{t('update.later')}</Text>
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
};
