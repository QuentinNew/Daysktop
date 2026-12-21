import { NotificationVariant } from '../ui/organisms/notification/notification';

export interface SettingsNotification {
  variant: NotificationVariant;
  titleKey: string;
  subtextKey?: string;
  params?: Record<string, unknown>;
  /** Text shown as is. */
  subtext?: string;
}
