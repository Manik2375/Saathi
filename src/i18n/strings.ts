import type { LanguageCode, PermissionKey } from '../types/assistant';

export interface PermissionCopy {
  title: string;
  description: string;
}

export interface AppStrings {
  brandName: string;
  welcome: {
    greeting: string;
    subtitle: string;
    getStarted: string;
  };
  language: {
    stepBadge: string;
    title: string;
    subtitle: string;
    continue: string;
    save: string;
    back: string;
  };
  permissions: {
    stepBadge: string;
    title: string;
    subtitle: string;
    allowed: string;
    allow: string;
    enabledCount: (granted: number, total: number) => string;
    allowAndContinue: string;
    skip: string;
    items: Record<PermissionKey, PermissionCopy>;
    smsDialog: {
      title: string;
      message: string;
      allow: string;
      cancel: string;
    };
  };
  home: {
    statusIdle: string;
    statusListening: string;
    statusSaving: string;
    statusPlaying: string;
    micOnBadge: (duration: string) => string;
    playingBadge: string;
    speakButtonLabel: string;
    stopButtonLabel: string;
    checkBills: string;
    readPhoto: string;
    notices: {
      recordingStoppedTitle: string;
      recordingStoppedBody: string;
      micIssueTitle: string;
      micIssueBody: string;
      micPermOffTitle: string;
      micPermOffBody: string;
      micUnavailableTitle: string;
      micUnavailableBody: string;
      smsPermTitle: string;
      smsPermBody: string;
      smsReadyTitle: string;
      smsReadyCount: (count: number) => string;
      smsReadyEmpty: string;
      cameraPermTitle: string;
      cameraPermBody: string;
      galleryPermTitle: string;
      galleryPermBody: string;
      confirmPreviewTitle: string;
      confirmCallDone: string;
      confirmWhatsappDone: string;
      callPreviewTitle: string;
      whatsappPreviewTitle: string;
      actionPreviewBody: string;
    };
    settings: {
      title: string;
      subtitle: string;
      previewCall: string;
      previewWhatsapp: string;
      reviewPermissions: string;
      backToWelcome: string;
      done: string;
    };
  };
  transcript: {
    voiceCaptured: (duration: string) => string;
    voiceBody: string;
    youSaid: string;
    saathiReply: string;
    noWordsHeard: string;
    serverFailedTitle: string;
    retrySend: string;
    playBack: string;
    stopPlayback: string;
    playReply: string;
    photoTaken: string;
    photoSelected: string;
    photoBodyCamera: string;
    photoBodyGallery: string;
    pickAnotherPhoto: string;
    openCallConfirm: string;
    openWhatsappConfirm: string;
    sharedFileBadge: string;
    sharedTextBadge: string;
    sharedReadyBody: string;
    sharedMoreFiles: (count: number) => string;
  };
  photoSheet: {
    title: string;
    subtitle: string;
    takePhotoTitle: string;
    takePhotoSubtitle: string;
    galleryTitle: string;
    gallerySubtitle: string;
    cancel: string;
  };
  confirmSheet: {
    callTitle: (name: string) => string;
    whatsappTitle: (name: string) => string;
    familyContact: string;
    previewRelation: string;
    noCallDetail: string;
    noMessageDetail: string;
    sampleMessage: string;
    yesCall: string;
    yesSend: string;
    cancel: string;
  };
}

const en: AppStrings = {
  brandName: 'Saathi',
  welcome: {
    greeting: 'Namaste',
    subtitle: 'Your calm voice companion for calls, bills, and reading letters aloud.',
    getStarted: 'Get Started',
  },
  language: {
    stepBadge: 'Step 1 of 2',
    title: 'Choose your language',
    subtitle: 'Saathi will listen and reply in the language you pick.',
    continue: 'Continue',
    save: 'Save Language',
    back: 'Go back',
  },
  permissions: {
    stepBadge: 'Step 2 of 2',
    title: 'Permissions',
    subtitle: 'Tap any row to allow real Android access.',
    allowed: 'Allowed',
    allow: 'Allow',
    enabledCount: (g, t) => `${g} of ${t} enabled`,
    allowAndContinue: 'Allow & Continue',
    skip: 'Skip for now',
    items: {
      microphone: { title: 'Microphone', description: 'To hear your voice' },
      sms: { title: 'SMS', description: 'To check pending bills' },
      gallery: { title: 'Gallery', description: 'To read saved bills or letters' },
      camera: { title: 'Camera', description: 'To take a photo of a bill or letter' },
      contactsAndCalls: {
        title: 'Contacts & Calls',
        description: 'To call family when you ask (preview)',
      },
    },
    smsDialog: {
      title: 'SMS Permission',
      message: 'Allow Saathi to read SMS messages so you can check pending bills.',
      allow: 'Allow',
      cancel: 'Cancel',
    },
  },
  home: {
    statusIdle: 'Tap to Speak',
    statusListening: 'Listening...',
    statusSaving: 'Thinking...',
    statusPlaying: 'Playing your voice',
    micOnBadge: (d) => `MIC ON · ${d}`,
    playingBadge: 'PLAYING',
    speakButtonLabel: 'SPEAK',
    stopButtonLabel: 'STOP',
    checkBills: 'Check bills',
    readPhoto: 'Read photo',
    notices: {
      recordingStoppedTitle: 'Recording stopped',
      recordingStoppedBody: 'No audio file was returned by the microphone. Please try again.',
      micIssueTitle: 'Microphone issue',
      micIssueBody: 'Could not stop the microphone recording cleanly. Please try again.',
      micPermOffTitle: 'Microphone permission off',
      micPermOffBody: 'Please allow Microphone access so Saathi can listen to your voice.',
      micUnavailableTitle: 'Microphone unavailable',
      micUnavailableBody: 'Could not start recording on this device. Please try again.',
      smsPermTitle: 'SMS permission needed',
      smsPermBody: 'Allow SMS access so Saathi can read your real inbox messages.',
      smsReadyTitle: 'SMS inbox ready',
      smsReadyCount: (c) =>
        `Read ${c} real messages from your phone. Bill extraction will be connected next.`,
      smsReadyEmpty: 'SMS access is granted, and no messages were found in the inbox.',
      cameraPermTitle: 'Camera permission needed',
      cameraPermBody: 'Allow Camera access so you can take a photo of a bill or letter.',
      galleryPermTitle: 'Gallery permission needed',
      galleryPermBody: 'Allow Gallery access so you can pick a saved bill or letter.',
      confirmPreviewTitle: 'Confirmation preview',
      confirmCallDone: 'Confirmed (preview only — calling is not connected yet).',
      confirmWhatsappDone: 'Confirmed (preview only — WhatsApp is not connected yet).',
      callPreviewTitle: 'Call confirmation',
      whatsappPreviewTitle: 'WhatsApp confirmation',
      actionPreviewBody:
        'Preview of the confirmation sheet before placing a real call or message.',
    },
    settings: {
      title: 'Saathi Settings',
      subtitle: 'Real Microphone, Camera, Gallery, and SMS permissions are active.',
      previewCall: 'Preview call confirmation',
      previewWhatsapp: 'Preview WhatsApp confirmation',
      reviewPermissions: 'Review permissions',
      backToWelcome: 'Back to Welcome screen',
      done: 'Done',
    },
  },
  transcript: {
    voiceCaptured: (d) => `Voice captured · ${d}`,
    voiceBody: 'Could not reach the Saathi server. Your voice is saved locally — you can play it back or retry.',
    youSaid: 'You said',
    saathiReply: 'Saathi',
    noWordsHeard: 'No speech detected clearly.',
    serverFailedTitle: 'Server unavailable',
    retrySend: 'Try again',
    playBack: 'Play my voice',
    stopPlayback: 'Stop',
    playReply: 'Listen again',
    photoTaken: 'Photo taken',
    photoSelected: 'Photo selected',
    photoBodyCamera: 'Loaded cleanly from your camera. Reading text aloud will be connected next.',
    photoBodyGallery: 'Loaded cleanly from your gallery. Reading text aloud will be connected next.',
    pickAnotherPhoto: 'Pick another photo',
    openCallConfirm: 'Open call confirmation',
    openWhatsappConfirm: 'Open WhatsApp confirmation',
    sharedFileBadge: 'Shared to Saathi',
    sharedTextBadge: 'Shared text',
    sharedReadyBody: 'Saved locally on your phone and ready to send to the server later.',
    sharedMoreFiles: (n) => `+${n} more file(s) received`,
  },
  photoSheet: {
    title: 'Read a photo',
    subtitle: 'Take a clear picture or pick one from your gallery.',
    takePhotoTitle: 'Take a photo',
    takePhotoSubtitle: 'Open camera',
    galleryTitle: 'Choose from Gallery',
    gallerySubtitle: 'Pick a saved bill or letter',
    cancel: 'Cancel',
  },
  confirmSheet: {
    callTitle: (n) => `Call ${n}?`,
    whatsappTitle: (n) => `Send WhatsApp to ${n}?`,
    familyContact: 'Family Contact',
    previewRelation: 'Confirmation preview',
    noCallDetail: 'Preview only — no call placed',
    noMessageDetail: 'Preview only — no message sent',
    sampleMessage: '“Your confirmation message appears here.”',
    yesCall: 'Yes, Call',
    yesSend: 'Yes, Send',
    cancel: 'Cancel',
  },
};

