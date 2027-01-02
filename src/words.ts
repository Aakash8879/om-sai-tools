/** Every phrase the scripts put on the page or in a message, in each language. */
export type Lang = 'en' | 'hi';

export const pageLang = (): Lang => (document.documentElement.lang === 'hi' ? 'hi' : 'en');

interface Words {
  menu: string;
  closeMenu: string;
  close: string;
  languageNote: string;
  /** A full hour, 0 to 23. */
  hour(h: number): string;
  openUntil(time: string): string;
  opensAt(time: string): string;
  opensTomorrow(time: string): string;
  opensMonday(time: string): string;
  mondayLocal: string;
  locale: string;
  to: string;
  and: string;
  drawing: string;
  photo: string;
  sendWhatsApp: string;
  sendText: string;
  copied: string;
  copyBlocked: string;
  greeting: string;
  drawingMessage(item: string): string;
  anyTool: string;
  quoteMessage(item: string): string;
  enquiry: Record<'title' | 'company' | 'country' | 'job' | 'tip' | 'angle' | 'width' | 'use' | 'material' | 'machine' | 'quantity' | 'notes' | 'close' | 'drawing' | 'photo' | 'sample', string>;
  /** Names of form choices; a choice without an entry is shown as it is. */
  values: Record<string, string>;
}

export const WORDS: Record<Lang, Words> = {
  en: {
    menu: 'Menu',
    closeMenu: 'Close menu',
    close: 'Close',
    languageNote: 'You can change this at any time from the menu.',
    hour: (h) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`,
    openUntil: (t) => `Open now, until ${t} IST`,
    opensAt: (t) => `Closed now, opens at ${t} IST`,
    opensTomorrow: (t) => `Closed now, opens tomorrow at ${t} IST`,
    opensMonday: (t) => `Closed now, opens Monday at ${t} IST`,
    mondayLocal: 'Monday in your time',
    locale: 'en-GB',
    to: ' to ',
    and: ', and ',
    drawing: 'drawing',
    photo: 'photo or sketch',
    sendWhatsApp: 'Send on WhatsApp',
    sendText: 'Send as text message',
    copied: 'Copied. Paste it into any chat or email.',
    copyBlocked: 'Copying was blocked. Select the message above and copy it.',
    greeting: 'Hello Om Sai Tools, I would like a quotation for a diamond tool.',
    drawingMessage: (item) => `Hello Om Sai Tools, I have a drawing for ${item} and would like a quotation. I will send the drawing in my next message.`,
    anyTool: 'a custom diamond tool',
    quoteMessage: (item) => `Hello Om Sai Tools, I would like a quotation: ${item}.`,
    enquiry: {
      title: 'Request for quotation', company: 'Company', country: 'Country', job: 'Requirement', tip: 'Tip profile',
      angle: 'included angle', width: 'Tip width', use: 'Application', material: 'Workpiece material', machine: 'Machine',
      quantity: 'Quantity', notes: 'Notes', close: 'Please confirm price, lead time and delivery terms.',
      drawing: 'Drawing: I will send it in my next message.',
      photo: 'Photo or sketch: I will send it in my next message.',
      sample: 'Sample tool: I have one. Please tell me how to send it.',
    },
    values: {},
  },
  hi: {
    menu: 'मेनू',
    closeMenu: 'मेनू बंद करें',
    close: 'बंद करें',
    languageNote: 'इसे मेनू से कभी भी बदल सकते हैं।',
    hour: (h) => `${h < 12 ? 'सुबह' : h < 16 ? 'दोपहर' : h < 20 ? 'शाम' : 'रात'} ${h % 12 || 12} बजे`,
    openUntil: (t) => `अभी खुला है, ${t} तक (भारतीय समय)`,
    opensAt: (t) => `अभी बंद है, ${t} खुलेगा (भारतीय समय)`,
    opensTomorrow: (t) => `अभी बंद है, कल ${t} खुलेगा (भारतीय समय)`,
    opensMonday: (t) => `अभी बंद है, सोमवार ${t} खुलेगा (भारतीय समय)`,
    mondayLocal: 'सोमवार, आपके समय में',
    locale: 'hi-IN',
    to: ' से ',
    and: ' और ',
    drawing: 'ड्रॉइंग',
    photo: 'फ़ोटो या स्केच',
    sendWhatsApp: 'WhatsApp पर भेजें',
    sendText: 'SMS से भेजें',
    copied: 'कॉपी हो गया। इसे किसी भी चैट या ईमेल में पेस्ट करें।',
    copyBlocked: 'कॉपी नहीं हो सका। ऊपर का संदेश चुनकर कॉपी करें।',
    greeting: 'नमस्ते Om Sai Tools, मुझे डायमंड टूल का कोटेशन चाहिए।',
    drawingMessage: (item) => `नमस्ते Om Sai Tools, मेरे पास ${item} की ड्रॉइंग है और मुझे कोटेशन चाहिए। ड्रॉइंग अगले संदेश में है।`,
    anyTool: 'कस्टम डायमंड टूल',
    quoteMessage: (item) => `नमस्ते Om Sai Tools, मुझे कोटेशन चाहिए: ${item}।`,
    enquiry: {
      title: 'कोटेशन चाहिए', company: 'कंपनी', country: 'देश', job: 'ज़रूरत', tip: 'टिप का आकार',
      angle: 'का कोण', width: 'टिप की चौड़ाई', use: 'किस काम के लिए', material: 'धातु', machine: 'मशीन',
      quantity: 'संख्या', notes: 'अन्य जानकारी', close: 'कृपया कीमत, तैयार होने का समय और डिलीवरी की शर्तें बताएँ।',
      drawing: 'ड्रॉइंग: अगले संदेश में है।',
      photo: 'फ़ोटो या स्केच: अगले संदेश में है।',
      sample: 'सैंपल टूल: मेरे पास है। कृपया बताएँ कि इसे कैसे भेजूँ।',
    },
    values: {
      'Custom PCD tool': 'कस्टम PCD टूल', 'Posalux diamond tool': 'Posalux डायमंड टूल', 'Flywheel cutter': 'फ्लाईव्हील कटर',
      'New tool': 'नया टूल', 'Modify an existing tool': 'पुराने टूल में बदलाव',
      'V point': 'V पॉइंट', Flat: 'फ्लैट', Radius: 'रेडियस', Concave: 'कॉन्केव',
      Bangles: 'चूड़ियाँ और कंगन', Chains: 'चेन', Rings: 'अंगूठियाँ', 'Other jewellery': 'अन्य गहने', 'Other application': 'कोई और काम',
      Gold: 'सोना', Silver: 'चाँदी', Platinum: 'प्लैटिनम', 'Brass or copper': 'पीतल या ताँबा', Other: 'अन्य',
    },
  },
};
