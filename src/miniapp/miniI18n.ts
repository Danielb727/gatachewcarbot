import type { LanguageCode } from '../types';

export interface MiniCopy {
  brand: string;
  shareBanner: string;
  shareBtn: string;
  featured: string;
  timeRemaining: string;
  days: string;
  hrs: string;
  min: string;
  sec: string;
  sold: string;
  filled: string;
  remainingSuffix: string;
  participants: string;
  buyTicket: string;
  filterAll: string;
  filterPopular: string;
  filterNew: string;
  activeLotteries: string;
  available: string;
  ticketPrice: string;
  birr: string;
  chooseLucky: string;
  quickPick: string;
  select: string;
  proceedCheckout: string;
  myTickets: string;
  trackEntries: string;
  search: string;
  active: string;
  pending: string;
  rejected: string;
  allMine: string;
  searchMyTicketsPlaceholder: string;
  total: string;
  noTicketsTitle: string;
  noTicketsSub: string;
  userPhoneLabel: string;
  notLinked: string;
  linkPhoneNow: string;
  referralTitle: string;
  copyLink: string;
  copied: string;
  openStudio: string;
  navHome: string;
  navTickets: string;
  navProfile: string;
  chooseNumbersTitle: string;
  legendSelected: string;
  legendPending: string;
  legendSold: string;
  legendAvailable: string;
  selectMorePrefix: string;
  moreNumberSingle: string;
  moreNumberPlural: string;
  confirmNumbers: string;
  noOtherLotteries: string;
  checkBackLater: string;
  selectedNumbersLabel: string;
  completePurchase: string;
  stepLabel: string;
  ofTotalSteps: string;
  ticketsWord: string;
  fullNameLabel: string;
  enterFullName: string;
  phoneNumberLabel: string;
  continueBtn: string;
  backBtn: string;
  paymentAccountsHint: string;
  proofOfPayment: string;
  uploadReceipt: string;
  receiptFileLimit: string;
  senderAccountOptional: string;
  senderAccountPlaceholder: string;
  reviewOrder: string;
  submitOrder: string;
  orderSentTitle: string;
  orderSentDescPrefix: string;
  orderSentDescSuffix: string;
  viewMyTicketsBtn: string;
  usernameLabel: string;
  paymentTitle: string;
  doneBtn: string;
  receiptAttached: string;
  receiptRequiredError: string;
}