const hi: AppStrings = {
  brandName: 'साथी',
  welcome: {
    greeting: 'नमस्ते',
    subtitle: 'कॉल, बिल और चिट्ठियाँ पढ़कर सुनाने वाला आपका शांत आवाज़ साथी।',
    getStarted: 'शुरू करें',
  },
  language: {
    stepBadge: 'चरण 1 / 2',
    title: 'अपनी भाषा चुनें',
    subtitle: 'साथी आपकी चुनी हुई भाषा में सुनेगा और जवाब देगा।',
    continue: 'आगे बढ़ें',
    save: 'भाषा सहेजें',
    back: 'पीछे जाएँ',
  },
  permissions: {
    stepBadge: 'चरण 2 / 2',
    title: 'अनुमतियाँ',
    subtitle: 'फ़ोन की असली अनुमति देने के लिए किसी भी विकल्प पर टैप करें।',
    allowed: 'अनुमत',
    allow: 'अनुमति दें',
    enabledCount: (g, t) => `${t} में से ${g} चालू`,
    allowAndContinue: 'अनुमति दें और आगे बढ़ें',
    skip: 'अभी छोड़ें',
    items: {
      microphone: { title: 'माइक्रोफ़ोन', description: 'आपकी आवाज़ सुनने के लिए' },
      sms: { title: 'एसएमएस (SMS)', description: 'बकाया बिल देखने के लिए' },
      gallery: { title: 'गैलरी', description: 'सहेजे गए बिल या पत्र पढ़ने के लिए' },
      camera: { title: 'कैमरा', description: 'बिल या पत्र की फ़ोटो लेने के लिए' },
      contactsAndCalls: {
        title: 'संपर्क और कॉल',
        description: 'आपके कहने पर परिवार को कॉल करने के लिए (पूर्वावलोकन)',
      },
    },
    smsDialog: {
      title: 'एसएमएस अनुमति',
      message: 'बकाया बिल जाँचने के लिए साथी को एसएमएस पढ़ने की अनुमति दें।',
      allow: 'अनुमति दें',
      cancel: 'रद्द करें',
    },
  },
  home: {
    statusIdle: 'बोलने के लिए दबाएँ',
    statusListening: 'सुन रहा हूँ...',
    statusSaving: 'सोच रहा हूँ...',
    statusPlaying: 'आपकी आवाज़ चल रही है',
    micOnBadge: (d) => `माइक चालू · ${d}`,
    playingBadge: 'चल रहा है',
    speakButtonLabel: 'बोलें',
    stopButtonLabel: 'रोकें',
    checkBills: 'बिल देखें',
    readPhoto: 'फ़ोटो पढ़ें',
    notices: {
      recordingStoppedTitle: 'रिकॉर्डिंग रुक गई',
      recordingStoppedBody: 'माइक्रोफ़ोन से कोई ऑडियो फ़ाइल नहीं मिली। कृपया फिर से कोशिश करें।',
      micIssueTitle: 'माइक्रोफ़ोन समस्या',
      micIssueBody: 'रिकॉर्डिंग सही से बंद नहीं हो सकी। कृपया दोबारा कोशिश करें।',
      micPermOffTitle: 'माइक्रोफ़ोन अनुमति बंद है',
      micPermOffBody: 'कृपया माइक्रोफ़ोन की अनुमति दें ताकि साथी आपकी आवाज़ सुन सके।',
      micUnavailableTitle: 'माइक्रोफ़ोन उपलब्ध नहीं है',
      micUnavailableBody: 'इस फ़ोन पर रिकॉर्डिंग शुरू नहीं हो सकी। कृपया फिर प्रयास करें।',
      smsPermTitle: 'एसएमएस अनुमति ज़रूरी है',
      smsPermBody: 'असली संदेश पढ़ने के लिए एसएमएस की अनुमति दें।',
      smsReadyTitle: 'एसएमएस इनबॉक्स तैयार है',
      smsReadyCount: (c) =>
        `फ़ोन से ${c} असली संदेश पढ़े गए। बिल पहचानने की सुविधा आगे जोड़ी जाएगी।`,
      smsReadyEmpty: 'एसएमएस अनुमति मिल गई है, इनबॉक्स में कोई संदेश नहीं मिला।',
      cameraPermTitle: 'कैमरा अनुमति ज़रूरी है',
      cameraPermBody: 'बिल या पत्र की फ़ोटो लेने के लिए कैमरे की अनुमति दें।',
      galleryPermTitle: 'गैलरी अनुमति ज़रूरी है',
      galleryPermBody: 'सहेजा गया बिल या पत्र चुनने के लिए गैलरी की अनुमति दें।',
      confirmPreviewTitle: 'पुष्टि पूर्वावलोकन',
      confirmCallDone: 'पुष्टि हुई (केवल पूर्वावलोकन — कॉल अभी जुड़ी नहीं है)।',
      confirmWhatsappDone: 'पुष्टि हुई (केवल पूर्वावलोकन — व्हाट्सएप अभी जुड़ा नहीं है)।',
      callPreviewTitle: 'कॉल पुष्टि',
      whatsappPreviewTitle: 'व्हाट्सएप पुष्टि',
      actionPreviewBody: 'असली कॉल या संदेश भेजने से पहले दिखने वाली पुष्टि स्क्रीन का पूर्वावलोकन।',
    },
    settings: {
      title: 'साथी सेटिंग्स',
      subtitle: 'असली माइक्रोफ़ोन, कैमरा, गैलरी और एसएमएस अनुमतियाँ सक्रिय हैं।',
      previewCall: 'कॉल पुष्टि देखें',
      previewWhatsapp: 'व्हाट्सएप पुष्टि देखें',
      reviewPermissions: 'अनुमतियाँ जाँचें',
      backToWelcome: 'स्वागत स्क्रीन पर जाएँ',
      done: 'ठीक है',
    },
  },
  transcript: {
    voiceCaptured: (d) => `आवाज़ रिकॉर्ड हुई · ${d}`,
    voiceBody: 'साथी सर्वर से संपर्क नहीं हो सका। आपकी आवाज़ फ़ोन में सुरक्षित है — दोबारा कोशिश करें।',
    youSaid: 'आपने कहा',
    saathiReply: 'साथी',
    noWordsHeard: 'आवाज़ साफ़ सुनाई नहीं दी।',
    serverFailedTitle: 'सर्वर उपलब्ध नहीं',
    retrySend: 'फिर कोशिश करें',
    playBack: 'मेरी आवाज़ सुनें',
    stopPlayback: 'रोकें',
    playReply: 'फिर सुनें',
    photoTaken: 'फ़ोटो ली गई',
    photoSelected: 'फ़ोटो चुनी गई',
    photoBodyCamera: 'कैमरे से फ़ोटो मिल गई है। पढ़कर सुनाने की सुविधा आगे जोड़ी जाएगी।',
    photoBodyGallery: 'गैलरी से फ़ोटो मिल गई है। पढ़कर सुनाने की सुविधा आगे जोड़ी जाएगी।',
    pickAnotherPhoto: 'दूसरी फ़ोटो चुनें',
    openCallConfirm: 'कॉल पुष्टि खोलें',
    openWhatsappConfirm: 'व्हाट्सएप पुष्टि खोलें',
    sharedFileBadge: 'साथी में साझा किया गया',
    sharedTextBadge: 'साझा किया गया संदेश',
    sharedReadyBody: 'फ़ोन में सुरक्षित सहेजा गया है, बाद में सर्वर पर भेजने के लिए तैयार।',
    sharedMoreFiles: (n) => `+${n} और फ़ाइलें मिलीं`,
  },
  photoSheet: {
    title: 'फ़ोटो पढ़ें',
    subtitle: 'साफ़ फ़ोटो खींचें या अपनी गैलरी से चुनें।',
    takePhotoTitle: 'फ़ोटो लें',
    takePhotoSubtitle: 'कैमरा खोलें',
    galleryTitle: 'गैलरी से चुनें',
    gallerySubtitle: 'सहेजा गया बिल या पत्र चुनें',
    cancel: 'रद्द करें',
  },
  confirmSheet: {
    callTitle: (n) => `${n} को कॉल करें?`,
    whatsappTitle: (n) => `${n} को व्हाट्सएप भेजें?`,
    familyContact: 'परिवार संपर्क',
    previewRelation: 'पुष्टि पूर्वावलोकन',
    noCallDetail: 'केवल पूर्वावलोकन — कोई कॉल नहीं लगेगी',
    noMessageDetail: 'केवल पूर्वावलोकन — कोई संदेश नहीं भेजा जाएगा',
    sampleMessage: '“आपका संदेश यहाँ दिखाई देगा।”',
    yesCall: 'हाँ, कॉल करें',
    yesSend: 'हाँ, भेजें',
    cancel: 'रद्द करें',
  },
};

