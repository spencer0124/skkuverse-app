export interface UserDocument {
  locale: 'ko' | 'en';
}

export interface PreferencesDocument {
  enabled: boolean;
  categoryEnabled: CategoryEnabled;
  noticeTabEnabled: Record<string, boolean>;
  pickerSelections: Record<string, string[]>;
  miniAppSelections?: string[];
  taxiEnabled?: boolean;

  onboardedAt: unknown | null;

  subscribedTopics: string[];
  derivedAt: unknown | null;
}

export interface CategoryEnabled {
  essential: boolean;
  services: boolean;
  notices: boolean;
}

export interface DeviceDocument {
  uid: string;
  token: string;
  platform: 'ios' | 'android';
  appVersion: string;
  lastActive: Date;
  active: boolean;
  subscribedTopics: string[];
  notificationsEnabled: boolean;
  locale: 'ko' | 'en';
}
