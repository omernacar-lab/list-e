export const en = {
  // Common
  appName: 'List-e',
  ok: 'OK',
  cancel: 'Cancel',
  error: 'Error',
  success: 'Success',
  warning: 'Warning',

  // Home Screen
  homeTagline: 'Smart grocery list for your family',
  homeCreateTitle: 'Start a New List',
  homeCreateBtn: 'Create Room',
  homeJoinTitle: 'Join Existing List',
  homeCodePlaceholder: 'Enter 6-Digit Code',
  homeJoinBtn: 'Join Room',
  homeJoinError: "Couldn't join the room. Check your connection and try again.",

  // List Screen
  listRoomLabel: 'Room:',
  listCopyHint: '📤 Tap to invite, hold to copy',
  listInputPlaceholder: "What's needed?",
  listQuantityPlaceholder: 'Qty',
  listSectionTitle: 'SHOPPING LIST',
  listEmptyText: 'Your list is empty.',
  listFrequentTitle: 'FREQUENTLY BOUGHT',
  listLogoutTitle: 'Leave Room',
  listLogoutMessage: 'Are you sure you want to leave this room?',
  listLogoutBtn: 'Leave',
  listCopyTitle: '✅ Copied',
  listCopyMessage: (code: string) => `Room code "${code}" copied!`,
  listInviteBtn: 'Invite your partner or family',
  listInviteEmptyHint: 'List-e works best together. Invite someone and they see everything you add instantly.',
  listUndo: 'Undo',
  listBoughtToast: (item: string) => `${item} bought`,

  // Invite
  inviteMessage: (link: string, code: string) =>
    `Join our shared shopping list on List-e 🛒\n${link}\n\nIn the app, tap "Join Existing List" and enter this code: ${code}`,
  inviteSwitchTitle: 'Invite',
  inviteSwitchMessage: (code: string) => `Switch to list "${code}"? You'll leave your current list.`,
  inviteSwitchBtn: 'Switch',

  // Settings
  settingsTitle: 'Settings',
  settingsClearStats: 'Clear All Statistics',
  settingsClearWarning: '⚠️ This action cannot be undone. All product statistics for the room will be deleted.',
  settingsClearConfirmTitle: 'Clear Statistics',
  settingsClearConfirmMessage: (code: string) => `All "Frequently Bought" statistics for room "${code}" will be deleted. Are you sure?`,
  settingsClearBtn: 'Clear',
  settingsClearSuccess: '✅ Done',
  settingsClearSuccessMsg: 'Frequently bought statistics cleared!',
  settingsClearError: '❌ Error',
  settingsClearErrorMsg: 'An error occurred while clearing statistics.',
  settingsNeedRoom: 'You need to join a room first.',
  settingsAbout: 'About',
  settingsAboutTitle: 'About List-e',
  settingsAboutMessage:
    'List-e is a smart shopping list app that you can use together with your family.\n\n' +
    '✨ Features:\n' +
    '• Share lists with an invite link or a 6-digit code\n' +
    '• Real-time synchronization\n' +
    '• Smart product suggestions\n' +
    '• Completely free\n\n' +
    '© 2026 List-e',
  settingsPrivacy: 'Privacy Policy',
  settingsSupport: 'Support & Contact',
  linkOpenError: (title: string) => `Couldn't open ${title}`,
  settingsLanguage: 'Language',
  settingsLanguageDesc: 'Change app language',
  settingsFooter: 'Shopping made easy with List-e! 🛒',
  settingsFooterSub: 'Made with ❤️ for families',

  // Onboarding
  onboardingSkip: 'Skip',
  onboardingNext: 'Next',
  onboardingStart: "Let's Get Started!",
  onboarding1Title: 'Welcome to List-e!',
  onboarding1Subtitle: 'Smart Shopping List',
  onboarding1Desc: 'The easiest shopping list for your family. Add items, buy at the store, done!',
  onboarding2Title: 'Share the Code, Shop Together',
  onboarding2Subtitle: 'Real-Time Sync',
  onboarding2Desc: 'Send the 6-digit room code to your family. Edit the same list together in real time.',
  onboarding3Title: 'Smart Suggestions',
  onboarding3Subtitle: 'Frequently Bought Items',
  onboarding3Desc: 'Items you buy often are automatically suggested. Add them with a single tap!',

  // Tab Bar
  tabList: 'List',
  tabSettings: 'Settings',
};