const ta: AppStrings = {
  brandName: 'சாத்தி',
  welcome: {
    greeting: 'வணக்கம்',
    subtitle: 'அழைப்புகள், பில்கள் மற்றும் கடிதங்களைப் படித்துச் சொல்லும் உங்கள் குரல் துணை.',
    getStarted: 'தொடங்குங்கள்',
  },
  language: {
    stepBadge: 'படி 1 / 2',
    title: 'உங்கள் மொழியைத் தேர்வுசெய்க',
    subtitle: 'நீங்கள் தேர்ந்தெடுக்கும் மொழியில் சாத்தி கேட்டும் பதிலளிக்கும்.',
    continue: 'தொடரவும்',
    save: 'மொழியைச் சேமி',
    back: 'பின்செல்',
  },
  permissions: {
    stepBadge: 'படி 2 / 2',
    title: 'அனுமதிகள்',
    subtitle: 'உண்மையான Android அனுமதியை வழங்க எந்த வரிசையையும் தட்டவும்.',
    allowed: 'அனுமதி',
    allow: 'அனுமதி தா',
    enabledCount: (g, t) => `${t} இல் ${g} இயக்கப்பட்டது`,
    allowAndContinue: 'அனுமதித்துத் தொடரவும்',
    skip: 'இப்போதைக்கு தவிர்க்கவும்',
    items: {
      microphone: { title: 'மைக்ரோஃபோன்', description: 'உங்கள் குரலைக் கேட்க' },
      sms: { title: 'குறுஞ்செய்தி (SMS)', description: 'நிலுவை பில்களைப் பார்க்க' },
      gallery: { title: 'கேலரி', description: 'சேமித்த பில் அல்லது கடிதத்தைப் படிக்க' },
      camera: { title: 'கேமரா', description: 'பில் அல்லது கடிதத்தைப் புகைப்படம் எடுக்க' },
      contactsAndCalls: {
        title: 'தொடர்புகள் & அழைப்புகள்',
        description: 'கேட்கும்போது குடும்பத்தை அழைக்க (முன்னோட்டம்)',
      },
    },
    smsDialog: {
      title: 'SMS அனுமதி',
      message: 'நிலுவை பில்களைப் பார்க்க SMS படிக்க சாத்திக்கு அனுமதி தாருங்கள்.',
      allow: 'அனுமதி',
      cancel: 'ரத்து',
    },
  },
  home: {
    statusIdle: 'பேசத் தட்டவும்',
    statusListening: 'கேட்கிறேன்...',
    statusSaving: 'சிந்திக்கிறேன்...',
    statusPlaying: 'உங்கள் குரல் ஒலிக்கிறது',
    micOnBadge: (d) => `மைக் ஆன் · ${d}`,
    playingBadge: 'ஒலிக்கிறது',
    speakButtonLabel: 'பேசவும்',
    stopButtonLabel: 'நிறுத்து',
    checkBills: 'பில் பார்',
    readPhoto: 'படம் படி',
    notices: {
      recordingStoppedTitle: 'பதிவு நிறுத்தப்பட்டது',
      recordingStoppedBody: 'மைக்ரோஃபோனிலிருந்து ஆடியோ கோப்பு கிடைக்கவில்லை. மீண்டும் முயற்சிக்கவும்.',
      micIssueTitle: 'மைக்ரோஃபோன் சிக்கல்',
      micIssueBody: 'பதிவைச் சரியாக நிறுத்த முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
      micPermOffTitle: 'மைக்ரோஃபோன் அனுமதி இல்லை',
      micPermOffBody: 'உங்கள் குரலைக் கேட்க மைக்ரோஃபோன் அனுமதியை வழங்கவும்.',
      micUnavailableTitle: 'மைக்ரோஃபோன் கிடைக்கவில்லை',
      micUnavailableBody: 'இந்தச் சாதனத்தில் பதிவைத் தொடங்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
      smsPermTitle: 'SMS அனுமதி தேவை',
      smsPermBody: 'உண்மையான செய்திகளைப் படிக்க SMS அனுமதியை வழங்கவும்.',
      smsReadyTitle: 'SMS தயார்',
      smsReadyCount: (c) =>
        `உங்கள் போனிலிருந்து ${c} செய்திகள் படிக்கப்பட்டன. பில் பிரித்தெடுப்பு அடுத்து இணைக்கப்படும்.`,
      smsReadyEmpty: 'SMS அனுமதி கிடைத்தது, ஆனால் செய்திகள் எதுவும் இல்லை.',
      cameraPermTitle: 'கேமரா அனுமதி தேவை',
      cameraPermBody: 'பில் அல்லது கடிதத்தைப் புகைப்படம் எடுக்க கேமரா அனுமதியை வழங்கவும்.',
      galleryPermTitle: 'கேலரி அனுமதி தேவை',
      galleryPermBody: 'சேமித்த படத்தைத் தேர்வுசெய்ய கேலரி அனுமதியை வழங்கவும்.',
      confirmPreviewTitle: 'உறுதிப்படுத்தல் முன்னோட்டம்',
      confirmCallDone: 'உறுதி செய்யப்பட்டது (முன்னோட்டம் மட்டுமே — அழைப்பு இணைக்கப்படவில்லை).',
      confirmWhatsappDone: 'உறுதி செய்யப்பட்டது (முன்னோட்டம் மட்டுமே — WhatsApp இணைக்கப்படவில்லை).',
      callPreviewTitle: 'அழைப்பு உறுதிப்படுத்தல்',
      whatsappPreviewTitle: 'WhatsApp உறுதிப்படுத்தல்',
      actionPreviewBody: 'உண்மையான அழைப்பு அல்லது செய்தி அனுப்பும் முன் தோன்றும் உறுதிப்படுத்தல்.',
    },
    settings: {
      title: 'சாத்தி அமைப்புகள்',
      subtitle: 'மைக்ரோஃபோன், கேமரா, கேலரி மற்றும் SMS அனுமதிகள் செயலில் உள்ளன.',
      previewCall: 'அழைப்பு உறுதிப்படுத்தல் பார்',
      previewWhatsapp: 'WhatsApp உறுதிப்படுத்தல் பார்',
      reviewPermissions: 'அனுமதிகளைப் பார்',
      backToWelcome: 'வரவேற்பு திரைக்குச் செல்',
      done: 'முடிந்தது',
    },
  },
  transcript: {
    voiceCaptured: (d) => `குரல் பதிவானது · ${d}`,
    voiceBody: 'சர்வரைத் தொடர்புகொள்ள முடியவில்லை. உங்கள் குரல் சேமிக்கப்பட்டுள்ளது — மீண்டும் முயற்சிக்கவும்.',
    youSaid: 'நீங்கள் சொன்னது',
    saathiReply: 'சாத்தி',
    noWordsHeard: 'பேச்சு தெளிவாகக் கேட்கவில்லை.',
    serverFailedTitle: 'சர்வர் கிடைக்கவில்லை',
    retrySend: 'மீண்டும் முயற்சி',
    playBack: 'என் குரலைக் கேள்',
    stopPlayback: 'நிறுத்து',
    playReply: 'மீண்டும் கேள்',
    photoTaken: 'படம் எடுக்கப்பட்டது',
    photoSelected: 'படம் தேர்ந்தெடுக்கப்பட்டது',
    photoBodyCamera: 'கேமராவில் இருந்து படம் பெறப்பட்டது. வாசிக்கும் வசதி அடுத்து இணைக்கப்படும்.',
    photoBodyGallery: 'கேலரியில் இருந்து படம் பெறப்பட்டது. வாசிக்கும் வசதி அடுத்து இணைக்கப்படும்.',
    pickAnotherPhoto: 'வேறு படம் தேர்வுசெய்க',
    openCallConfirm: 'அழைப்பு உறுதிப்படுத்தலைத் திற',
    openWhatsappConfirm: 'WhatsApp உறுதிப்படுத்தலைத் திற',
    sharedFileBadge: 'சாத்தியில் பகிரப்பட்டது',
    sharedTextBadge: 'பகிரப்பட்ட உரை',
    sharedReadyBody: 'உங்கள் போனில் சேமிக்கப்பட்டுள்ளது, பின்னர் சர்வருக்கு அனுப்பத் தயாராக உள்ளது.',
    sharedMoreFiles: (n) => `மேலும் ${n} கோப்புகள் கிடைத்தன`,
  },
  photoSheet: {
    title: 'படத்தைப் படிக்கவும்',
    subtitle: 'தெளிவான படம் எடுக்கவும் அல்லது கேலரியில் இருந்து தேர்வுசெய்க.',
    takePhotoTitle: 'படம் எடுக்கவும்',
    takePhotoSubtitle: 'கேமராவைத் திற',
    galleryTitle: 'கேலரியில் தேர்வுசெய்க',
    gallerySubtitle: 'சேமித்த பில் அல்லது கடிதத்தைத் தேர்வுசெய்க',
    cancel: 'ரத்து',
  },
  confirmSheet: {
    callTitle: (n) => `${n}-க்கு அழைக்கவா?`,
    whatsappTitle: (n) => `${n}-க்கு WhatsApp அனுப்பவா?`,
    familyContact: 'குடும்பத் தொடர்பு',
    previewRelation: 'உறுதிப்படுத்தல் முன்னோட்டம்',
    noCallDetail: 'முன்னோட்டம் மட்டுமே — அழைப்பு செய்யப்படாது',
    noMessageDetail: 'முன்னோட்டம் மட்டுமே — செய்தி அனுப்பப்படாது',
    sampleMessage: '“உங்கள் செய்தி இங்கே தோன்றும்.”',
    yesCall: 'ஆம், அழைக்கவும்',
    yesSend: 'ஆம், அனுப்பவும்',
    cancel: 'ரத்து',
  },
};