export const MINI_I18N: Record<LanguageCode, MiniCopy> = {
  en: {
    brand: 'Getachew Fikadu',
    shareBanner: 'Please share your phone number to continue.',
    shareBtn: 'Share Phone Number',
    featured: 'Featured',
    timeRemaining: 'TIME REMAINING',
    days: 'DAYS',
    hrs: 'HRS',
    min: 'MIN',
    sec: 'SEC',
    sold: 'sold',
    filled: 'filled',
    remainingSuffix: 'tickets remaining',
    participants: 'PARTICIPANTS',
    buyTicket: 'Buy Ticket',
    filterAll: 'All',
    filterPopular: 'Popular',
    filterNew: 'New',
    activeLotteries: 'Active Lotteries',
    available: 'available',
    ticketPrice: 'TICKET PRICE',
    birr: 'Birr',
    chooseLucky: 'Choose Your Lucky Numbers',
    quickPick: 'Quick Pick',
    select: 'Select',
    proceedCheckout: 'Complete Order',
    myTickets: 'My Tickets',
    trackEntries: 'Track your lottery entries',
    search: 'Search',
    active: 'Active',
    pending: 'Pending',
    rejected: 'Rejected',
    allMine: 'All',
    searchMyTicketsPlaceholder: 'Search my tickets (order ID, #number, car)...',
    total: 'Total',
    noTicketsTitle: 'No tickets purchased yet',
    noTicketsSub: 'Your active, pending, and rejected tickets will appear here',
    userPhoneLabel: 'User Phone Number',
    notLinked: 'Not linked yet',
    linkPhoneNow: 'Link Phone Number',
    referralTitle: 'Invite Friends & Referral Link',
    copyLink: 'Copy Invite Link',
    copied: 'Copied',
    openStudio: 'Admin & Bot Studio',
    navHome: 'Home',
    navTickets: 'Tickets',
    navProfile: 'Profile',
    chooseNumbersTitle: 'Select your lucky numbers',
    legendSelected: 'Selected',
    legendPending: 'Pending',
    legendSold: 'Taken / Sold',
    legendAvailable: 'Available',
    selectMorePrefix: 'Select',
    moreNumberSingle: 'more number',
    moreNumberPlural: 'more numbers',
    confirmNumbers: 'Done ✓',
    noOtherLotteries: 'No other active lotteries',
    checkBackLater: 'Check back for more opportunities.',
    selectedNumbersLabel: 'Selected Numbers:',
    completePurchase: 'Complete Your Purchase',
    stepLabel: 'Step',
    ofTotalSteps: 'of 3',
    ticketsWord: 'Tickets',
    fullNameLabel: 'Full Name',
    enterFullName: 'Enter your full name',
    phoneNumberLabel: 'Phone Number',
    continueBtn: 'Continue >',
    backBtn: 'Back',
    paymentAccountsHint: 'Select bank to view account (optional)',
    proofOfPayment: 'Proof of Payment',
    uploadReceipt: 'Upload Payment Receipt',
    receiptFileLimit: 'PNG, JPG up to 10MB',
    senderAccountOptional: 'Sent from account number (optional)',
    senderAccountPlaceholder: 'Account you sent money from',
    reviewOrder: 'Confirm Your Order',
    submitOrder: 'Submit Order',
    orderSentTitle: 'Order Sent!',
    orderSentDescPrefix: 'Order',
    orderSentDescSuffix: 'was sent successfully.',
    viewMyTicketsBtn: 'View My Tickets',
    usernameLabel: 'Username',
    paymentTitle: 'Payment',
    doneBtn: 'Done ✓',
    receiptAttached: 'Receipt Attached',
    receiptRequiredError: 'Please upload your payment receipt image to continue.',
  },
  or: {
    brand: 'Getachew Fikadu',
    shareBanner: 'Itti fufuuf maaloo lakkoofsa bilbilaa keessan ergaa.',
    shareBtn: 'Lakkoofsa Bilbilaa Ergi',
    featured: 'Filatamaa',
    timeRemaining: 'YEROO HAFE',
    days: 'GUYYAA',
    hrs: 'SA’AATII',
    min: 'DAQIIQAA',
    sec: 'SEKONDII',
    sold: 'gurgurame',
    filled: 'guutame',
    remainingSuffix: 'tikkeetota hafan',
    participants: 'HIRMAATTOTA',
    buyTicket: 'Tikkeeta Bitadhu',
    filterAll: 'Hunda',
    filterPopular: 'Jaallatamaa',
    filterNew: 'Haaraa',
    activeLotteries: 'Carraa Banaa Jiran',
    available: 'jira',
    ticketPrice: 'GATII TIKKEETAA',
    birr: 'Birr',
    chooseLucky: 'Lakkoofsa Carraa Keessanii Filadhaa',
    quickPick: 'Filannoo Ariifataa',
    select: 'Filadhu',
    proceedCheckout: 'Ajaja Xumuri',
    myTickets: 'Tikkeetota Koo',
    trackEntries: 'Tikkeetota keessan hordofaa',
    search: 'Barbaadi',
    active: 'Mirkanaa’e',
    pending: 'Eegamaa',
    rejected: 'Kufaa',
    allMine: 'Hunda',
    searchMyTicketsPlaceholder: 'Tikkeetota koo barbaadi (order ID, #lakkoofsa)...',
    total: 'Waliigala',
    noTicketsTitle: 'Hanga ammaatti tikkeetni bitame hin jiru',
    noTicketsSub: 'Tikkeetonni keessan mirkanaa’an, eegaman fi kufan asitti mul’atu',
    userPhoneLabel: 'Lakkoofsa Bilbilaa',
    notLinked: 'Hin galmoofne',
    linkPhoneNow: 'Bilbila Galmeessi',
    referralTitle: 'Hiriyoota Affeeraa',
    copyLink: 'Linkii Waraabi',
    copied: 'Waraabameera',
    openStudio: 'Admin & Bot Studio',
    navHome: 'Fuula Duraa',
    navTickets: 'Tikkeetota',
    navProfile: 'Eenyummaa',
    chooseNumbersTitle: 'Lakkoofsa Keessan Filadhaa',
    legendSelected: 'Filatame',
    legendPending: 'Eegamaa',
    legendSold: 'Gurgurame',
    legendAvailable: 'Banaa',
    selectMorePrefix: 'Dabalata',
    moreNumberSingle: 'lakkoofsa filadhaa',
    moreNumberPlural: 'lakkoofsota filadhaa',
    confirmNumbers: 'Filannoo Mirkaneessi',
    noOtherLotteries: 'Carraan biroo amma hin jiru',
    checkBackLater: 'Carraa haaraaf booda deebi’aa ilaalaa.',
    selectedNumbersLabel: 'Lakkoofsota Filataman:',
    completePurchase: 'Bittaa Keessan Xumuraa',
    stepLabel: 'Tarkaanfii',
    ofTotalSteps: 'keessaa 3',
    ticketsWord: 'Tikkeetota',
    fullNameLabel: 'Maqaa Guutuu',
    enterFullName: 'Maqaa guutuu galchaa',
    phoneNumberLabel: 'Lakkoofsa Bilbilaa',
    continueBtn: 'Itti Fufi',
    backBtn: 'Duubatti',
    paymentAccountsHint: 'Herrega kaffaltii (filannoon dirqama miti; baankiin nagahee irraa beekama)',
    proofOfPayment: 'Ragaa Kaffaltii',
    uploadReceipt: 'Nagahee Kaffaltii Ergi',
    receiptFileLimit: 'PNG, JPG hanga 10MB',
    senderAccountOptional: 'Lakkoofsa Herrega Ergaa (Dirqama Miti)',
    senderAccountPlaceholder: 'Herrega irraa ergitan',
    reviewOrder: 'Ajaja Mirkaneessaa',
    submitOrder: 'Ajaja Ergi',
    orderSentTitle: 'Ajajni Ergameera!',
    orderSentDescPrefix: 'Ajajni',
    orderSentDescSuffix: 'milkaa’inaan ergameera.',
    viewMyTicketsBtn: 'Tikkeetota Koo Ilaali',
    usernameLabel: 'Username',
    paymentTitle: 'Kaffaltii',
    doneBtn: 'Xumurame ✓',
    receiptAttached: 'Nagaheen Ergameera',
    receiptRequiredError: 'Itti fufuuf maaloo suuraa nagahee kaffaltii ergaa.',
  },
  am: {
    brand: 'ጌታቸው ፈቃዱ',
    shareBanner: 'ለመቀጠል እባክዎ ስልክ ቁጥርዎን ያካፍሉ።',
    shareBtn: 'ስልክ ቁጥር ያካፍሉ',
    featured: 'ተመራጭ',
    timeRemaining: 'የቀረው ጊዜ',
    days: 'ቀናት',
    hrs: 'ሰዓት',
    min: 'ደቂቃ',
    sec: 'ሰከንድ',
    sold: 'ተሸጧል',
    filled: 'ተሞልቷል',
    remainingSuffix: 'ቀሪ ቲኬቶች',
    participants: 'ተሳታፊዎች',
    buyTicket: 'ቲኬት ይግዙ',
    filterAll: 'ሁሉም',
    filterPopular: 'ታዋቂ',
    filterNew: 'አዲስ',
    activeLotteries: 'ንቁ እቁቦች',
    available: 'አሉ',
    ticketPrice: 'የቲኬት ዋጋ',
    birr: 'ብር',
    chooseLucky: 'የእድል ቁጥሮችዎን ይምረጡ',
    quickPick: 'ፈጣን ምርጫ',
    select: 'ቁጥር ይምረጡ',
    proceedCheckout: 'ትዕዛዙን ያጠናቅቁ',
    myTickets: 'ቲኬቶቼ',
    trackEntries: 'የቲኬት ግዢዎችዎን ይከታተሉ',
    search: 'ፈልግ',
    active: 'ንቁ',
    pending: 'በመጠባበቅ ላይ',
    rejected: 'ውድቅ',
    allMine: 'ሁሉም',
    searchMyTicketsPlaceholder: 'ቲኬቶቼን ፈልግ (የትዕዛዝ ቁጥር፣ #ቁጥር)...',
    total: 'ጠቅላላ',
    noTicketsTitle: 'እስካሁን የተገዛ ቲኬት የለም',
    noTicketsSub: 'ንቁ፣ በመጠባበቅ ላይ ያሉ እና ውድቅ የተደረጉ ቲኬቶችዎ እዚህ ይታያሉ',
    userPhoneLabel: 'የተጠቃሚ ስልክ ቁጥር',
    notLinked: 'አልተገናኘም',
    linkPhoneNow: 'ስልክ ቁጥር ያገናኙ',
    referralTitle: 'ጓደኞችን ይጋብዙ',
    copyLink: 'ሊንኩን ይቅዱ',
    copied: 'ተቀድቷል',
    openStudio: 'Admin & Bot Studio',
    navHome: 'መነሻ',
    navTickets: 'ቲኬቶች',
    navProfile: 'መገለጫ',
    chooseNumbersTitle: 'ቁጥሮችዎን ይምረጡ',
    legendSelected: 'የተመረጠ',
    legendPending: 'በመጠባበቅ ላይ',
    legendSold: 'የተሸጠ',
    legendAvailable: 'ክፍት',
    selectMorePrefix: 'ተጨማሪ',
    moreNumberSingle: 'ቁጥር ይምረጡ',
    moreNumberPlural: 'ቁጥሮች ይምረጡ',
    confirmNumbers: 'ምርጫውን ያረጋግጡ',
    noOtherLotteries: 'ሌላ ንቁ እቁብ የለም',
    checkBackLater: 'ለተጨማሪ እድሎች ቆይተው ይመልከቱ።',
    selectedNumbersLabel: 'የተመረጡ ቁጥሮች:',
    completePurchase: 'ግዢዎን ያጠናቅቁ',
    stepLabel: 'ደረጃ',
    ofTotalSteps: 'ከ 3',
    ticketsWord: 'ቲኬቶች',
    fullNameLabel: 'ሙሉ ስም',
    enterFullName: 'ሙሉ ስምዎን ያስገቡ',
    phoneNumberLabel: 'ስልክ ቁጥር',
    continueBtn: 'ቀጥል',
    backBtn: 'ተመለስ',
    paymentAccountsHint: 'የክፍያ ሂሳቦች (መምረጥ ግዴታ አይደለም፤ ባንኩ ከደረሰኙ ይታወቃል)',
    proofOfPayment: 'የክፍያ ማረጋገጫ',
    uploadReceipt: 'የክፍያ ደረሰኝ ያስገቡ',
    receiptFileLimit: 'PNG, JPG እስከ 10MB',
    senderAccountOptional: 'የላኪ ሂሳብ ቁጥር (አማራጭ)',
    senderAccountPlaceholder: 'የላኩበት ሂሳብ ቁጥር',
    reviewOrder: 'ትዕዛዝዎን ያረጋግጡ',
    submitOrder: 'ትዕዛዝ ላክ',
    orderSentTitle: 'ትዕዛዙ ተልኳል!',
    orderSentDescPrefix: 'ትዕዛዝ',
    orderSentDescSuffix: 'በተሳካ ሁኔታ ተልኳል።',
    viewMyTicketsBtn: 'ቲኬቶቼን ይመልከቱ',
    usernameLabel: 'የተጠቃሚ ስም (Username)',
    paymentTitle: 'ክፍያ',
    doneBtn: 'ተጠናቋል ✓',
    receiptAttached: 'ደረሰኝ ተያይዟል',
    receiptRequiredError: 'ለመቀጠል እባክዎ የክፍያ ደረሰኝ ምስል ያስገቡ።',
  },
};
