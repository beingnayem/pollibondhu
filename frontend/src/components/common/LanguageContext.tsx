import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'en' | 'bn';

export interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, variables?: Record<string, string | number>) => string;
}

// Simple direct lookup translations dictionary
const translations: Record<Language, Record<string, string>> = {
  en: {
    // Navigation & Common Layouts
    'nav.services': 'Services',
    'nav.myPortal': 'Portal',
    'nav.shomaj': 'Shomaj',
    'nav.about': 'About',
    'nav.adminPanel': 'Admin',
    'nav.signOut': 'Sign Out',
    'nav.signIn': 'Sign In',
    'nav.home': 'Home',
    'nav.language': 'বাংলা',
    'nav.backToPortal': 'Back to Portal',
    'nav.notifications': 'View notifications',
    'nav.toggleTheme': 'Toggle theme',
    'common.welcome': 'Hi, {name}',
    'common.logoSubtitle': 'Furfuri Nagar Union Parishad',
    'common.allRightsReserved': 'All rights reserved.',
    'common.developedFor': 'Digital Services Platform for Rural Communities',
    'common.searchPlaceholder': 'Search services, events, NGOs, announcements… (Ctrl+K)',
    'common.search': 'Search',
    'common.signOut': 'Sign Out',
    'common.loading': 'Loading…',
    'common.retry': 'Retry',
    'common.cancel': 'Cancel',
    'common.close': 'Close',
    'common.create': 'Create',
    'common.ward': 'Ward {number}',

    // Home page
    'home.heroTitle': 'Digital services for your Union Parishad',
    'home.heroDescription': 'Access citizen services, verified certificates, agricultural assistance, community networks, and payment updates in English and Bangla.',
    'home.getStarted': 'Get started',
    'home.adminPortal': 'Open admin portal',
    'home.healthTitle': 'System health status',
    'home.healthDescription': 'Live connection to the service platform',
    'home.checking': 'Checking…', 'home.offline': 'Offline', 'home.online': 'Online', 'home.degraded': 'Degraded',
    'home.backend': 'Backend API', 'home.database': 'Database', 'home.cache': 'Cache (Redis)',
    'home.coreModules': 'Core modules',
    'home.citizenPortal': 'Citizen portal', 'home.citizenPortalDesc': 'Register and apply securely for certificates, permits, and union benefits in both languages.',
    'home.shomaj': 'Shomaj community', 'home.shomajDesc': 'Connect with neighbours, follow local developments, and report public concerns.',
    'home.dynamicForms': 'Dynamic service forms', 'home.dynamicFormsDesc': 'Step-by-step applications configured by Parishad administrators.',
    'home.qr': 'QR verification', 'home.qrDesc': 'Verify official Parishad certificates instantly with QR scanning.',
    'home.payment': 'Manual payment review', 'home.paymentDesc': 'Administrative officers securely review bKash and Nagad transaction details.',
    'home.agri': 'Agriculture and weather', 'home.agriDesc': 'Receive local crop guidance, weather reports, and officer appointment support.',

    // About page
    'about.eyebrow': 'About Furfuri Nagar', 'about.heroTitle': 'Digital services with a local heartbeat.',
    'about.heroText': 'Furfuri Nagar Union Parishad management system brings everyday civic work into one dependable, bilingual place for citizens, staff, and elected leadership.',
    'about.explore': 'Explore services', 'about.principles': 'Furfuri Nagar principles',
    'about.localTitle': 'Local-first governance', 'about.localText': 'A single digital front door for services, announcements, records, and ward support.',
    'about.citizenTitle': 'Citizen-friendly access', 'about.citizenText': 'Bilingual workflows help citizens complete tasks without confusion or repeated visits.',
    'about.verifiedTitle': 'Verified by design', 'about.verifiedText': 'Applications, certificates, payments, and records are trackable and accountable.',
    'about.leadership': 'Furfuri Nagar leadership', 'about.outcomeTitle': 'From application to outcome, without the runaround.',
    'about.outcomeText': 'Citizens can discover services, submit forms, follow progress, make manual MFS payments, and verify certificates. Parishad teams get focused tools to review applications, publish updates, manage community programs, and keep records moving.',
    'about.chairman': 'Chairman', 'about.chairmanMessage': '“We want every citizen to receive fast, fair, and transparent service from the union office. The system helps us respond with accountability and dignity.”',
    'about.coChairman': 'Co-chairman', 'about.coChairmanMessage': '“This platform supports ward-level coordination, public communication, and better follow-up so no citizen request is left behind.”',
    'about.management': 'Management system', 'about.managementText': 'The Furfuri Nagar Union Parishad management system connects citizen profiles, service applications, certificates, staff roles, complaints, payments, announcements, and verification in one secure workspace. It is designed to reduce paperwork, improve record keeping, and create a cleaner service experience for the union community.',
    'about.builtFor': 'Built for Furfuri Nagar', 'about.developerTitle': 'Crafted for a more connected union.', 'about.developerText': 'Designed and developed as a modern digital service platform that helps citizens, officers, and community leaders work together with greater clarity, speed, and trust.', 'about.developerRole': 'Furfuri Nagar Digital Platform Developer', 'about.developerContact': 'Contact the developer',

    // Dashboard
    'dashboard.pageTitle': 'Furfuri Nagar Administration', 'dashboard.loading': 'Loading live analytics…', 'dashboard.error': 'Analytics unavailable. Refresh to try again.',
    'dashboard.commandCentre': 'Union Parishad command centre', 'dashboard.glance': 'Furfuri Nagar at a glance', 'dashboard.summary': 'Clear, real-time oversight of citizen services, payments, local issues, and community activity.',
    'dashboard.citizens': 'Citizens', 'dashboard.applications': 'Applications', 'dashboard.payments': 'Payments', 'dashboard.complaints': 'Complaints', 'dashboard.announcements': 'Announcements', 'dashboard.appointments': 'Appointments', 'dashboard.liveTotal': 'Live total', 'dashboard.pending': '{count} pending',
    'dashboard.recent': 'Recent applications', 'dashboard.recentDescription': 'Live records from the application register.', 'dashboard.searchRecent': 'Search recent applications…', 'dashboard.reference': 'Reference', 'dashboard.citizen': 'Citizen', 'dashboard.service': 'Service', 'dashboard.status': 'Status', 'dashboard.date': 'Date', 'dashboard.none': 'No live applications found.', 'dashboard.showingRecent': 'Showing the 10 most recent applications. Open the application page to view the full list.', 'dashboard.viewAll': 'View all applications',
    'dashboard.serviceAnalytics': 'Service analytics', 'dashboard.complaintAnalytics': 'Complaint analytics', 'dashboard.engagement': 'Citizen engagement', 'dashboard.wardActivity': 'Ward activity', 'dashboard.noData': 'No recorded data.',
    'admin.dashboard': 'Dashboard', 'admin.applications': 'Applications', 'admin.payments': 'Payments', 'admin.complaints': 'Complaints',
    'admin.users': 'Users', 'admin.announcements': 'Announcements', 'admin.ngos': 'NGOs', 'admin.emergency': 'Emergency',
    'admin.events': 'Events', 'admin.surveys': 'Surveys', 'admin.projects': 'Projects', 'admin.agriculture': 'Agriculture',
    'admin.appointments': 'Appointments', 'admin.services': 'Services', 'admin.auditLogs': 'Audit Logs', 'admin.settings': 'Settings',
    
    // Auth & Register
    'auth.login': 'Sign In to Furfuri Nagar',
    'auth.backToPortal': 'Back to Portal',
    'auth.loginDescription': 'Enter your credentials to manage services and community feeds.',
    'auth.phonePlaceholder': 'e.g. 01712345678',
    'auth.passwordPlaceholder': 'Enter password',
    'auth.signingIn': 'Signing In...',
    'auth.registerPrompt': "Don't have an account?",
    'auth.registerHere': 'Register here',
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
    'portal.sections': 'Portal sections', 'portal.dashboardHub': 'Dashboard hub', 'portal.grievances': 'My grievances', 'portal.myPosts': 'My Shomaj posts', 'portal.agriculture': 'Agriculture and crops', 'portal.appointments': 'Appointments', 'portal.ngos': 'NGO directory', 'portal.emergency': 'Emergency directory', 'portal.events': 'Events and public forums', 'portal.surveys': 'Opinion polls and surveys', 'portal.projects': 'Development projects',
    'portal.welcomeName': 'Welcome, {name}!', 'portal.villageWard': 'Village: {village} — Ward: {ward}', 'portal.nid': 'NID', 'portal.notAvailable': 'Not available', 'portal.appsFiled': 'Applications filed', 'portal.grievancesLogged': 'Grievances logged', 'portal.posts': 'Shomaj posts', 'portal.quickActions': 'Quick actions', 'portal.applyCertificate': 'Apply for a Union certificate', 'portal.fileComplaint': 'File a local complaint', 'portal.browseBoard': 'Browse community board', 'portal.recentApps': 'Recent applications', 'portal.recentComplaints': 'Recent complaints', 'portal.viewAll': 'View all', 'portal.noneRecentApps': 'No recent applications.',
    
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
    'services.loading': 'Loading active services directory...',
    'services.loadError': 'Failed to load union services. Please try again.',
    'services.noResults': 'No matching active services offered by the Union Parishad.',
    'services.feeLabel': 'Fee / ফি:',
    'services.processingLabel': 'Processing / সময়সীমা:',
    'services.free': 'Free / বিনামূল্যে',
    'services.instant': 'Instant / তাৎক্ষণিক',
    'services.applyNow': 'Apply Now / আবেদন করুন',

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
    'shomaj.portal': 'Shomaj portal', 'shomaj.feed': 'Shomaj feed', 'shomaj.filterWard': 'Filter by ward', 'shomaj.allWards': 'All wards', 'shomaj.newDiscussion': 'New discussion', 'shomaj.startDiscussion': 'Start local discussion', 'shomaj.wardNumber': 'Ward number', 'shomaj.category': 'Category', 'shomaj.mind': "What's on your mind?", 'shomaj.fullPlaceholder': 'Share a local issue, suggestion, or announcement with your neighbours…', 'shomaj.characters': '{count}/2000 characters', 'shomaj.attachment': 'Add attachment (optional)', 'shomaj.loadError': 'Could not load discussion feed', 'shomaj.loadErrorText': 'Check your connection or credentials and try again.', 'shomaj.emptyTitle': 'Silence on the board', 'shomaj.emptyText': 'No discussions have been posted in this ward or category yet. Be the first to share an announcement!', 'shomaj.firstPost': 'Post first thread', 'shomaj.category.all': 'All', 'shomaj.category.general': 'General', 'shomaj.category.help': 'Help', 'shomaj.category.alert': 'Alert', 'shomaj.category.event': 'Event', 'shomaj.category.notice': 'Notice', 'shomaj.edit': 'Edit post', 'shomaj.hide': 'Hide post', 'shomaj.delete': 'Delete post', 'shomaj.block': 'Block author',
    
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
    'nav.myPortal': 'পোর্টাল',
    'nav.shomaj': 'সমাজ',
    'nav.about': 'সম্পর্কে',
    'nav.adminPanel': 'অ্যাডমিন',
    'nav.signOut': 'লগ আউট',
    'nav.signIn': 'লগ ইন',
    'nav.home': 'হোম',
    'nav.language': 'English',
    'nav.backToPortal': 'পোর্টালে ফিরে যান',
    'nav.notifications': 'বিজ্ঞপ্তি দেখুন',
    'nav.toggleTheme': 'থিম পরিবর্তন করুন',
    'common.welcome': 'স্বাগতম, {name}',
    'common.logoSubtitle': 'ফুরফুরি নগর ইউনিয়ন পরিষদ',
    'common.allRightsReserved': 'সর্বস্বত্ব সংরক্ষিত।',
    'common.developedFor': 'গ্রামীণ জনগণের জন্য ডিজিটাল সেবা প্ল্যাটফর্ম',
    'common.searchPlaceholder': 'সেবা, ইভেন্ট, এনজিও, ঘোষণা খুঁজুন… (Ctrl+K)',
    'common.search': 'অনুসন্ধান',
    'common.signOut': 'লগ আউট',
    'common.loading': 'লোড হচ্ছে…',
    'common.retry': 'আবার চেষ্টা করুন',
    'common.cancel': 'বাতিল',
    'common.close': 'বন্ধ করুন',
    'common.create': 'তৈরি করুন',
    'common.ward': 'ওয়ার্ড {number}',

    // Home page
    'home.heroTitle': 'আপনার ইউনিয়ন পরিষদের ডিজিটাল সেবা',
    'home.heroDescription': 'বাংলা ও ইংরেজিতে নাগরিক সেবা, যাচাইকৃত সনদ, কৃষি সহায়তা, সামাজিক যোগাযোগ এবং পেমেন্টের হালনাগাদ তথ্য পান।',
    'home.getStarted': 'শুরু করুন',
    'home.adminPortal': 'অ্যাডমিন পোর্টালে যান',
    'home.healthTitle': 'সিস্টেমের অবস্থা',
    'home.healthDescription': 'সেবা প্ল্যাটফর্মের সরাসরি সংযোগ',
    'home.checking': 'পরীক্ষা করা হচ্ছে…', 'home.offline': 'অফলাইন', 'home.online': 'অনলাইন', 'home.degraded': 'আংশিক সচল',
    'home.backend': 'ব্যাকএন্ড এপিআই', 'home.database': 'ডাটাবেস', 'home.cache': 'ক্যাশ (রেডিস)',
    'home.coreModules': 'মূল মডিউলসমূহ',
    'home.citizenPortal': 'নাগরিক পোর্টাল', 'home.citizenPortalDesc': 'দুই ভাষায় সনদ, অনুমতিপত্র ও ইউনিয়ন সুবিধার জন্য নিরাপদে নিবন্ধন ও আবেদন করুন।',
    'home.shomaj': 'সমাজ কমিউনিটি', 'home.shomajDesc': 'প্রতিবেশীদের সাথে যুক্ত থাকুন, স্থানীয় উন্নয়নের খবর নিন এবং জনসমস্যা জানান।',
    'home.dynamicForms': 'গতিশীল সেবা ফরম', 'home.dynamicFormsDesc': 'পরিষদ প্রশাসকরা ধাপে ধাপে আবেদন ফরম সাজাতে পারেন।',
    'home.qr': 'কিউআর যাচাইকরণ', 'home.qrDesc': 'কিউআর স্ক্যান করে দ্রুত পরিষদের অফিসিয়াল সনদ যাচাই করুন।',
    'home.payment': 'ম্যানুয়াল পেমেন্ট পর্যালোচনা', 'home.paymentDesc': 'প্রশাসনিক কর্মকর্তারা বিকাশ ও নগদ লেনদেনের তথ্য নিরাপদে যাচাই করেন।',
    'home.agri': 'কৃষি ও আবহাওয়া', 'home.agriDesc': 'স্থানীয় ফসলের পরামর্শ, আবহাওয়ার খবর এবং কর্মকর্তার অ্যাপয়েন্টমেন্ট সহায়তা পান।',

    // About page
    'about.eyebrow': 'ফুরফুরি নগর সম্পর্কে', 'about.heroTitle': 'স্থানীয় হৃদয়ে ডিজিটাল সেবা।',
    'about.heroText': 'ফুরফুরি নগর ইউনিয়ন পরিষদ ব্যবস্থাপনা ব্যবস্থা নাগরিক, কর্মকর্তা ও নির্বাচিত প্রতিনিধিদের দৈনন্দিন নাগরিক কাজ এক নির্ভরযোগ্য দ্বিভাষিক স্থানে নিয়ে আসে।',
    'about.explore': 'সেবাসমূহ দেখুন', 'about.principles': 'ফুরফুরি নগরের মূলনীতি',
    'about.localTitle': 'স্থানীয় অগ্রাধিকারভিত্তিক শাসন', 'about.localText': 'সেবা, ঘোষণা, নথি এবং ওয়ার্ড সহায়তার জন্য একটি ডিজিটাল প্রবেশদ্বার।',
    'about.citizenTitle': 'নাগরিকবান্ধব সেবা', 'about.citizenText': 'দ্বিভাষিক প্রক্রিয়া নাগরিকদের বিভ্রান্তি ও বারবার অফিসে আসা ছাড়াই কাজ শেষ করতে সহায়তা করে।',
    'about.verifiedTitle': 'যাচাইযোগ্য ব্যবস্থাপনা', 'about.verifiedText': 'আবেদন, সনদ, পেমেন্ট ও নথি অনুসরণযোগ্য এবং জবাবদিহিমূলক।',
    'about.leadership': 'ফুরফুরি নগরের নেতৃত্ব', 'about.outcomeTitle': 'আবেদন থেকে ফলাফল—কোনো অপ্রয়োজনীয় ঘুরাঘুরি নয়।',
    'about.outcomeText': 'নাগরিকরা সেবা খুঁজে নিতে, ফরম জমা দিতে, অগ্রগতি দেখতে, ম্যানুয়াল এমএফএস পেমেন্ট করতে এবং সনদ যাচাই করতে পারেন। পরিষদের দল আবেদন পর্যালোচনা, হালনাগাদ প্রকাশ, কমিউনিটি কর্মসূচি পরিচালনা এবং নথি সংরক্ষণের জন্য নির্দিষ্ট টুল পায়।',
    'about.chairman': 'চেয়ারম্যান', 'about.chairmanMessage': '“আমরা চাই প্রতিটি নাগরিক ইউনিয়ন অফিস থেকে দ্রুত, ন্যায্য ও স্বচ্ছ সেবা পান। এই ব্যবস্থা আমাদের জবাবদিহি ও মর্যাদার সাথে সাড়া দিতে সহায়তা করে।”',
    'about.coChairman': 'সহ-চেয়ারম্যান', 'about.coChairmanMessage': '“এই প্ল্যাটফর্ম ওয়ার্ডভিত্তিক সমন্বয়, জনযোগাযোগ এবং উন্নত ফলোআপে সহায়তা করে যাতে কোনো নাগরিকের অনুরোধ বাদ না পড়ে।”',
    'about.management': 'ব্যবস্থাপনা ব্যবস্থা', 'about.managementText': 'ফুরফুরি নগর ইউনিয়ন পরিষদ ব্যবস্থাপনা ব্যবস্থা নাগরিক প্রোফাইল, সেবা আবেদন, সনদ, কর্মকর্তা ভূমিকা, অভিযোগ, পেমেন্ট, ঘোষণা এবং যাচাইকরণকে একটি নিরাপদ কর্মক্ষেত্রে যুক্ত করে। এটি কাগজপত্র কমায়, নথি সংরক্ষণ উন্নত করে এবং ইউনিয়নবাসীর জন্য পরিচ্ছন্ন সেবা অভিজ্ঞতা তৈরি করে।',
    'about.builtFor': 'ফুরফুরি নগরের জন্য নির্মিত', 'about.developerTitle': 'আরও সংযুক্ত ইউনিয়নের জন্য নির্মিত।', 'about.developerText': 'নাগরিক, কর্মকর্তা ও কমিউনিটি নেতৃত্ব যেন আরও স্বচ্ছতা, গতি ও আস্থার সাথে একসাথে কাজ করতে পারেন—সেই লক্ষ্যেই এই আধুনিক ডিজিটাল সেবা প্ল্যাটফর্ম তৈরি হয়েছে।', 'about.developerRole': 'ফুরফুরি নগর ডিজিটাল প্ল্যাটফর্ম ডেভেলপার', 'about.developerContact': 'ডেভেলপারের সাথে যোগাযোগ',

    // Dashboard
    'dashboard.pageTitle': 'ফুরফুরি নগর প্রশাসন', 'dashboard.loading': 'লাইভ বিশ্লেষণ লোড হচ্ছে…', 'dashboard.error': 'বিশ্লেষণ তথ্য পাওয়া যায়নি। আবার চেষ্টা করুন।',
    'dashboard.commandCentre': 'ইউনিয়ন পরিষদ কমান্ড সেন্টার', 'dashboard.glance': 'এক নজরে ফুরফুরি নগর', 'dashboard.summary': 'নাগরিক সেবা, পেমেন্ট, স্থানীয় সমস্যা এবং কমিউনিটি কার্যক্রমের স্পষ্ট ও তাৎক্ষণিক তদারকি।',
    'dashboard.citizens': 'নাগরিক', 'dashboard.applications': 'আবেদন', 'dashboard.payments': 'পেমেন্ট', 'dashboard.complaints': 'অভিযোগ', 'dashboard.announcements': 'ঘোষণা', 'dashboard.appointments': 'অ্যাপয়েন্টমেন্ট', 'dashboard.liveTotal': 'লাইভ মোট', 'dashboard.pending': '{count}টি অপেক্ষমাণ',
    'dashboard.recent': 'সাম্প্রতিক আবেদনসমূহ', 'dashboard.recentDescription': 'আবেদন নিবন্ধনের সর্বশেষ তথ্য।', 'dashboard.searchRecent': 'সাম্প্রতিক আবেদন খুঁজুন…', 'dashboard.reference': 'রেফারেন্স', 'dashboard.citizen': 'নাগরিক', 'dashboard.service': 'সেবা', 'dashboard.status': 'অবস্থা', 'dashboard.date': 'তারিখ', 'dashboard.none': 'কোনো সাম্প্রতিক আবেদন পাওয়া যায়নি।', 'dashboard.showingRecent': 'সাম্প্রতিক ১০টি আবেদন দেখানো হচ্ছে। সম্পূর্ণ তালিকার জন্য আবেদন পাতায় যান।', 'dashboard.viewAll': 'সব আবেদন দেখুন',
    'dashboard.serviceAnalytics': 'সেবা বিশ্লেষণ', 'dashboard.complaintAnalytics': 'অভিযোগ বিশ্লেষণ', 'dashboard.engagement': 'নাগরিক অংশগ্রহণ', 'dashboard.wardActivity': 'ওয়ার্ড কার্যক্রম', 'dashboard.noData': 'কোনো তথ্য পাওয়া যায়নি।',
    'admin.dashboard': 'ড্যাশবোর্ড', 'admin.applications': 'আবেদনসমূহ', 'admin.payments': 'পেমেন্ট', 'admin.complaints': 'অভিযোগসমূহ',
    'admin.users': 'ব্যবহারকারী', 'admin.announcements': 'ঘোষণা', 'admin.ngos': 'এনজিও', 'admin.emergency': 'জরুরি যোগাযোগ',
    'admin.events': 'ইভেন্ট', 'admin.surveys': 'জরিপ', 'admin.projects': 'প্রকল্প', 'admin.agriculture': 'কৃষি',
    'admin.appointments': 'অ্যাপয়েন্টমেন্ট', 'admin.services': 'সেবাসমূহ', 'admin.auditLogs': 'অডিট লগ', 'admin.settings': 'সেটিংস',
    
    // Auth & Register
    'auth.login': 'পল্লীবন্ধুতে লগ ইন করুন',
    'auth.backToPortal': 'পোর্টালে ফিরে যান',
    'auth.loginDescription': 'সেবা ও সমাজ কমিউনিটি পরিচালনা করতে আপনার তথ্য দিন।',
    'auth.phonePlaceholder': 'উদাহরণ: ০১৭১২৩৪৫৬৭৮',
    'auth.passwordPlaceholder': 'পাসওয়ার্ড দিন',
    'auth.signingIn': 'লগ ইন হচ্ছে...',
    'auth.registerPrompt': 'আপনার কি অ্যাকাউন্ট নেই?',
    'auth.registerHere': 'এখানে নিবন্ধন করুন',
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
    'portal.sections': 'পোর্টাল বিভাগসমূহ', 'portal.dashboardHub': 'ড্যাশবোর্ড', 'portal.grievances': 'আমার অভিযোগসমূহ', 'portal.myPosts': 'আমার সমাজ পোস্ট', 'portal.agriculture': 'কৃষি ও ফসল', 'portal.appointments': 'অ্যাপয়েন্টমেন্ট', 'portal.ngos': 'এনজিও ডিরেক্টরি', 'portal.emergency': 'জরুরি যোগাযোগ', 'portal.events': 'ইভেন্ট ও গণফোরাম', 'portal.surveys': 'মতামত জরিপ', 'portal.projects': 'উন্নয়ন প্রকল্প',
    'portal.welcomeName': 'স্বাগতম, {name}!', 'portal.villageWard': 'গ্রাম: {village} — ওয়ার্ড: {ward}', 'portal.nid': 'জাতীয় পরিচয়পত্র', 'portal.notAvailable': 'নেই', 'portal.appsFiled': 'জমা দেওয়া আবেদন', 'portal.grievancesLogged': 'নথিভুক্ত অভিযোগ', 'portal.posts': 'সমাজ পোস্ট', 'portal.quickActions': 'দ্রুত পদক্ষেপ', 'portal.applyCertificate': 'ইউনিয়ন সনদের জন্য আবেদন', 'portal.fileComplaint': 'স্থানীয় অভিযোগ জানান', 'portal.browseBoard': 'কমিউনিটি বোর্ড দেখুন', 'portal.recentApps': 'সাম্প্রতিক আবেদন', 'portal.recentComplaints': 'সাম্প্রতিক অভিযোগ', 'portal.viewAll': 'সব দেখুন', 'portal.noneRecentApps': 'কোনো সাম্প্রতিক আবেদন নেই।',
    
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
    'services.loading': 'সেবার তালিকা লোড হচ্ছে...',
    'services.loadError': 'সেবার তালিকা লোড করা যায়নি। আবার চেষ্টা করুন।',
    'services.noResults': 'ইউনিয়ন পরিষদের কোনো সেবা পাওয়া যায়নি।',
    'services.feeLabel': 'ফি:',
    'services.processingLabel': 'সময়সীমা:',
    'services.free': 'বিনামূল্যে',
    'services.instant': 'তাৎক্ষণিক',
    'services.applyNow': 'আবেদন করুন',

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
    'shomaj.portal': 'সমাজ পোর্টাল', 'shomaj.feed': 'সমাজ ফিড', 'shomaj.filterWard': 'ওয়ার্ড অনুযায়ী বাছাই', 'shomaj.allWards': 'সব ওয়ার্ড', 'shomaj.newDiscussion': 'নতুন আলোচনা', 'shomaj.startDiscussion': 'স্থানীয় আলোচনা শুরু করুন', 'shomaj.wardNumber': 'ওয়ার্ড নম্বর', 'shomaj.category': 'বিভাগ', 'shomaj.mind': 'আপনার মনে কী আছে?', 'shomaj.fullPlaceholder': 'আপনার এলাকার সমস্যা, পরামর্শ বা ঘোষণা প্রতিবেশীদের সাথে শেয়ার করুন…', 'shomaj.characters': '{count}/২০০০ অক্ষর', 'shomaj.attachment': 'সংযুক্তি যোগ করুন (ঐচ্ছিক)', 'shomaj.loadError': 'আলোচনার ফিড লোড করা যায়নি', 'shomaj.loadErrorText': 'আপনার সংযোগ বা লগইন তথ্য পরীক্ষা করে আবার চেষ্টা করুন।', 'shomaj.emptyTitle': 'বোর্ডে এখন নীরবতা', 'shomaj.emptyText': 'এই ওয়ার্ড বা বিভাগে এখনো কোনো আলোচনা নেই। প্রথম ঘোষণাটি আপনিই শেয়ার করুন!', 'shomaj.firstPost': 'প্রথম আলোচনা পোস্ট করুন', 'shomaj.category.all': 'সব', 'shomaj.category.general': 'সাধারণ', 'shomaj.category.help': 'সহায়তা', 'shomaj.category.alert': 'সতর্কতা', 'shomaj.category.event': 'অনুষ্ঠান', 'shomaj.category.notice': 'বিজ্ঞপ্তি', 'shomaj.edit': 'পোস্ট সম্পাদনা', 'shomaj.hide': 'পোস্ট লুকান', 'shomaj.delete': 'পোস্ট মুছুন', 'shomaj.block': 'লেখককে ব্লক করুন',
    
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

  const t = (key: string, variables?: Record<string, string | number>): string => {
    const template = translations[language][key] || translations.en[key] || key;
    return variables
      ? template.replace(/\{(\w+)\}/g, (_, variable: string) => String(variables[variable] ?? `{${variable}}`))
      : template;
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