const te: AppStrings = {
  brandName: 'సాథి',
  welcome: {
    greeting: 'నమస్కారం',
    subtitle: 'కాల్స్, బిల్లులు మరియు లేఖలను చదివి వినిపించే మీ వాయిస్ సహాయకుడు.',
    getStarted: 'ప్రారంభించండి',
  },
  language: {
    stepBadge: 'దశ 1 / 2',
    title: 'మీ భాషను ఎంచుకోండి',
    subtitle: 'మీరు ఎంచుకున్న భాషలో సాథి విని సమాధానం ఇస్తుంది.',
    continue: 'కొనసాగండి',
    save: 'భాషను సేవ్ చేయండి',
    back: 'వెనక్కి',
  },
  permissions: {
    stepBadge: 'దశ 2 / 2',
    title: 'అనుమతులు',
    subtitle: 'నిజమైన Android అనుమతి ఇవ్వడానికి ఏదైనా వరుసను నొక్కండి.',
    allowed: 'అనుమతి',
    allow: 'అనుమతి ఇవ్వు',
    enabledCount: (g, t) => `${t} లో ${g} ప్రారంభించబడ్డాయి`,
    allowAndContinue: 'అనుమతించి కొనసాగండి',
    skip: 'ఇప్పుడే దాటవేయండి',
    items: {
      microphone: { title: 'మైక్రోఫోన్', description: 'మీ గొంతును వినడానికి' },
      sms: { title: 'SMS', description: 'బకాయి బిల్లులను చూడటానికి' },
      gallery: { title: 'గ్యాలరీ', description: 'సేవ్ చేసిన బిల్లు లేదా లేఖ చదవడానికి' },
      camera: { title: 'కెమెరా', description: 'బిల్లు లేదా లేఖ ఫోటో తీయడానికి' },
      contactsAndCalls: {
        title: 'కాంటాక్ట్స్ & కాల్స్',
        description: 'మీరు అడిగినప్పుడు కుటుంబానికి కాల్ చేయడానికి (ప్రివ్యూ)',
      },
    },
    smsDialog: {
      title: 'SMS అనుమతి',
      message: 'బకాయి బిల్లులు చూడటానికి SMS చదివే అనుమతి సాథికి ఇవ్వండి.',
      allow: 'అనుమతి',
      cancel: 'రద్దు',
    },
  },
  home: {
    statusIdle: 'మాట్లాడటానికి నొక్కండి',
    statusListening: 'వింటున్నాను...',
    statusSaving: 'ఆలోచిస్తున్నాను...',
    statusPlaying: 'మీ గొంతు వినిపిస్తోంది',
    micOnBadge: (d) => `మైక్ ఆన్ · ${d}`,
    playingBadge: 'ప్లే అవుతోంది',
    speakButtonLabel: 'మాట్లాడండి',
    stopButtonLabel: 'ఆపండి',
    checkBills: 'బిల్లులు',
    readPhoto: 'ఫోటో చదువు',
    notices: {
      recordingStoppedTitle: 'రికార్డింగ్ ఆగింది',
      recordingStoppedBody: 'మైక్రోఫోన్ నుండి ఆడియో ఫైల్ రాలేదు. దయచేసి మళ్ళీ ప్రయత్నించండి.',
      micIssueTitle: 'మైక్రోఫోన్ సమస్య',
      micIssueBody: 'రికార్డింగ్‌ను సరిగ్గా ఆపలేకపోయాము. మళ్ళీ ప్రయత్నించండి.',
      micPermOffTitle: 'మైక్రోఫోన్ అనుమతి లేదు',
      micPermOffBody: 'మీ గొంతును వినడానికి మైక్రోఫోన్ అనుమతి ఇవ్వండి.',
      micUnavailableTitle: 'మైక్రోఫోన్ అందుబాటులో లేదు',
      micUnavailableBody: 'ఈ ఫోన్‌లో రికార్డింగ్ ప్రారంభించలేకపోయాము. మళ్ళీ ప్రయత్నించండి.',
      smsPermTitle: 'SMS అనుమతి అవసరం',
      smsPermBody: 'నిజమైన సందేశాలను చదవడానికి SMS అనుమతి ఇవ్వండి.',
      smsReadyTitle: 'SMS ఇన్‌బాక్స్ సిద్ధం',
      smsReadyCount: (c) =>
        `ఫోన్ నుండి ${c} నిజమైన సందేశాలు చదవబడ్డాయి. బిల్లు విశ్లేషణ తదుపరి జోడించబడుతుంది.`,
      smsReadyEmpty: 'SMS అనుమతి ఉంది, కానీ ఇన్‌బాక్స్‌లో సందేశాలు లేవు.',
      cameraPermTitle: 'కెమెరా అనుమతి అవసరం',
      cameraPermBody: 'బిల్లు లేదా లేఖ ఫోటో తీయడానికి కెమెరా అనుమతి ఇవ్వండి.',
      galleryPermTitle: 'గ్యాలరీ అనుమతి అవసరం',
      galleryPermBody: 'సేవ్ చేసిన చిత్రాన్ని ఎంచుకోవడానికి గ్యాలరీ అనుమతి ఇవ్వండి.',
      confirmPreviewTitle: 'నిర్ధారణ ప్రివ్యూ',
      confirmCallDone: 'నిర్ధారించబడింది (ప్రివ్యూ మాత్రమే — కాల్ ఇంకా కనెక్ట్ కాలేదు).',
      confirmWhatsappDone: 'నిర్ధారించబడింది (ప్రివ్యూ మాత్రమే — WhatsApp ఇంకా కనెక్ట్ కాలేదు).',
      callPreviewTitle: 'కాల్ నిర్ధారణ',
      whatsappPreviewTitle: 'WhatsApp నిర్ధారణ',
      actionPreviewBody: 'నిజమైన కాల్ లేదా మెసేజ్ పంపే ముందు కనిపించే నిర్ధారణ ప్రివ్యూ.',
    },
    settings: {
      title: 'సాథి సెట్టింగ్స్',
      subtitle: 'మైక్రోఫోన్, కెమెరా, గ్యాలరీ మరియు SMS అనుమతులు యాక్టివ్‌గా ఉన్నాయి.',
      previewCall: 'కాల్ నిర్ధారణ ప్రివ్యూ',
      previewWhatsapp: 'WhatsApp నిర్ధారణ ప్రివ్యూ',
      reviewPermissions: 'అనుమతులను సమీక్షించండి',
      backToWelcome: 'స్వాగత స్క్రీన్‌కు వెళ్ళండి',
      done: 'పూర్తి',
    },
  },
  transcript: {
    voiceCaptured: (d) => `గొంతు రికార్డ్ అయింది · ${d}`,
    voiceBody: 'సర్వర్‌ను చేరుకోలేకపోయాము. మీ గొంతు సేవ్ అయింది — మళ్ళీ ప్రయత్నించండి.',
    youSaid: 'మీరు చెప్పింది',
    saathiReply: 'సాథి',
    noWordsHeard: 'మాటలు స్పష్టంగా వినిపించలేదు.',
    serverFailedTitle: 'సర్వర్ అందుబాటులో లేదు',
    retrySend: 'మళ్ళీ ప్రయత్నించండి',
    playBack: 'నా గొంతు విను',
    stopPlayback: 'ఆపు',
    playReply: 'మళ్ళీ విను',
    photoTaken: 'ఫోటో తీయబడింది',
    photoSelected: 'ఫోటో ఎంచుకోబడింది',
    photoBodyCamera: 'కెమెరా నుండి ఫోటో వచ్చింది. చదివి వినిపించే ఫీచర్ తదుపరి జోడించబడుతుంది.',
    photoBodyGallery: 'గ్యాలరీ నుండి ఫోటో వచ్చింది. చదివి వినిపించే ఫీచర్ తదుపరి జోడించబడుతుంది.',
    pickAnotherPhoto: 'మరో ఫోటో ఎంచుకోండి',
    openCallConfirm: 'కాల్ నిర్ధారణ తెరువు',
    openWhatsappConfirm: 'WhatsApp నిర్ధారణ తెరువు',
    sharedFileBadge: 'సాథికి షేర్ చేయబడింది',
    sharedTextBadge: 'షేర్ చేసిన టెక్స్ట్',
    sharedReadyBody: 'ఫోన్‌లో సేవ్ అయింది, తర్వాత సర్వర్‌కు పంపడానికి సిద్ధంగా ఉంది.',
    sharedMoreFiles: (n) => `మరో ${n} ఫైల్స్ వచ్చాయి`,
  },
  photoSheet: {
    title: 'ఫోటో చదవండి',
    subtitle: 'స్పష్టమైన ఫోటో తీయండి లేదా గ్యాలరీ నుండి ఎంచుకోండి.',
    takePhotoTitle: 'ఫోటో తీయండి',
    takePhotoSubtitle: 'కెమెరా తెరవండి',
    galleryTitle: 'గ్యాలరీ నుండి ఎంచుకోండి',
    gallerySubtitle: 'సేవ్ చేసిన బిల్లు లేదా లేఖ ఎంచుకోండి',
    cancel: 'రద్దు',
  },
  confirmSheet: {
    callTitle: (n) => `${n}కి కాల్ చేయాలా?`,
    whatsappTitle: (n) => `${n}కి WhatsApp పంపాలా?`,
    familyContact: 'కుటుంబ పరిచయం',
    previewRelation: 'నిర్ధారణ ప్రివ్యూ',
    noCallDetail: 'ప్రివ్యూ మాత్రమే — కాల్ చేయబడదు',
    noMessageDetail: 'ప్రివ్యూ మాత్రమే — సందేశం పంపబడదు',
    sampleMessage: '“మీ సందేశం ఇక్కడ కనిపిస్తుంది.”',
    yesCall: 'అవును, కాల్ చేయి',
    yesSend: 'అవును, పంపు',
    cancel: 'రద్దు',
  },
};

