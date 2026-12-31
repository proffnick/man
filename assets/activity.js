/*
 * THE ACTIVITY PAGE
 *
 * To post, add an entry at the top of the list below and save. Newest first.
 *
 *   date    'YYYY-MM' or 'YYYY-MM-DD'
 *   topic   a word or two: 'Product', 'Cyber security', 'Milestone'
 *   title   one line
 *   text    two or three sentences
 *   status  optional, for example 'In development'
 *   now     true shows it on the "Activity" page as current work;
 *           leave it out and it goes to the "Record" page
 *   link    optional web address
 *
 * When current work is finished, remove `now: true` and it moves to the record.
 * This file is public: write only what customers and competitors may read.
 */
window.ACTIVITY = [
  {
    date: '2026-12',
    topic: 'Product',
    title: 'ValuePay mobile banking app',
    status: 'In development',
    text: 'With the bank licensed, my main work is now its mobile app. I lead the engineering and hold the product role: opening an account, confirming identity, holding a balance and sending money, on Android and iOS. A business banking app is being developed alongside it.',
    link: 'https://www.valuepaymfb.com',
    now: true,
  },
  {
    date: '2026-12',
    topic: 'Cyber security',
    title: 'Cyber security, my focus since 2026',
    status: 'Continuing in 2027',
    text: 'I am moving deeper into the security of payment and banking systems: PCI DSS, security policy, secure code review and customer verification. Alongside the work I am taking courses, and preparing for ISC2 certifications in 2027.',
    now: true,
  },
  {
    date: '2026-11',
    topic: 'Milestone',
    title: 'ValuePay Microfinance Bank licensed',
    text: 'The bank received its licence on 16 November. I directed its technology from the first documents to a working first version.',
  },
  {
    date: '2026-10',
    topic: 'Cyber security',
    title: 'Compliance and risk console completed',
    text: 'Our in-house platform for customer verification, sanctions and transaction screening reached a complete console.',
  },
  {
    date: '2026-09',
    topic: 'Engineering',
    title: 'Offline payment proven on phones',
    text: 'Two physical phones exchanged value without a network. The service is now in internal testing.',
  },
  {
    date: '2026-08',
    topic: 'Cyber security',
    title: 'PCI DSS v4.0.1 recertification',
    text: 'Co-led the renewal of ValuePay’s card security certification, and approved the bank’s security policy framework.',
  },
  {
    date: '2026-07',
    topic: 'Product',
    title: 'Interim product owner of the bank',
    text: 'Took on product ownership alongside the CTO role.',
  },
  {
    date: '2026-01',
    topic: 'Engineering',
    title: 'UMZA Air booking site completed',
    text: 'A booking website for a Nigerian airline, from flight search to payment, built with three other engineers.',
    link: 'https://umzaair.com',
  },
];
