import type { LanguageCode, TicketRecord, LotteryRecord } from './types.ts';

export const LANG_LABELS: Record<LanguageCode, string> = {
  or: 'Afaan Oromo',
  am: 'አማርኛ',
  en: 'English',
};

export const I18N = {
  welcomeSelectLang:
    `🚗 *Getachew Fikadu Jirata*\n\n` +
    `Baga gara Bot keenyaa dhuftan.\n` +
    `ወደ Bot'ችን እንኳን በደህና መጡ።\n` +
    `Welcome to our Bot.\n\n` +
    `Maaloo Afaan filadhaa.\n` +
    `━━━━━━━━━━━━━━━━━━━\n` +
    `እባክዎ ቋንቋ ይምረጡ።\n` +
    `━━━━━━━━━━━━━━━━━━━\n` +
    `Please select your language.`,

  sharePhonePrompt: {
    or: 'Itti fufuuf maaloo lakkoofsa bilbilaa keessan ergaa.',
    am: 'ለመቀጠል የስልክ ቁጥርዎን ያጋሩ።',
    en: 'Please share your phone number.',
  },

  sharePhoneButton: {
    or: '📱 Lakkoofsa bilbilaa ergi',
    am: '📱 ስልክ ቁጥር ያጋሩ',
    en: '📱 Share my phone',
  },

  phoneConfirmed: {
    or: 'Lakkoofsi bilbilaa keessan mirkanaa’eera ✅',
    am: 'የስልክ ቁጥር ተቀብለናል ✅',
    en: '✅ Phone number confirmed.',
  },

  askFullNamePrompt: {
    or: '✍️ Maaloo galmee xumuruuf Maqaa guutuu keessan barreessaa:',
    am: '✍️ ምዝገባውን ለማጠናቀቅ እባክዎ ሙሉ ስምዎን ያስገቡ፡',
    en: '✍️ Please enter your Full Name to complete registration:',
  },

  askUsernamePrompt: {
    or: '✍️ Maaloo galmee xumuruuf Username keessan barreessaa (fakkeenyaaf: @maqaa):',
    am: '✍️ ምዝገባውን ለማጠናቀቅ እባክዎ የተጠቃሚ ስምዎን (Username) ያስገቡ (ምሳሌ፡ @username)፡',
    en: '✍️ Please enter your Username to complete registration (e.g. @yourname):',
  },

  usernameConfirmed: {
    or: '✅ Galmeen xumurameera! Maqaan fi lakkoofsi bilbilaa keessan olkaa’ameera.',
    am: '✅ ምዝገባዎ ተጠናቋል! ስምዎ እና ስልክ ቁጥርዎ ተቀምጧል።',
    en: '✅ Registration complete! Your name and phone number have been saved.',
  },

  mainMenuPrompt: {
    or: '👇 Appii banachuuf armaan gadii tuqaa.',
    am: '👇 መተግበሪያውን ለመክፈት ከታች ያለውን ቁልፍ ይጫኑ።',
    en: '👇 Tap below to open the app.',
  },

  buttons: {
    openApp: {
      or: '3️⃣ Getachew Fikadu app 🚗',
      am: '3️⃣ Getachew Fikadu app 🚗',
      en: '3️⃣ Getachew Fikadu app 🚗',
    },
    lotteries: {
      or: '🚘 Carraa Jiran',
      am: '🚘 ንቁ እቁቦች',
      en: '🚘 Active Lotteries',
    },
    myTickets: {
      or: '🎟️ Tikkeetota Koo',
      am: '🎟️ ቲኬቶቼ',
      en: '🎟️ My Tickets',
    },
    referral: {
      or: '✉️ Hiriyoota affeeraa',
      am: '✉️ ጓደኞችን ይጋብዙ',
      en: '✉️ Invite friends',
    },
    changeLang: {
      or: '🌐 Afaan Jijjiiri',
      am: '🌐 ቋንቋ ቀይር',
      en: '🌐 Language',
    },
  },

  referralJoinedNotify: {
    or: (name: string, count: number) =>
      `🎉 *Oduu Gammachiisaa!* Hiriyyaan keessan *${name}* linkii affeerraa keessaniin dabalameera. Waliigala affeerraa: *${count}*`,
    am: (name: string, count: number) =>
      `🎉 *እንኳን ደስ ያለዎት!* ጓደኛዎ *${name}* በእርስዎ የግብዣ ሊንክ ተመዝግቧል። ጠቅላላ ግብዣዎች: *${count}*`,
    en: (name: string, count: number) =>
      `🎉 *New Referral!* Your friend *${name}* joined using your invite link. Total referrals: *${count}*`,
  },

  noActiveLotteries: {
    or: 'Yeroo ammaa carraan banaa ta’e hin jiru. Dhiyootti deebi’aa ilalaa.',
    am: 'በአሁኑ ጊዜ ንቁ የሆነ የመኪና እቁብ የለም። በቅርቡ ይመለከቱ።',
    en: 'There are no active car lotteries right now. Check back soon.',
  },

  lotteriesHeader: {
    or: '🚘 *Carraa Konkolaataa Amma Jiran*',
    am: '🚘 *አሁን ያሉ የመኪና እቁቦች*',
    en: '🚘 *Active Car Lotteries*',
  },

  formatLotteryLine: (l: LotteryRecord, lang: LanguageCode) => {
    const remaining = Math.max(0, l.totalNumbers - l.soldTickets);
    const pct = l.totalNumbers > 0 ? Math.round((l.soldTickets / l.totalNumbers) * 100) : 0;
    if (lang === 'or') {
      return (
        `*${l.title}* (${l.carModel})\n` +
        `Gatii tikkeetaa: *${l.ticketPrice.toLocaleString()} ETB* · Hafe: *${remaining}/${l.totalNumbers}* (${pct}% guutame)`
      );
    }
    if (lang === 'am') {
      return (
        `*${l.title}* (${l.carModel})\n` +
        `የቲኬት ዋጋ: *${l.ticketPrice.toLocaleString()} ETB* · የቀረ: *${remaining}/${l.totalNumbers}* (${pct}% ተሞልቷል)`
      );
    }
    return (
      `*${l.title}* (${l.carModel})\n` +
      `Ticket: *${l.ticketPrice.toLocaleString()} ETB* · Remaining: *${remaining}/${l.totalNumbers}* (${pct}% filled)`
    );
  },

  noTickets: {
    or: 'Hanga ammaatti tikkeeta bitame hin qabdan. Tikkeeta bitachuuf appii banaa.',
    am: 'እስካሁን የገዙት ቲኬት የለም። ለመግዛት መተግበሪያውን ይክፈቱ።',
    en: 'You have not purchased any tickets yet. Open the app to pick your numbers.',
  },

  myTicketsHeader: {
    or: '🎟️ *Tikkeetota Keessan (Dhihoo)*',
    am: '🎟️ *የእርስዎ ቲኬቶች (የቅርብ ጊዜ)*',
    en: '🎟️ *Your Recent Tickets*',
  },

  formatTicketLine: (t: TicketRecord, lang: LanguageCode) => {
    const shown = t.selectedNumbers.slice(0, 60).map((n) => `#${n}`).join(', ');
    const nums =
      t.selectedNumbers.length > 60
        ? `${shown} (+${(t.selectedNumbers.length - 60).toLocaleString()} more, ${t.selectedNumbers.length.toLocaleString()} total)`
        : shown;
    const statusMap: Record<TicketRecord['status'], Record<LanguageCode, string>> = {
      'PENDING REVIEW': {
        or: '⏳ Mirkaneessaa eegaa jira',
        am: '⏳ በግምገማ ላይ',
        en: '⏳ Pending Review',
      },
      APPROVED: {
        or: '✅ Mirkanaa’eera',
        am: '✅ ጸድቋል',
        en: '✅ Approved',
      },
      REJECTED: {
        or: '❌ Kufaa ta’eera',
        am: '❌ ውድቅ ተደርጓል',
        en: '❌ Rejected',
      },
    };
    return (
      `Order \`${t.orderId}\` — *${t.lotteryTitle}*\n` +
      `Numbers: ${nums} · ${t.totalPrice.toLocaleString()} ETB\n` +
      `Status: ${statusMap[t.status][lang]}`
    );
  },

  referralInfo: {
    or: (link: string, count: number) =>
      `✉️ *Sagantaa Affeerraa*\n\n` +
      `Hiriyoota keessan affeeruun carraa keessan dabalaa.\n` +
      `Lakkoofsa affeerraa keessanii: *${count}*\n\n` +
      `Linkii keessan:\n\`${link}\``,
    am: (link: string, count: number) =>
      `✉️ *የግብዣ ፕሮግራም*\n\n` +
      `ጓደኞችዎን በመጋበዝ ተሳትፎዎን ያሳድጉ።\n` +
      `ጠቅላላ የጋበዟቸው: *${count}*\n\n` +
      `የእርስዎ የግብዣ ሊንክ:\n\`${link}\``,
    en: (link: string, count: number) =>
      `✉️ *Referral Program*\n\n` +
      `Share your personal invite link with friends.\n` +
      `Total referrals joined: *${count}*\n\n` +
      `Your invite link:\n\`${link}\``,
  },

  helpText: {
    or:
      `ℹ️ *Qajeelfama Bot*\n\n` +
      `• /start — Jalqabaa fi filannoo afaanii\n` +
      `• /lotteries — Carraa konkolaataa amma jiran\n` +
      `• /my\\_tickets — Haala tikkeetota keessanii\n` +
      `• /referral — Linkii affeerraa keessan\n` +
      `• /language — Afaan jijjiiruu`,
    am:
      `ℹ️ *የBot መመሪያ*\n\n` +
      `• /start — ዳግም ለመጀመር እና ቋንቋ ለመምረጥ\n` +
      `• /lotteries — ንቁ የመኪና እቁቦችን ለማየት\n` +
      `• /my\\_tickets — የቲኬቶችዎን ሁኔታ ለማየት\n` +
      `• /referral — የግብዣ ሊንክዎን ለማግኘት\n` +
      `• /language — ቋንቋ ለመቀየር`,
    en:
      `ℹ️ *Bot Commands & Help*\n\n` +
      `• /start — Restart & select language\n` +
      `• /lotteries — View active car lotteries\n` +
      `• /my\\_tickets — Check your ticket order status\n` +
      `• /referral — Get your personal referral link\n` +
      `• /language — Switch language anytime`,
  },

  ticketApprovedDm: {
    or: (t: TicketRecord) => {
      const shown = t.selectedNumbers.slice(0, 120).map((n) => `#${n}`).join(', ');
      const nums =
        t.selectedNumbers.length > 120
          ? `${shown} (+${(t.selectedNumbers.length - 120).toLocaleString()} biroo, waliigala ${t.selectedNumbers.length.toLocaleString()})`
          : shown;
      return (
        `Ajajni keessan mirkanaa’eera ✅\n\n` +
        `Order #${t.orderId} mirkanaa’eera. Lakkoofsa keessan: ${nums}. Carraa gaarii!`
      );
    },
    am: (t: TicketRecord) => {
      const shown = t.selectedNumbers.slice(0, 120).map((n) => `#${n}`).join(', ');
      const nums =
        t.selectedNumbers.length > 120
          ? `${shown} (+${(t.selectedNumbers.length - 120).toLocaleString()} ሌሎች፣ በድምሩ ${t.selectedNumbers.length.toLocaleString()})`
          : shown;
      return (
        `ትዕዛዝዎ ተረጋግጧል ✅\n\n` +
        `ትዕዛዝ #${t.orderId} ተረጋግጧል። ቁጥሮችዎ: ${nums}። መልካም እድል!`
      );
    },
    en: (t: TicketRecord) => {
      const shown = t.selectedNumbers.slice(0, 120).map((n) => `#${n}`).join(', ');
      const nums =
        t.selectedNumbers.length > 120
          ? `${shown} (+${(t.selectedNumbers.length - 120).toLocaleString()} more, ${t.selectedNumbers.length.toLocaleString()} total)`
          : shown;
      return (
        `Your order is confirmed ✅\n\n` +
        `Order #${t.orderId} is confirmed. Your numbers: ${nums}. Good luck!`
      );
    },
  },

  ticketRejectedDm: {
    or: (t: TicketRecord, reason?: string) =>
      `❌ *Ajajni Tikkeetaa Kufaa Ta’eera*\n\n` +
      `Order: \`${t.orderId}\`\n` +
      `Carraa: *${t.lotteryTitle}*\n` +
      (reason ? `Sababa: ${reason}\n` : '') +
      `Maaloo nagahee sirrii ta’een irra deebi’aa yaalaa.`,
    am: (t: TicketRecord, reason?: string) =>
      `❌ *የቲኬት ትዕዛዝዎ ውድቅ ተደርጓል*\n\n` +
      `ትዕዛዝ: \`${t.orderId}\`\n` +
      `እቁብ: *${t.lotteryTitle}*\n` +
      (reason ? `ምክንያት: ${reason}\n` : '') +
      `እባክዎ ትክክለኛ የክፍያ ደረሰኝ በመላክ እንደገና ይሞክሩ።`,
    en: (t: TicketRecord, reason?: string) =>
      `❌ *Ticket Order Rejected*\n\n` +
      `Order: \`${t.orderId}\`\n` +
      `Lottery: *${t.lotteryTitle}*\n` +
      (reason ? `Reason: ${reason}\n` : '') +
      `Please submit a valid payment receipt and try again.`,
  },
};