const mr: AppStrings = {
  brandName: 'साथी',
  welcome: {
    greeting: 'नमस्कार',
    subtitle: 'कॉल, बिले आणि पत्रे वाचून दाखवणारा तुमचा शांत आवाज साथी.',
    getStarted: 'सुरू करा',
  },
  language: {
    stepBadge: 'टप्पा 1 / 2',
    title: 'तुमची भाषा निवडा',
    subtitle: 'तुम्ही निवडलेल्या भाषेत साथी ऐकेल आणि उत्तर देईल.',
    continue: 'पुढे जा',
    save: 'भाषा जतन करा',
    back: 'मागे जा',
  },
  permissions: {
    stepBadge: 'टप्पा 2 / 2',
    title: 'परवानग्या',
    subtitle: 'खरी Android परवानगी देण्यासाठी कोणत्याही ओळीवर टॅप करा.',
    allowed: 'मान्य',
    allow: 'परवानगी द्या',
    enabledCount: (g, t) => `${t} पैकी ${g} सुरू`,
    allowAndContinue: 'परवानगी द्या व पुढे जा',
    skip: 'आत्ता वगळा',
    items: {
      microphone: { title: 'मायक्रोफोन', description: 'तुमचा आवाज ऐकण्यासाठी' },
      sms: { title: 'एसएमएस (SMS)', description: 'थकीत बिले तपासण्यासाठी' },
      gallery: { title: 'गॅलरी', description: 'जतन केलेली बिले किंवा पत्रे वाचण्यासाठी' },
      camera: { title: 'कॅमेरा', description: 'बिल किंवा पत्राचा फोटो काढण्यासाठी' },
      contactsAndCalls: {
        title: 'संपर्क आणि कॉल',
        description: 'तुम्ही सांगितल्यावर कुटुंबाला कॉल करण्यासाठी (पूर्वावलोकन)',
      },
    },
    smsDialog: {
      title: 'SMS परवानगी',
      message: 'थकीत बिले तपासण्यासाठी साथीला SMS वाचण्याची परवानगी द्या.',
      allow: 'परवानगी द्या',
      cancel: 'रद्द करा',
    },
  },
  home: {
    statusIdle: 'बोलण्यासाठी दाबा',
    statusListening: 'ऐकत आहे...',
    statusSaving: 'विचार करत आहे...',
    statusPlaying: 'तुमचा आवाज सुरू आहे',
    micOnBadge: (d) => `माइक चालू · ${d}`,
    playingBadge: 'सुरू आहे',
    speakButtonLabel: 'बोला',
    stopButtonLabel: 'थांबवा',
    checkBills: 'बिले पहा',
    readPhoto: 'फोटो वाचा',
    notices: {
      recordingStoppedTitle: 'रेकॉर्डिंग थांबले',
      recordingStoppedBody: 'मायक्रोफोनकडून ऑडिओ फाइल मिळाली नाही. कृपया पुन्हा प्रयत्न करा.',
      micIssueTitle: 'मायक्रोफोन अडचण',
      micIssueBody: 'रेकॉर्डिंग नीट थांबवता आले नाही. कृपया पुन्हा प्रयत्न करा.',
      micPermOffTitle: 'मायक्रोफोन परवानगी बंद आहे',
      micPermOffBody: 'तुमचा आवाज ऐकण्यासाठी मायक्रोफोनची परवानगी द्या.',
      micUnavailableTitle: 'मायक्रोफोन उपलब्ध नाही',
      micUnavailableBody: 'या फोनवर रेकॉर्डिंग सुरू करता आले नाही. पुन्हा प्रयत्न करा.',
      smsPermTitle: 'SMS परवानगी आवश्यक',
      smsPermBody: 'खरे संदेश वाचण्यासाठी SMS परवानगी द्या.',
      smsReadyTitle: 'SMS इनबॉक्स तयार',
      smsReadyCount: (c) =>
        `फोनमधून ${c} खरे संदेश वाचले गेले. बिल ओळखण्याची सुविधा पुढे जोडली जाईल.`,
      smsReadyEmpty: 'SMS परवानगी मिळाली आहे, इनबॉक्समध्ये संदेश नाहीत.',
      cameraPermTitle: 'कॅमेरा परवानगी आवश्यक',
      cameraPermBody: 'बिल किंवा पत्राचा फोटो काढण्यासाठी कॅमेरा परवानगी द्या.',
      galleryPermTitle: 'गॅलरी परवानगी आवश्यक',
      galleryPermBody: 'जतन केलेला फोटो निवडण्यासाठी गॅलरी परवानगी द्या.',
      confirmPreviewTitle: 'पुष्टी पूर्वावलोकन',
      confirmCallDone: 'पुष्टी झाली (फक्त पूर्वावलोकन — कॉल अजून जोडलेले नाहीत).',
      confirmWhatsappDone: 'पुष्टी झाली (फक्त पूर्वावलोकन — WhatsApp अजून जोडलेले नाही).',
      callPreviewTitle: 'कॉल पुष्टी',
      whatsappPreviewTitle: 'WhatsApp पुष्टी',
      actionPreviewBody: 'खरा कॉल किंवा संदेश पाठवण्यापूर्वी दिसणारी पुष्टी स्क्रीन.',
    },
    settings: {
      title: 'साथी सेटिंग्ज',
      subtitle: 'मायक्रोफोन, कॅमेरा, गॅलरी आणि SMS परवानग्या सक्रिय आहेत.',
      previewCall: 'कॉल पुष्टी पहा',
      previewWhatsapp: 'WhatsApp पुष्टी पहा',
      reviewPermissions: 'परवानग्या तपासा',
      backToWelcome: 'स्वागत स्क्रीनवर जा',
      done: 'पूर्ण',
    },
  },
  transcript: {
    voiceCaptured: (d) => `आवाज रेकॉर्ड झाला · ${d}`,
    voiceBody: 'सर्व्हरशी संपर्क होऊ शकला नाही. तुमचा आवाज सुरक्षित आहे — पुन्हा प्रयत्न करा.',
    youSaid: 'तुम्ही म्हणालात',
    saathiReply: 'साथी',
    noWordsHeard: 'बोलणे स्पष्ट ऐकू आले नाही.',
    serverFailedTitle: 'सर्व्हर उपलब्ध नाही',
    retrySend: 'पुन्हा प्रयत्न करा',
    playBack: 'माझा आवाज ऐका',
    stopPlayback: 'थांबवा',
    playReply: 'पुन्हा ऐका',
    photoTaken: 'फोटो काढला',
    photoSelected: 'फोटो निवडला',
    photoBodyCamera: 'कॅमेऱ्यातून फोटो मिळाला आहे. वाचून दाखवण्याची सुविधा पुढे जोडली जाईल.',
    photoBodyGallery: 'गॅलरीतून फोटो मिळाला आहे. वाचून दाखवण्याची सुविधा पुढे जोडली जाईल.',
    pickAnotherPhoto: 'दुसरा फोटो निवडा',
    openCallConfirm: 'कॉल पुष्टी उघडा',
    openWhatsappConfirm: 'WhatsApp पुष्टी उघडा',
    sharedFileBadge: 'साथीमध्ये शेअर केले',
    sharedTextBadge: 'शेअर केलेला मजकूर',
    sharedReadyBody: 'फोनमध्ये जतन केले आहे, नंतर सर्व्हरवर पाठवण्यासाठी तयार.',
    sharedMoreFiles: (n) => `+${n} आणखी फाइल्स मिळाल्या`,
  },
  photoSheet: {
    title: 'फोटो वाचा',
    subtitle: 'स्पष्ट फोटो काढा किंवा गॅलरीतून निवडा.',
    takePhotoTitle: 'फोटो घ्या',
    takePhotoSubtitle: 'कॅमेरा उघडा',
    galleryTitle: 'गॅलरीतून निवडा',
    gallerySubtitle: 'जतन केलेले बिल किंवा पत्र निवडा',
    cancel: 'रद्द करा',
  },
  confirmSheet: {
    callTitle: (n) => `${n} यांना कॉल करायचा?`,
    whatsappTitle: (n) => `${n} यांना WhatsApp पाठवायचा?`,
    familyContact: 'कौटुंबिक संपर्क',
    previewRelation: 'पुष्टी पूर्वावलोकन',
    noCallDetail: 'फक्त पूर्वावलोकन — कॉल केला जाणार नाही',
    noMessageDetail: 'फक्त पूर्वावलोकन — संदेश पाठवला जाणार नाही',
    sampleMessage: '“तुमचा संदेश येथे दिसेल.”',
    yesCall: 'होय, कॉल करा',
    yesSend: 'होय, पाठवा',
    cancel: 'रद्द करा',
  },
};

