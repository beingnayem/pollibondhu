import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'en' | 'bn';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

// Simple direct lookup translations dictionary
const translations: Record<Language, Record<string, string>> = {
  en: {
    // Navigation & Common Layouts
    'nav.services': 'Services',
    'nav.myPortal': 'My Portal',
    'nav.shomaj': 'Shomaj Community',
    'nav.about': 'About Us',
    'nav.adminPanel': 'Admin Panel',
    'nav.signOut': 'Sign Out',
    'nav.signIn': 'Sign In',
    'nav.home': 'Home',
    'common.welcome': 'Hi, {name}',
    'common.logoSubtitle': 'Digital Union Parishad',
    'common.allRightsReserved': 'All rights reserved.',
    'common.developedFor': 'Digital Services Platform for Rural Communities',
    'common.searchPlaceholder': 'Search services, events, NGOs, announcements… (Ctrl+K)',
    
    // Auth & Register
    'auth.login': 'Sign In to PolliBondhu',
    'auth.phone': 'Phone Number',
    'auth.password': 'Password',
    'auth.loginBtn': 'Sign In',
    'auth.noAccount': "Don't have an account?",
    'auth.registerNow': 'Register Now',
    'auth.registerTitle': 'Create Citizen Account',
    'auth.fullNameEn': 'Full Name (English)',
    'auth.fullNameBn': 'Full Name (Bangla)',
    'auth.nid': 'National ID (NID)',
    'auth.brn': 'Birth Registration Number (BRN)',
    'auth.dob': 'Date of Birth',
    'auth.ward': 'Ward Number',
    'auth.village': 'Village',
    'auth.confirmPass': 'Confirm Password',
    'auth.terms': 'I agree to the Terms of Service & Privacy Policy',
    'auth.registerBtn': 'Register Account',
    'auth.haveAccount': 'Already have an account?',
    'auth.signInNow': 'Sign In Now',

    // Citizen Portal & Dashboard
    'portal.title': 'Citizen Self-Service Portal',
    'portal.welcome': 'Welcome back to your dashboard. Manage your applications, requests, and updates here.',
    'portal.secApplications': 'My Applications',
    'portal.secAppointments': 'My Appointments',
    'portal.secBookmarks': 'Bookmarked Content',
    'portal.trackApp': 'Track Service Application',
    'portal.appId': 'Application ID',
    'portal.appStatus': 'Status',
    'portal.appActions': 'Actions',
    'portal.noApplications': 'No active applications found.',
    'portal.noAppointments': 'No booked appointments found.',
    'portal.newAppBtn': 'Apply for a Service',
    
    // Services Directory
    'services.title': 'Union Parishad e-Services Directory',
    'services.subtitle': 'Apply online for certificates, permits, and citizen services issued by your Union Parishad.',
    'services.searchPlaceholder': 'Filter services by name...',
    'services.categoryAll': 'All Services',
    'services.applyBtn': 'Apply Online',
    'services.verifyBtn': 'Verify Issued Certificate',
    'services.fee': 'Application Fee',
    'services.processingTime': 'Estimated Processing',
    'services.days': 'Days',

    // Shomaj Community
    'shomaj.title': 'Shomaj Ward Forum',
    'shomaj.subtitle': 'Share updates, report issues, and connect with neighbors in Ward {ward}',
    'shomaj.postPlaceholder': "What's happening in your neighborhood?",
    'shomaj.postBtn': 'Post Update',
    'shomaj.noPosts': 'No posts yet. Start the conversation!',
    'shomaj.like': 'Like',
    'shomaj.comment': 'Comment',
    'shomaj.reply': 'Reply',
    'shomaj.comments': 'Comments',
    'shomaj.report': 'Report Post',
    'shomaj.writeComment': 'Write a comment...',
    
    // Events & Announcements
    'events.title': 'Upcoming Community Events',
    'events.register': 'Register for Event',
    'events.registered': 'Registered',
    'events.spots': 'spots remaining',
    'announcements.title': 'Union Announcements & Bulletins',
    'announcements.urgent': 'Urgent Alert',

    // Agriculture
    'agri.title': 'Krishi-Seva (Agriculture Advisory)',
    'agri.subtitle': 'Book appointments with local agriculture officers and browse weekly advisory bulletins.',
    'agri.bookBtn': 'Book Consultation Slot',
    'agri.slotTime': 'Consultation Slot',
    'agri.advisories': 'Latest Agriculture Advisories',
  },
  bn: {
    // Navigation & Common Layouts
    'nav.services': 'সেবাসমূহ',
    'nav.myPortal': 'আমার পোর্টাল',
    'nav.shomaj': 'সমাজ কমিউনিটি',
    'nav.about': 'আমাদের সম্পর্কে',
    'nav.adminPanel': 'অ্যাডমিন প্যানেল',
    'nav.signOut': 'লগ আউট',
    'nav.signIn': 'লগ ইন',
    'nav.home': 'হোম',
    'common.welcome': 'স্বাগতম, {name}',
    'common.logoSubtitle': 'ডিজিটাল ইউনিয়ন পরিষদ',
    'common.allRightsReserved': 'সর্বস্বত্ব সংরক্ষিত।',
    'common.developedFor': 'গ্রামীণ জনগণের জন্য ডিজিটাল সেবা প্ল্যাটফর্ম',
    'common.searchPlaceholder': 'সেবা, ইভেন্ট, এনজিও, ঘোষণা খুঁজুন… (Ctrl+K)',
    
    // Auth & Register
    'auth.login': 'পল্লীবন্ধুতে লগ ইন করুন',
    'auth.phone': 'মোবাইল নম্বর',
    'auth.password': 'পাসওয়ার্ড',
    'auth.loginBtn': 'লগ ইন করুন',
    'auth.noAccount': 'কোন অ্যাকাউন্ট নেই?',
    'auth.registerNow': 'এখনই নিবন্ধন করুন',
    'auth.registerTitle': 'নাগরিক অ্যাকাউন্ট তৈরি করুন',
    'auth.fullNameEn': 'পূর্ণ নাম (ইংরেজি)',
    'auth.fullNameBn': 'পূর্ণ নাম (বাংলা)',
    'auth.nid': 'জাতীয় পরিচয়পত্র নম্বর (NID)',
    'auth.brn': 'জন্ম নিবন্ধন নম্বর (BRN)',
    'auth.dob': 'জন্ম তারিখ',
    'auth.ward': 'ওয়ার্ড নম্বর',
    'auth.village': 'গ্রাম',
    'auth.confirmPass': 'পাসওয়ার্ড নিশ্চিত করুন',
    'auth.terms': 'আমি শর্তাবলী ও গোপনীয়তা নীতির সাথে একমত',
    'auth.registerBtn': 'অ্যাকাউন্ট তৈরি করুন',
    'auth.haveAccount': 'ইতিমধ্যে অ্যাকাউন্ট আছে?',
    'auth.signInNow': 'এখনই লগ ইন করুন',

    // Citizen Portal & Dashboard
    'portal.title': 'নাগরিক স্ব-সেবা পোর্টাল',
    'portal.welcome': 'আপনার ড্যাশবোর্ডে স্বাগতম। এখান থেকে আপনার আবেদনপত্র, অ্যাপয়েন্টমেন্ট এবং বুকমার্কসমূহ পরিচালনা করুন।',
    'portal.secApplications': 'আমার আবেদনসমূহ',
    'portal.secAppointments': 'আমার অ্যাপয়েন্টমেন্ট',
    'portal.secBookmarks': 'বুকমার্ককৃত বিষয়বস্তু',
    'portal.trackApp': 'সেবা আবেদন ট্র্যাকিং',
    'portal.appId': 'আবেদন আইডি',
    'portal.appStatus': 'অবস্থা',
    'portal.appActions': 'পদক্ষেপ',
    'portal.noApplications': 'কোন আবেদন পাওয়া যায়নি।',
    'portal.noAppointments': 'কোন অ্যাপয়েন্টমেন্ট পাওয়া যায়নি।',
    'portal.newAppBtn': 'সেবার জন্য আবেদন করুন',
    
    // Services Directory
    'services.title': 'ইউনিয়ন পরিষদ ই-সেবা ডিরেক্টরি',
    'services.subtitle': 'ইউনিয়ন পরিষদ কর্তৃক প্রদত্ত সার্টিফিকেট, অনুমতিপত্র এবং নাগরিক সেবার জন্য অনলাইনে আবেদন করুন।',
    'services.searchPlaceholder': 'সেবার নাম দিয়ে খুঁজুন...',
    'services.categoryAll': 'সকল সেবাসমূহ',
    'services.applyBtn': 'অনলাইনে আবেদন',
    'services.verifyBtn': 'সার্টিফিকেট যাচাইকরণ',
    'services.fee': 'আবেদন ফি',
    'services.processingTime': 'আনুমানিক সময়',
    'services.days': 'দিন',

    // Shomaj Community
    'shomaj.title': 'সমাজ ওয়ার্ড ফোরাম',
    'shomaj.subtitle': '{ward} নং ওয়ার্ডের আপডেট শেয়ার করুন, সমস্যা জানান এবং প্রতিবেশীদের সাথে যুক্ত থাকুন',
    'shomaj.postPlaceholder': 'আপনার এলাকায় কি ঘটছে?',
    'shomaj.postBtn': 'শেয়ার করুন',
    'shomaj.noPosts': 'এখনো কোনো পোস্ট করা হয়নি। প্রথম পোস্টটি আপনিই করুন!',
    'shomaj.like': 'লাইক',
    'shomaj.comment': 'মন্তব্য',
    'shomaj.reply': 'উত্তর দিন',
    'shomaj.comments': 'মন্তব্যসমূহ',
    'shomaj.report': 'রিপোর্ট করুন',
    'shomaj.writeComment': 'একটি মন্তব্য লিখুন...',
    
    // Events & Announcements
    'events.title': 'আসন্ন সামাজিক অনুষ্ঠানসমূহ',
    'events.register': 'অনুষ্ঠানে নিবন্ধন করুন',
    'events.registered': 'নিবন্ধিত',
    'events.spots': 'টি আসন বাকি আছে',
    'announcements.title': 'ইউনিয়নের জরুরি ঘোষণা ও বিজ্ঞপ্তি',
    'announcements.urgent': 'জরুরি সতর্কতা',

    // Agriculture
    'agri.title': 'কৃষি-সেবা (কৃষি পরামর্শ)',
    'agri.subtitle': 'স্থানীয় কৃষি কর্মকর্তাদের সাথে অ্যাপয়েন্টমেন্ট বুক করুন এবং সাপ্তাহিক কৃষি বুলেটিন দেখুন।',
    'agri.bookBtn': 'পরামর্শের সময় নির্ধারণ করুন',
    'agri.slotTime': 'পরামর্শের সময়',
    'agri.advisories': 'সর্বশেষ কৃষি পরামর্শসমূহ',
  }
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('app-language');
    return (saved === 'bn' || saved === 'en') ? saved : 'en';
  });

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('app-language', lang);
    document.documentElement.setAttribute('lang', lang);
  };

  useEffect(() => {
    document.documentElement.setAttribute('lang', language);
  }, [language]);

  const t = (key: string): string => {
    return translations[language][key] || translations['en'][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