const bn: AppStrings = {
  brandName: 'সাথী',
  welcome: {
    greeting: 'নমস্কার',
    subtitle: 'কল, বিল এবং চিঠি পড়ে শোনানোর জন্য আপনার শান্ত কণ্ঠ সাথী।',
    getStarted: 'শুরু করুন',
  },
  language: {
    stepBadge: 'ধাপ 1 / 2',
    title: 'আপনার ভাষা বেছে নিন',
    subtitle: 'আপনার বেছে নেওয়া ভাষাতেই সাথী শুনবে ও উত্তর দেবে।',
    continue: 'এগিয়ে যান',
    save: 'ভাষা সংরক্ষণ করুন',
    back: 'ফিরে যান',
  },
  permissions: {
    stepBadge: 'ধাপ 2 / 2',
    title: 'অনুমতি',
    subtitle: 'আসল Android অনুমতি দিতে যেকোনো সারিতে ট্যাপ করুন।',
    allowed: 'অনুমোদিত',
    allow: 'অনুমতি দিন',
    enabledCount: (g, t) => `${t}-এর মধ্যে ${g} চালু`,
    allowAndContinue: 'অনুমতি দিন ও এগিয়ে যান',
    skip: 'আপাতত বাদ দিন',
    items: {
      microphone: { title: 'মাইক্রোফোন', description: 'আপনার কণ্ঠ শোনার জন্য' },
      sms: { title: 'SMS', description: 'বাকি বিল দেখার জন্য' },
      gallery: { title: 'গ্যালারি', description: 'সংরক্ষিত বিল বা চিঠি পড়ার জন্য' },
      camera: { title: 'ক্যামেরা', description: 'বিল বা চিঠির ছবি তোলার জন্য' },
      contactsAndCalls: {
        title: 'কন্টাক্টস ও কল',
        description: 'আপনি বললে পরিবারকে কল করার জন্য (প্রিভিউ)',
      },
    },
    smsDialog: {
      title: 'SMS অনুমতি',
      message: 'বাকি বিল দেখতে সাথীকে SMS পড়ার অনুমতি দিন।',
      allow: 'অনুমতি দিন',
      cancel: 'বাতিল',
    },
  },
  home: {
    statusIdle: 'কথা বলতে ট্যাপ করুন',
    statusListening: 'শুনছি...',
    statusSaving: 'ভাবছি...',
    statusPlaying: 'আপনার কণ্ঠ চলছে',
    micOnBadge: (d) => `মাইক চালু · ${d}`,
    playingBadge: 'চলছে',
    speakButtonLabel: 'বলুন',
    stopButtonLabel: 'থামান',
    checkBills: 'বিল দেখুন',
    readPhoto: 'ছবি পড়ুন',
    notices: {
      recordingStoppedTitle: 'রেকর্ডিং বন্ধ হয়েছে',
      recordingStoppedBody: 'মাইক্রোফোন থেকে কোনো অডিও ফাইল পাওয়া যায়নি। আবার চেষ্টা করুন।',
      micIssueTitle: 'মাইক্রোফোন সমস্যা',
      micIssueBody: 'রেকর্ডিং সঠিকভাবে বন্ধ করা যায়নি। আবার চেষ্টা করুন।',
      micPermOffTitle: 'মাইক্রোফোন অনুমতি বন্ধ',
      micPermOffBody: 'আপনার কণ্ঠ শুনতে মাইক্রোফোন অনুমতি দিন।',
      micUnavailableTitle: 'মাইক্রোফোন পাওয়া যাচ্ছে না',
      micUnavailableBody: 'এই ফোনে রেকর্ডিং শুরু করা যায়নি। আবার চেষ্টা করুন।',
      smsPermTitle: 'SMS অনুমতি প্রয়োজন',
      smsPermBody: 'আসল বার্তা পড়তে SMS অনুমতি দিন।',
      smsReadyTitle: 'SMS ইনবক্স প্রস্তুত',
      smsReadyCount: (c) =>
        `ফোন থেকে ${c}টি আসল বার্তা পড়া হয়েছে। বিল শনাক্তকরণ পরে যুক্ত হবে।`,
      smsReadyEmpty: 'SMS অনুমতি পাওয়া গেছে, ইনবক্সে কোনো বার্তা নেই।',
      cameraPermTitle: 'ক্যামেরা অনুমতি প্রয়োজন',
      cameraPermBody: 'বিল বা চিঠির ছবি তুলতে ক্যামেরা অনুমতি দিন।',
      galleryPermTitle: 'গ্যালারি অনুমতি প্রয়োজন',
      galleryPermBody: 'সংরক্ষিত ছবি বাছতে গ্যালারি অনুমতি দিন।',
      confirmPreviewTitle: 'নিশ্চিতকরণ প্রিভিউ',
      confirmCallDone: 'নিশ্চিত হয়েছে (শুধু প্রিভিউ — কল এখনও যুক্ত হয়নি)।',
      confirmWhatsappDone: 'নিশ্চিত হয়েছে (শুধু প্রিভিউ — WhatsApp এখনও যুক্ত হয়নি)।',
      callPreviewTitle: 'কল নিশ্চিতকরণ',
      whatsappPreviewTitle: 'WhatsApp নিশ্চিতকরণ',
      actionPreviewBody: 'আসল কল বা বার্তা পাঠানোর আগে দেখানো নিশ্চিতকরণ স্ক্রিন।',
    },
    settings: {
      title: 'সাথী সেটিংস',
      subtitle: 'মাইক্রোফোন, ক্যামেরা, গ্যালারি ও SMS অনুমতি সক্রিয় রয়েছে।',
      previewCall: 'কল নিশ্চিতকরণ দেখুন',
      previewWhatsapp: 'WhatsApp নিশ্চিতকরণ দেখুন',
      reviewPermissions: 'অনুমতি দেখুন',
      backToWelcome: 'স্বাগতম স্ক্রিনে যান',
      done: 'সম্পন্ন',
    },
  },
  transcript: {
    voiceCaptured: (d) => `কণ্ঠ রেকর্ড হয়েছে · ${d}`,
    voiceBody: 'সার্ভারে পৌঁছানো যায়নি। আপনার কণ্ঠ সংরক্ষিত আছে — আবার চেষ্টা করুন।',
    youSaid: 'আপনি বলেছেন',
    saathiReply: 'সাথী',
    noWordsHeard: 'কথা স্পষ্ট শোনা যায়নি।',
    serverFailedTitle: 'সার্ভার পাওয়া যাচ্ছে না',
    retrySend: 'আবার চেষ্টা করুন',
    playBack: 'আমার কণ্ঠ শুনুন',
    stopPlayback: 'থামান',
    playReply: 'আবার শুনুন',
    photoTaken: 'ছবি তোলা হয়েছে',
    photoSelected: 'ছবি বাছাই হয়েছে',
    photoBodyCamera: 'ক্যামেরা থেকে ছবি পাওয়া গেছে। পড়ে শোনানোর সুবিধা পরে যুক্ত হবে।',
    photoBodyGallery: 'গ্যালারি থেকে ছবি পাওয়া গেছে। পড়ে শোনানোর সুবিধা পরে যুক্ত হবে।',
    pickAnotherPhoto: 'অন্য ছবি বাছুন',
    openCallConfirm: 'কল নিশ্চিতকরণ খুলুন',
    openWhatsappConfirm: 'WhatsApp নিশ্চিতকরণ খুলুন',
    sharedFileBadge: 'সাথীতে শেয়ার হয়েছে',
    sharedTextBadge: 'শেয়ার করা লেখা',
    sharedReadyBody: 'ফোনে সংরক্ষিত হয়েছে, পরে সার্ভারে পাঠানোর জন্য প্রস্তুত।',
    sharedMoreFiles: (n) => `আরও ${n}টি ফাইল পাওয়া গেছে`,
  },
  photoSheet: {
    title: 'ছবি পড়ুন',
    subtitle: 'পরিষ্কার ছবি তুলুন অথবা গ্যালারি থেকে বেছে নিন।',
    takePhotoTitle: 'ছবি তুলুন',
    takePhotoSubtitle: 'ক্যামেরা খুলুন',
    galleryTitle: 'গ্যালারি থেকে বাছুন',
    gallerySubtitle: 'সংরক্ষিত বিল বা চিঠি বাছুন',
    cancel: 'বাতিল',
  },
  confirmSheet: {
    callTitle: (n) => `${n}-কে কল করবেন?`,
    whatsappTitle: (n) => `${n}-কে WhatsApp পাঠাবেন?`,
    familyContact: 'পরিবারের কন্টাক্ট',
    previewRelation: 'নিশ্চিতকরণ প্রিভিউ',
    noCallDetail: 'শুধু প্রিভিউ — কল করা হবে না',
    noMessageDetail: 'শুধু প্রিভিউ — বার্তা পাঠানো হবে না',
    sampleMessage: '“আপনার বার্তা এখানে দেখা যাবে।”',
    yesCall: 'হ্যাঁ, কল করুন',
    yesSend: 'হ্যাঁ, পাঠান',
    cancel: 'বাতিল',
  },
};

const kn: AppStrings = {
  brandName: 'ಸಾಥಿ',
  welcome: {
    greeting: 'ನಮಸ್ಕಾರ',
    subtitle: 'ಕರೆಗಳು, ಬಿಲ್‌ಗಳು ಮತ್ತು ಪತ್ರಗಳನ್ನು ಓದಿ ಹೇಳುವ ನಿಮ್ಮ ಧ್ವನಿ ಸಾಥಿ.',
    getStarted: 'ಪ್ರಾರಂಭಿಸಿ',
  },
  language: {
    stepBadge: 'ಹಂತ 1 / 2',
    title: 'ನಿಮ್ಮ ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ',
    subtitle: 'ನೀವು ಆಯ್ಕೆಮಾಡಿದ ಭಾಷೆಯಲ್ಲೇ ಸಾಥಿ ಕೇಳಿ ಉತ್ತರಿಸುತ್ತದೆ.',
    continue: 'ಮುಂದುವರಿಯಿರಿ',
    save: 'ಭಾಷೆಯನ್ನು ಉಳಿಸಿ',
    back: 'ಹಿಂದೆ',
  },
  permissions: {
    stepBadge: 'ಹಂತ 2 / 2',
    title: 'ಅನುಮತಿಗಳು',
    subtitle: 'ನಿಜವಾದ Android ಅನುಮತಿ ನೀಡಲು ಯಾವುದೇ ಸಾಲನ್ನು ಟ್ಯಾಪ್ ಮಾಡಿ.',
    allowed: 'ಅನುಮತಿ',
    allow: 'ಅನುಮತಿ ನೀಡಿ',
    enabledCount: (g, t) => `${t} ರಲ್ಲಿ ${g} ಸಕ್ರಿಯವಾಗಿದೆ`,
    allowAndContinue: 'ಅನುಮತಿ ನೀಡಿ ಮುಂದುವರಿಯಿರಿ',
    skip: 'ಈಗ ಬಿಡಿ',
    items: {
      microphone: { title: 'ಮೈಕ್ರೋಫೋನ್', description: 'ನಿಮ್ಮ ಧ್ವನಿಯನ್ನು ಕೇಳಲು' },
      sms: { title: 'SMS', description: 'ಬಾಕಿ ಬಿಲ್‌ಗಳನ್ನು ನೋಡಲು' },
      gallery: { title: 'ಗ್ಯಾಲರಿ', description: 'ಉಳಿಸಿದ ಬಿಲ್ ಅಥವಾ ಪತ್ರ ಓದಲು' },
      camera: { title: 'ಕ್ಯಾಮೆರಾ', description: 'ಬಿಲ್ ಅಥವಾ ಪತ್ರದ ಫೋಟೋ ತೆಗೆಯಲು' },
      contactsAndCalls: {
        title: 'ಸಂಪರ್ಕಗಳು & ಕರೆಗಳು',
        description: 'ನೀವು ಕೇಳಿದಾಗ ಕುಟುಂಬಕ್ಕೆ ಕರೆ ಮಾಡಲು (ಪೂರ್ವವೀಕ್ಷಣೆ)',
      },
    },
    smsDialog: {
      title: 'SMS ಅನುಮತಿ',
      message: 'ಬಾಕಿ ಬಿಲ್‌ಗಳನ್ನು ನೋಡಲು SMS ಓದಲು ಸಾಥಿಗೆ ಅನುಮತಿ ನೀಡಿ.',
      allow: 'ಅನುಮತಿ ನೀಡಿ',
      cancel: 'ರದ್ದು',
    },
  },
  home: {
    statusIdle: 'ಮಾತನಾಡಲು ಒತ್ತಿ',
    statusListening: 'ಕೇಳುತ್ತಿದ್ದೇನೆ...',
    statusSaving: 'ಯೋಚಿಸುತ್ತಿದ್ದೇನೆ...',
    statusPlaying: 'ನಿಮ್ಮ ಧ್ವನಿ ಕೇಳಿಸುತ್ತಿದೆ',
    micOnBadge: (d) => `ಮೈಕ್ ಆನ್ · ${d}`,
    playingBadge: 'ಕೇಳುತ್ತಿದೆ',
    speakButtonLabel: 'ಮಾತನಾಡಿ',
    stopButtonLabel: 'ನಿಲ್ಲಿಸಿ',
    checkBills: 'ಬಿಲ್‌ಗಳು',
    readPhoto: 'ಫೋಟೋ ಓದಿ',
    notices: {
      recordingStoppedTitle: 'ರೆಕಾರ್ಡಿಂಗ್ ನಿಂತಿದೆ',
      recordingStoppedBody: 'ಮೈಕ್ರೋಫೋನ್‌ನಿಂದ ಆಡಿಯೋ ಫೈಲ್ ಬರಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
      micIssueTitle: 'ಮೈಕ್ರೋಫೋನ್ ಸಮಸ್ಯೆ',
      micIssueBody: 'ರೆಕಾರ್ಡಿಂಗ್ ಸರಿಯಾಗಿ ನಿಲ್ಲಿಸಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
      micPermOffTitle: 'ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿ ಇಲ್ಲ',
      micPermOffBody: 'ನಿಮ್ಮ ಧ್ವನಿ ಕೇಳಲು ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿ ನೀಡಿ.',
      micUnavailableTitle: 'ಮೈಕ್ರೋಫೋನ್ ಲಭ್ಯವಿಲ್ಲ',
      micUnavailableBody: 'ಈ ಫೋನ್‌ನಲ್ಲಿ ರೆಕಾರ್ಡಿಂಗ್ ಪ್ರಾರಂಭಿಸಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
      smsPermTitle: 'SMS ಅನುಮತಿ ಬೇಕು',
      smsPermBody: 'ನಿಜವಾದ ಸಂದೇಶಗಳನ್ನು ಓದಲು SMS ಅನುಮತಿ ನೀಡಿ.',
      smsReadyTitle: 'SMS ಇನ್‌ಬಾಕ್ಸ್ ಸಿದ್ಧ',
      smsReadyCount: (c) =>
        `ಫೋನ್‌ನಿಂದ ${c} ನಿಜವಾದ ಸಂದೇಶಗಳು ಓದಲ್ಪಟ್ಟವು. ಬಿಲ್ ವಿಶ್ಲೇಷಣೆ ಮುಂದೆ ಸೇರಿಸಲಾಗುವುದು.`,
      smsReadyEmpty: 'SMS ಅನುಮತಿ ಇದೆ, ಇನ್‌ಬಾಕ್ಸ್‌ನಲ್ಲಿ ಸಂದೇಶಗಳಿಲ್ಲ.',
      cameraPermTitle: 'ಕ್ಯಾಮೆರಾ ಅನುಮತಿ ಬೇಕು',
      cameraPermBody: 'ಬಿಲ್ ಅಥವಾ ಪತ್ರದ ಫೋಟೋ ತೆಗೆಯಲು ಕ್ಯಾಮೆರಾ ಅನುಮತಿ ನೀಡಿ.',
      galleryPermTitle: 'ಗ್ಯಾಲರಿ ಅನುಮತಿ ಬೇಕು',
      galleryPermBody: 'ಉಳಿಸಿದ ಚಿತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಲು ಗ್ಯಾಲರಿ ಅನುಮತಿ ನೀಡಿ.',
      confirmPreviewTitle: 'ದೃಢೀಕರಣ ಪೂರ್ವವೀಕ್ಷಣೆ',
      confirmCallDone: 'ದೃಢೀಕರಿಸಲಾಗಿದೆ (ಪೂರ್ವವೀಕ್ಷಣೆ ಮಾತ್ರ — ಕರೆ ಇನ್ನೂ ಸಂಪರ್ಕಗೊಂಡಿಲ್ಲ).',
      confirmWhatsappDone: 'ದೃಢೀಕರಿಸಲಾಗಿದೆ (ಪೂರ್ವವೀಕ್ಷಣೆ ಮಾತ್ರ — WhatsApp ಇನ್ನೂ ಸಂಪರ್ಕಗೊಂಡಿಲ್ಲ).',
      callPreviewTitle: 'ಕರೆ ದೃಢೀಕರಣ',
      whatsappPreviewTitle: 'WhatsApp ದೃಢೀಕರಣ',
      actionPreviewBody: 'ನಿಜವಾದ ಕರೆ ಅಥವಾ ಸಂದೇಶ ಕಳುಹಿಸುವ ಮೊದಲು ಕಾಣುವ ದೃಢೀಕರಣ ಪರದೆ.',
    },
    settings: {
      title: 'ಸಾಥಿ ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
      subtitle: 'ಮೈಕ್ರೋಫೋನ್, ಕ್ಯಾಮೆರಾ, ಗ್ಯಾಲರಿ ಮತ್ತು SMS ಅನುಮತಿಗಳು ಸಕ್ರಿಯವಾಗಿವೆ.',
      previewCall: 'ಕರೆ ದೃಢೀಕರಣ ನೋಡಿ',
      previewWhatsapp: 'WhatsApp ದೃಢೀಕರಣ ನೋಡಿ',
      reviewPermissions: 'ಅನುಮತಿಗಳನ್ನು ನೋಡಿ',
      backToWelcome: 'ಸ್ವಾಗತ ಪರದೆಗೆ ಹೋಗಿ',
      done: 'ಮುಗಿಯಿತು',
    },
  },
  transcript: {
    voiceCaptured: (d) => `ಧ್ವನಿ ರೆಕಾರ್ಡ್ ಆಗಿದೆ · ${d}`,
    voiceBody: 'ಸರ್ವರ್ ಸಂಪರ್ಕಿಸಲಾಗಲಿಲ್ಲ. ನಿಮ್ಮ ಧ್ವನಿ ಉಳಿಸಲಾಗಿದೆ — ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
    youSaid: 'ನೀವು ಹೇಳಿದ್ದು',
    saathiReply: 'ಸಾಥಿ',
    noWordsHeard: 'ಮಾತು ಸ್ಪಷ್ಟವಾಗಿ ಕೇಳಿಸಲಿಲ್ಲ.',
    serverFailedTitle: 'ಸರ್ವರ್ ಲಭ್ಯವಿಲ್ಲ',
    retrySend: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
    playBack: 'ನನ್ನ ಧ್ವನಿ ಕೇಳಿ',
    stopPlayback: 'ನಿಲ್ಲಿಸಿ',
    playReply: 'ಮತ್ತೆ ಕೇಳಿ',
    photoTaken: 'ಫೋಟೋ ತೆಗೆಯಲಾಗಿದೆ',
    photoSelected: 'ಫೋಟೋ ಆಯ್ಕೆಯಾಗಿದೆ',
    photoBodyCamera: 'ಕ್ಯಾಮೆರಾದಿಂದ ಫೋಟೋ ಬಂದಿದೆ. ಓದಿ ಹೇಳುವ ಸೌಲಭ್ಯ ಮುಂದೆ ಸೇರಿಸಲಾಗುವುದು.',
    photoBodyGallery: 'ಗ್ಯಾಲರಿಯಿಂದ ಫೋಟೋ ಬಂದಿದೆ. ಓದಿ ಹೇಳುವ ಸೌಲಭ್ಯ ಮುಂದೆ ಸೇರಿಸಲಾಗುವುದು.',
    pickAnotherPhoto: 'ಬೇರೆ ಫೋಟೋ ಆಯ್ಕೆಮಾಡಿ',
    openCallConfirm: 'ಕರೆ ದೃಢೀಕರಣ ತೆರೆಯಿರಿ',
    openWhatsappConfirm: 'WhatsApp ದೃಢೀಕರಣ ತೆರೆಯಿರಿ',
    sharedFileBadge: 'ಸಾಥಿಗೆ ಹಂಚಿಕೊಳ್ಳಲಾಗಿದೆ',
    sharedTextBadge: 'ಹಂಚಿಕೊಂಡ ಪಠ್ಯ',
    sharedReadyBody: 'ಫೋನ್‌ನಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ, ನಂತರ ಸರ್ವರ್‌ಗೆ ಕಳುಹಿಸಲು ಸಿದ್ಧವಾಗಿದೆ.',
    sharedMoreFiles: (n) => `ಇನ್ನೂ ${n} ಫೈಲ್‌ಗಳು ಬಂದಿವೆ`,
  },
  photoSheet: {
    title: 'ಫೋಟೋ ಓದಿ',
    subtitle: 'ಸ್ಪಷ್ಟ ಫೋಟೋ ತೆಗೆಯಿರಿ ಅಥವಾ ಗ್ಯಾಲರಿಯಿಂದ ಆಯ್ಕೆಮಾಡಿ.',
    takePhotoTitle: 'ಫೋಟೋ ತೆಗೆಯಿರಿ',
    takePhotoSubtitle: 'ಕ್ಯಾಮೆರಾ ತೆರೆಯಿರಿ',
    galleryTitle: 'ಗ್ಯಾಲರಿಯಿಂದ ಆಯ್ಕೆಮಾಡಿ',
    gallerySubtitle: 'ಉಳಿಸಿದ ಬಿಲ್ ಅಥವಾ ಪತ್ರ ಆಯ್ಕೆಮಾಡಿ',
    cancel: 'ರದ್ದು',
  },
  confirmSheet: {
    callTitle: (n) => `${n} ಅವರಿಗೆ ಕರೆ ಮಾಡಲಾ?`,
    whatsappTitle: (n) => `${n} ಅವರಿಗೆ WhatsApp ಕಳುಹಿಸಲಾ?`,
    familyContact: 'ಕುಟುಂಬ ಸಂಪರ್ಕ',
    previewRelation: 'ದೃಢೀಕರಣ ಪೂರ್ವವೀಕ್ಷಣೆ',
    noCallDetail: 'ಪೂರ್ವವೀಕ್ಷಣೆ ಮಾತ್ರ — ಕರೆ ಮಾಡಲಾಗುವುದಿಲ್ಲ',
    noMessageDetail: 'ಪೂರ್ವವೀಕ್ಷಣೆ ಮಾತ್ರ — ಸಂದೇಶ ಕಳುಹಿಸಲಾಗುವುದಿಲ್ಲ',
    sampleMessage: '“ನಿಮ್ಮ ಸಂದೇಶ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ.”',
    yesCall: 'ಹೌದು, ಕರೆ ಮಾಡಿ',
    yesSend: 'ಹೌದು, ಕಳುಹಿಸಿ',
    cancel: 'ರದ್ದು',
  },
};

const STRINGS: Record<LanguageCode, AppStrings> = {
  en,
  hi,
  ta,
  te,
  mr,
  bn,
  kn,
};

export function getStrings(code: LanguageCode | null): AppStrings {
  if (!code) return en;
  return STRINGS[code] ?? en;
}
