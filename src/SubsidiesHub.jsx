import { useEffect, useMemo, useState } from 'react';
import { supabase } from './supabaseClient';

const FALLBACK_SCHEMES = [
  {
    id: 1,
    slug: 'krishi-bhagya-karnataka',
    gov_level: 'STATE',
    category: 'IRRIGATION',
    title_en: 'Krishi Bhagya Scheme (Farm Ponds & Pump Sets)',
    title_kn: 'ಕೃಷಿ ಭಾಗ್ಯ ಯೋಜನೆ (ಕೃಷಿ ಹೊಂಡ ಮತ್ತು ಪಂಪ್ ಸೆಟ್)',
    department_en: 'Department of Agriculture, Govt. of Karnataka',
    department_kn: 'ಕೃಷಿ ಇಲಾಖೆ, ಕರ್ನಾಟಕ ಸರ್ಕಾರ',
    subsidy_badge_en: '80%–90% Subsidy',
    subsidy_badge_kn: '80%–90% ಸಹಾಯಧನ',
    summary_en:
      'Financial assistance for constructing rainwater harvesting farm ponds (Krishi Honda), polythene lining, field bunds, and diesel/solar pump sets up to 10 HP in rainfed taluks.',
    summary_kn:
      'ಮಳೆಯಾಶ್ರಿತ ತಾಲ್ಲೂಕುಗಳಲ್ಲಿ ಕೃಷಿ ಹೊಂಡ ನಿರ್ಮಾಣ, ಪಾಲಿಥಿನ್ ಹೊದಿಕೆ, ಬದು ನಿರ್ಮಾಣ ಮತ್ತು 10 HP ವರೆಗಿನ ಪಂಪ್ ಸೆಟ್‌ಗಳಿಗೆ ಆರ್ಥಿಕ ಸಹಾಯ.',
    eligibility_en: [
      'Permanent resident farmer of Karnataka with agricultural land in eligible rainfed taluks',
      'Valid FRUITS Farmer ID (FID) linked with Aadhaar and Bhoomi RTC',
      '80% subsidy for General category and 90% subsidy for SC/ST farmers (subject to component caps)',
    ],
    eligibility_kn: [
      'ಅರ್ಹ ಮಳೆಯಾಶ್ರಿತ ತಾಲ್ಲೂಕುಗಳಲ್ಲಿ ಕೃಷಿ ಭೂಮಿ ಹೊಂದಿರುವ ಕರ್ನಾಟಕದ ರೈತರಾಗಿರಬೇಕು',
      'ಆಧಾರ್ ಮತ್ತು ಭೂಮಿ RTC ಯೊಂದಿಗೆ ಲಿಂಕ್ ಆದ FRUITS ರೈತ ID (FID) ಕಡ್ಡಾಯ',
      'ಸಾಮಾನ್ಯ ವರ್ಗಕ್ಕೆ 80% ಮತ್ತು SC/ST ರೈತರಿಗೆ 90% ಸಹಾಯಧನ (ಘಟಕದ ಮಿತಿಗೆ ಒಳಪಟ್ಟಿರುತ್ತದೆ)',
    ],
    documents_required: ['FRUITS Farmer ID (FID)', 'Bhoomi RTC (Pahani)', 'Aadhaar Card', 'Caste Certificate (SC/ST)', 'Bank Passbook'],
    target_crops: ['Coconut', 'Arecanut', 'Banana', 'Ragi', 'Pulses'],
    application_mode: 'RSK_OFFICE',
    portal_name: 'Raitha Mitra / K-KISAN Portal',
    portal_url: 'https://raitamitra.karnataka.gov.in',
    status: 'OPEN',
  },
  {
    id: 2,
    slug: 'pmksy-micro-irrigation-karnataka',
    gov_level: 'JOINT',
    category: 'IRRIGATION',
    title_en: 'Micro-Irrigation Subsidy (Drip & Sprinkler — PMKSY)',
    title_kn: 'ಸೂಕ್ಷ್ಮ ನೀರಾವರಿ ಯೋಜನೆ (ಹನಿ ಮತ್ತು ತುಂತುರು ನೀರಾವರಿ)',
    department_en: 'Dept. of Horticulture & Agriculture, Karnataka',
    department_kn: 'ತೋಟಗಾರಿಕೆ ಮತ್ತು ಕೃಷಿ ಇಲಾಖೆ, ಕರ್ನಾಟಕ',
    subsidy_badge_en: 'Up to 90% Subsidy',
    subsidy_badge_kn: '90% ವರೆಗೆ ಸಹಾಯಧನ',
    summary_en:
      'Subsidy support for installing drip irrigation and sprinkler systems for horticultural plantations (Coconut, Arecanut, Banana, Vegetables) and field crops.',
    summary_kn:
      'ತೆಂಗು, ಅಡಿಕೆ, ಬಾಳೆಹಣ್ಣು, ತರಕಾರಿ ಮತ್ತು ಇತರ ಬೆಳೆಗಳಿಗೆ ಹನಿ ನೀರಾವರಿ ಮತ್ತು ತುಂತುರು ನೀರಾವರಿ ಘಟಕಗಳನ್ನು ಅಳವಡಿಸಲು ಸಹಾಯಧನ.',
    eligibility_en: [
      'Small and marginal farmers typically receive up to 90% subsidy for the first 2 hectares (and 45%–50% up to 5 hectares)',
      'Land ownership in Bhoomi RTC and active irrigation water source (borewell/open well/farm pond)',
      'Must purchase ISI-marked equipment from empanelled micro-irrigation vendors',
    ],
    eligibility_kn: [
      'ಸಣ್ಣ ಮತ್ತು ಅತಿ ಸಣ್ಣ ರೈತರಿಗೆ ಮೊದಲ 2 ಹೆಕ್ಟೇರ್‌ವರೆಗೆ 90% ವರೆಗೆ ಸಹಾಯಧನ (5 ಹೆಕ್ಟೇರ್‌ವರೆಗೆ 45%–50%)',
      'ಭೂಮಿ RTC ದಾಖಲೆ ಮತ್ತು ಕೊಳವೆಬಾವಿ/ಬಾವಿ/ಕೃಷಿ ಹೊಂಡದ ನೀರಿನ ಮೂಲ ಹೊಂದಿರಬೇಕು',
      'ಅನುಮೋದಿತ ಕಂಪನಿಗಳಿಂದ ISI ಗುಣಮಟ್ಟದ ಉಪಕರಣಗಳನ್ನು ಖರೀದಿಸಬೇಕು',
    ],
    documents_required: ['FRUITS Farmer ID (FID)', 'Bhoomi RTC (Pahani)', 'Aadhaar Card', 'Water Source Certificate', 'Bank Passbook'],
    target_crops: ['Coconut', 'Arecanut', 'Banana', 'Vegetables'],
    application_mode: 'RSK_OFFICE',
    portal_name: 'Karnataka Horticulture Department',
    portal_url: 'https://horticulturedir.karnataka.gov.in',
    status: 'ONGOING',
  },
  {
    id: 3,
    slug: 'pm-kusum-solar-pump-kredl',
    gov_level: 'JOINT',
    category: 'SOLAR',
    title_en: 'PM-KUSUM Component-B (Standalone Solar Irrigation Pumps)',
    title_kn: 'ಪಿಎಂ-ಕುಸುಮ್ (PM-KUSUM) ಸೋಲಾರ್ ಕೃಷಿ ಪಂಪ್ ಸೆಟ್ ಯೋಜನೆ',
    department_en: 'KREDL & Ministry of New and Renewable Energy (MNRE)',
    department_kn: 'ಕ್ರೆಡೆಲ್ (KREDL) ಮತ್ತು ಕೇಂದ್ರ ನವೀಕರಿಸಬಹುದಾದ ಇಂಧನ ಸಚಿವಾಲಯ',
    subsidy_badge_en: '~80% Combined Subsidy',
    subsidy_badge_kn: '~80% ಒಟ್ಟು ಸಹಾಯಧನ',
    summary_en:
      'Install standalone 3 HP to 7.5 HP off-grid solar water pumps for irrigation with 30% Central + 50% Karnataka State subsidy; farmer pays roughly 20% beneficiary share.',
    summary_kn:
      'ನೀರಾವರಿಗಾಗಿ 3 HP ಯಿಂದ 7.5 HP ಸಾಮರ್ಥ್ಯದ ಸೋಲಾರ್ ಪಂಪ್ ಸೆಟ್ ಅಳವಡಿಸಲು 30% ಕೇಂದ್ರ + 50% ರಾಜ್ಯ ಸರ್ಕಾರದ ಸಹಾಯಧನ; ರೈತರ ಪಾಲು ಸುಮಾರು 20%.',
    eligibility_en: [
      'Individual farmers with agricultural land and an existing un-electrified irrigation water source',
      'Applicant must apply online through the official KREDL Soura Mitra portal',
      'Farmer beneficiary share (~20%) must be deposited after portal verification',
    ],
    eligibility_kn: [
      'ಕೃಷಿ ಭೂಮಿ ಮತ್ತು ವಿದ್ಯುತ್ ಸಂಪರ್ಕವಿಲ್ಲದ ನೀರಾವರಿ ಮೂಲ ಹೊಂದಿರುವ ರೈತರು ಅರ್ಹರು',
      'ಅಧಿಕೃತ KREDL ಸೌರ ಮಿತ್ರ ಪೋರ್ಟಲ್ ಮೂಲಕ ಆನ್‌ಲೈನ್ ಅರ್ಜಿ ಸಲ್ಲಿಸಬೇಕು',
      'ಪರಿಶೀಲನೆಯ ನಂತರ ರೈತರ ವಂತಿಗೆ (~20%) ಪಾವತಿಸಬೇಕು',
    ],
    documents_required: ['Aadhaar Card', 'Bhoomi RTC (Pahani)', 'FRUITS Farmer ID (FID)', 'Bank Passbook', 'Passport Photo'],
    target_crops: ['Coconut', 'Arecanut', 'Banana', 'All Crops'],
    application_mode: 'ONLINE_PORTAL',
    portal_name: 'KREDL Soura Mitra Portal',
    portal_url: 'https://souramitra.com',
    status: 'OPEN',
  },
  {
    id: 4,
    slug: 'midh-horticulture-plantation-support',
    gov_level: 'JOINT',
    category: 'HORTICULTURE',
    title_en: 'Horticulture Area Expansion, Shade Nets & Packhouses (MIDH)',
    title_kn: 'ತೋಟಗಾರಿಕೆ ಬೆಳೆ ವಿಸ್ತರಣೆ, ನೆರಳು ಪರದೆ ಮತ್ತು ಪ್ಯಾಕ್‌ಹೌಸ್ (MIDH)',
    department_en: 'Directorate of Horticulture, Karnataka (NHM / MIDH)',
    department_kn: 'ತೋಟಗಾರಿಕೆ ನಿರ್ದೇಶನಾಲಯ, ಕರ್ನಾಟಕ (ರಾಷ್ಟ್ರೀಯ ತೋಟಗಾರಿಕೆ ಮಿಷನ್)',
    subsidy_badge_en: '40%–50% Subsidy',
    subsidy_badge_kn: '40%–50% ಸಹಾಯಧನ',
    summary_en:
      'Assistance for establishing new fruit/plantation orchards (Banana, Coconut, Pepper), protected cultivation (shade nets/polyhouses), and on-farm packhouses or solar crop dryers.',
    summary_kn:
      'ಹೊಸ ಹಣ್ಣು/ತೋಟಗಾರಿಕೆ ಬೆಳೆಗಳ ವಿಸ್ತರಣೆ (ಬಾಳೆ, ತೆಂಗು, ಕಾಳುಮೆಣಸು), ನೆರಳು ಪರದೆ ಮನೆಗಳು ಮತ್ತು ಪ್ಯಾಕ್‌ಹೌಸ್/ಸೋಲಾರ್ ಡ್ರೈಯರ್ ನಿರ್ಮಾಣಕ್ಕೆ ಸಹಾಯಧನ.',
    eligibility_en: [
      'Horticulture farmers registered on Karnataka FRUITS portal',
      'Minimum 0.20 hectare to maximum 4 hectares per beneficiary depending on component',
      'Subsidy is released via DBT after field inspection by Taluk Horticulture Officer',
    ],
    eligibility_kn: [
      'ಕರ್ನಾಟಕ FRUITS ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ನೋಂದಾಯಿತ ತೋಟಗಾರಿಕೆ ರೈತರು',
      'ಘಟಕಕ್ಕೆ ಅನುಗುಣವಾಗಿ ಕನಿಷ್ಠ 0.20 ಹೆಕ್ಟೇರ್‌ನಿಂದ ಗರಿಷ್ಠ 4 ಹೆಕ್ಟೇರ್‌ವರೆಗೆ ಅವಕಾಶ',
      'ತಾಲ್ಲೂಕು ತೋಟಗಾರಿಕೆ ಅಧಿಕಾರಿಗಳ ಸ್ಥಳ ಪರಿಶೀಲನೆಯ ನಂತರ DBT ಮೂಲಕ ಸಹಾಯಧನ ಜಮೆ',
    ],
    documents_required: ['FRUITS Farmer ID (FID)', 'Bhoomi RTC (Pahani)', 'Aadhaar Card', 'Bank Passbook', 'Project Estimate'],
    target_crops: ['Banana', 'Coconut', 'Arecanut', 'Vegetables'],
    application_mode: 'RSK_OFFICE',
    portal_name: 'Taluk Horticulture Office / FRUITS',
    portal_url: 'https://fruits.karnataka.gov.in',
    status: 'ONGOING',
  },
  {
    id: 5,
    slug: 'karnataka-zero-interest-crop-loan',
    gov_level: 'STATE',
    category: 'CREDIT',
    title_en: 'Karnataka Zero-Interest Short-Term Crop Loan',
    title_kn: 'ಕರ್ನಾಟಕ ಶೂನ್ಯ ಬಡ್ಡಿ ಅಲ್ಪಾವಧಿ ಬೆಳೆ ಸಾಲ ಯೋಜನೆ',
    department_en: 'Department of Cooperation, Govt. of Karnataka',
    department_kn: 'ಸಹಕಾರ ಇಲಾಖೆ, ಕರ್ನಾಟಕ ಸರ್ಕಾರ',
    subsidy_badge_en: '0% Interest up to ₹5 Lakh',
    subsidy_badge_kn: '₹5 ಲಕ್ಷದವರೆಗೆ 0% ಬಡ್ಡಿ',
    summary_en:
      'Short-term agricultural crop loans up to ₹5,00,000 at 0% effective interest rate through cooperative banks (PACS / DCCB), plus 3% interest on medium/long-term loans up to ₹15 lakh.',
    summary_kn:
      'ಪ್ರಾಥಮಿಕ ಕೃಷಿ ಪತ್ತಿನ ಸಹಕಾರ ಸಂಘಗಳು (PACS / DCCB) ಮೂಲಕ ₹5,00,000 ವರೆಗಿನ ಅಲ್ಪಾವಧಿ ಬೆಳೆ ಸಾಲಕ್ಕೆ 0% ಬಡ್ಡಿ ದರ.',
    eligibility_en: [
      'Farmer must be a member of a local Primary Agricultural Credit Cooperative Society (PACS)',
      'Loan amount is determined by district-wise Scale of Finance for the cultivated crop',
      'Full interest waiver applies upon timely repayment within the due date',
    ],
    eligibility_kn: [
      'ಸ್ಥಳೀಯ ಪ್ರಾಥಮಿಕ ಕೃಷಿ ಪತ್ತಿನ ಸಹಕಾರ ಸಂಘದ (PACS) ಸದಸ್ಯರಾಗಿರಬೇಕು',
      'ಬೆಳೆದ ಬೆಳೆಗೆ ಜಿಲ್ಲಾ ಮಟ್ಟದ ಸಾಲದ ಪ್ರಮಾಣಕ್ಕೆ (Scale of Finance) ಅನುಗುಣವಾಗಿ ಸಾಲ ಮಿತಿ',
      'ನಿಗದಿತ ಅವಧಿಯೊಳಗೆ ಸಾಲ ಮರುಪಾವತಿಸಿದರೆ ಸಂಪೂರ್ಣ ಬಡ್ಡಿ ಮನ್ನಾ ಅನ್ವಯಿಸುತ್ತದೆ',
    ],
    documents_required: ['PACS Membership ID', 'Bhoomi RTC (Pahani)', 'Aadhaar Card', 'FRUITS Farmer ID (FID)'],
    target_crops: ['Coconut', 'Copra', 'Arecanut', 'Banana', 'All Crops'],
    application_mode: 'BANK_PACS',
    portal_name: 'Local PACS / DCC Bank',
    portal_url: 'https://sahakara.karnataka.gov.in',
    status: 'ONGOING',
  },
  {
    id: 6,
    slug: 'pm-kisan-samman-nidhi',
    gov_level: 'CENTRAL',
    category: 'CREDIT',
    title_en: 'PM-KISAN Samman Nidhi (Direct Income Support)',
    title_kn: 'ಪಿಎಂ-ಕಿಸಾನ್ ಸಮ್ಮಾನ್ ನಿಧಿ (ರೈತರಿಗೆ ನೇರ ಆದಾಯ ಬೆಂಬಲ)',
    department_en: 'Ministry of Agriculture & Farmers Welfare, Govt. of India',
    department_kn: 'ಕೃಷಿ ಮತ್ತು ರೈತರ ಕಲ್ಯಾಣ ಸಚಿವಾಲಯ, ಭಾರತ ಸರ್ಕಾರ',
    subsidy_badge_en: '₹6,000 / Year DBT',
    subsidy_badge_kn: 'ವರ್ಷಕ್ಕೆ ₹6,000 ನೇರ ಜಮೆ',
    summary_en:
      'Direct income support of ₹6,000 per year transferred in three equal ₹2,000 instalments directly to Aadhaar-seeded bank accounts of eligible landholding farmer families.',
    summary_kn:
      'ಅರ್ಹ ಭೂಮಾಲೀಕ ರೈತ ಕುಟುಂಬಗಳ ಬ್ಯಾಂಕ್ ಖಾತೆಗೆ ವರ್ಷಕ್ಕೆ ₹6,000 (ಮೂರು ಕಂತುಗಳಲ್ಲಿ ತಲಾ ₹2,000) ನೇರವಾಗಿ ಜಮೆಯಾಗುತ್ತದೆ.',
    eligibility_en: [
      'Landholding farmer families with cultivable land recorded in Bhoomi RTC',
      'Mandatory e-KYC completion, Aadhaar bank seeding (NPCI DBT), and FRUITS ID linkage in Karnataka',
      'Excludes institutional landholders, income tax payers, and higher-income pensioners',
    ],
    eligibility_kn: [
      'ಭೂಮಿ RTC ಯಲ್ಲಿ ಕೃಷಿ ಭೂಮಿ ಹೊಂದಿರುವ ರೈತ ಕುಟುಂಬಗಳು',
      'ಕರ್ನಾಟಕದಲ್ಲಿ e-KYC, ಆಧಾರ್ ಬ್ಯಾಂಕ್ ಸೀಡಿಂಗ್ ಮತ್ತು FRUITS ID ಲಿಂಕ್ ಕಡ್ಡಾಯ',
      'ಆದಾಯ ತೆರಿಗೆ ಪಾವತಿದಾರರು ಮತ್ತು ಸಾಂಸ್ಥಿಕ ಭೂಮಾಲೀಕರಿಗೆ ಅನ್ವಯಿಸುವುದಿಲ್ಲ',
    ],
    documents_required: ['Aadhaar Card (e-KYC)', 'Bhoomi RTC (Pahani)', 'FRUITS Farmer ID (FID)', 'NPCI-Linked Bank Account'],
    target_crops: ['All Crops'],
    application_mode: 'ONLINE_PORTAL',
    portal_name: 'Karnataka FRUITS-PMK & PM-KISAN',
    portal_url: 'https://pmkisan.gov.in',
    status: 'ONGOING',
  },
  {
    id: 7,
    slug: 'pmfby-samrakshane-crop-insurance',
    gov_level: 'JOINT',
    category: 'CREDIT',
    title_en: 'Pradhan Mantri Fasal Bima Yojana (Samrakshane Crop Insurance)',
    title_kn: 'ಪ್ರಧಾನ ಮಂತ್ರಿ ಫಸಲ್ ಬಿಮಾ ಯೋಜನೆ (ಸಂರಕ್ಷಣೆ ಬೆಳೆ ವಿಮೆ)',
    department_en: 'Dept. of Agriculture, Karnataka & Govt. of India',
    department_kn: 'ಕೃಷಿ ಇಲಾಖೆ, ಕರ್ನಾಟಕ ಮತ್ತು ಭಾರತ ಸರ್ಕಾರ',
    subsidy_badge_en: '1.5%–5% Farmer Premium',
    subsidy_badge_kn: '1.5%–5% ರೈತರ ವಿಮಾ ಕಂತು',
    summary_en:
      'Comprehensive yield-loss protection against drought, excess rain, hailstorms, and pests; government subsidizes the remaining actuarial premium.',
    summary_kn:
      'ಬರ, ಅತಿವೃಷ್ಟಿ, ಆಲಿಕಲ್ಲು ಮಳೆ ಮತ್ತು ಕೀಟಬಾಧೆಯಿಂದ ಉಂಟಾಗುವ ಬೆಳೆ ನಷ್ಟಕ್ಕೆ ವಿಮಾ ರಕ್ಷಣೆ; ಉಳಿದ ವಿಮಾ ಕಂತನ್ನು ಸರ್ಕಾರ ಭರಿಸುತ್ತದೆ.',
    eligibility_en: [
      'Both loanee and non-loanee farmers cultivating notified crops in notified Gram Panchayats/Hoblis',
      'Farmer premium is capped at 2% for Kharif, 1.5% for Rabi, and 5% for commercial/horticultural crops',
      'Must enroll before the seasonal cut-off date via Samrakshane portal, CSC, or bank',
    ],
    eligibility_kn: [
      'ಅಧಿಸೂಚಿತ ಗ್ರಾಮ ಪಂಚಾಯಿತಿ/ಹೋಬಳಿಗಳಲ್ಲಿ ಬೆಳೆ ಬೆಳೆಯುವ ಸಾಲ ಪಡೆದ ಮತ್ತು ಸಾಲ ಪಡೆಯದ ರೈತರು',
      'ರೈತರ ವಿಮಾ ಕಂತು ಮುಂಗಾರು ಬೆಳೆಗೆ 2%, ಹಿಂಗಾರು ಬೆಳೆಗೆ 1.5% ಮತ್ತು ತೋಟಗಾರಿಕೆ/ವಾಣಿಜ್ಯ ಬೆಳೆಗಳಿಗೆ 5%',
      'ನಿಗದಿತ ಅಂತಿಮ ದಿನಾಂಕದೊಳಗೆ ಸಂರಕ್ಷಣೆ ಪೋರ್ಟಲ್, CSC ಅಥವಾ ಬ್ಯಾಂಕ್ ಮೂಲಕ ನೋಂದಾಯಿಸಬೇಕು',
    ],
    documents_required: ['FRUITS Farmer ID (FID)', 'Bhoomi RTC (Pahani)', 'Aadhaar Card', 'Bank Passbook', 'Sowing Certificate'],
    target_crops: ['Banana', 'Coconut', 'Arecanut', 'Paddy', 'Ragi', 'Vegetables'],
    application_mode: 'ONLINE_PORTAL',
    portal_name: 'Karnataka Samrakshane Portal',
    portal_url: 'https://samrakshane.karnataka.gov.in',
    status: 'SEASONAL',
  },
  {
    id: 8,
    slug: 'smam-farm-machinery-subsidy',
    gov_level: 'JOINT',
    category: 'MACHINERY',
    title_en: 'Farm Mechanisation Subsidy (Power Tillers, Brush Cutters & Sprayers)',
    title_kn: 'ಕೃಷಿ ಯಾಂತ್ರೀಕರಣ ಸಹಾಯಧನ (ಪವರ್ ಟಿಲ್ಲರ್, ಬ್ರಷ್ ಕಟ್ಟರ್ ಮತ್ತು ಸ್ಪ್ರೇಯರ್)',
    department_en: 'Department of Agriculture, Govt. of Karnataka (SMAM)',
    department_kn: 'ಕೃಷಿ ಇಲಾಖೆ, ಕರ್ನಾಟಕ ಸರ್ಕಾರ (SMAM)',
    subsidy_badge_en: '50%–80% Subsidy',
    subsidy_badge_kn: '50%–80% ಸಹಾಯಧನ',
    summary_en:
      'Subsidy on power tillers, weeders, brush cutters, battery/power sprayers, and coconut/arecanut harvesting tools to reduce farm labour costs.',
    summary_kn:
      'ಕೃಷಿ ಕೂಲಿ ವೆಚ್ಚ ಕಡಿಮೆ ಮಾಡಲು ಪವರ್ ಟಿಲ್ಲರ್, ಕಳೆ ತೆಗೆಯುವ ಯಂತ್ರ, ಬ್ರಷ್ ಕಟ್ಟರ್, ಸ್ಪ್ರೇಯರ್ ಮತ್ತು ತೆಂಗು/ಅಡಿಕೆ ಕೊಯ್ಲು ಉಪಕರಣಗಳಿಗೆ ಸಹಾಯಧನ.',
    eligibility_en: [
      'Small/marginal and SC/ST farmers typically receive up to 80% subsidy; other farmers up to 50%',
      'Must hold valid FRUITS ID and Bhoomi RTC in Karnataka',
      'Machinery must be purchased from empanelled dealers approved by the Agriculture Department',
    ],
    eligibility_kn: [
      'ಸಣ್ಣ/ಅತಿ ಸಣ್ಣ ಮತ್ತು SC/ST ರೈತರಿಗೆ 80% ವರೆಗೆ ಹಾಗೂ ಇತರ ರೈತರಿಗೆ 50% ವರೆಗೆ ಸಹಾಯಧನ',
      'ಕರ್ನಾಟಕದಲ್ಲಿ ಮಾನ್ಯ FRUITS ID ಮತ್ತು ಭೂಮಿ RTC ಹೊಂದಿರಬೇಕು',
      'ಕೃಷಿ ಇಲಾಖೆಯಿಂದ ಅನುಮೋದಿತ ವಿತರಕರಿಂದ ಯಂತ್ರೋಪಕರಣಗಳನ್ನು ಖರೀದಿಸಬೇಕು',
    ],
    documents_required: ['FRUITS Farmer ID (FID)', 'Bhoomi RTC (Pahani)', 'Aadhaar Card', 'Bank Passbook', 'Dealer Quotation'],
    target_crops: ['Coconut', 'Arecanut', 'Banana', 'All Crops'],
    application_mode: 'RSK_OFFICE',
    portal_name: 'Raitha Samparka Kendra / K-KISAN',
    portal_url: 'https://raitamitra.karnataka.gov.in',
    status: 'OPEN',
  },
];

const GOV_BADGE_STYLES = {
  STATE: { bg: '#f3e8ff', color: '#42145f', labelEn: 'Karnataka State', labelKn: 'ಕರ್ನಾಟಕ ರಾಜ್ಯ' },
  CENTRAL: { bg: '#dbeafe', color: '#1e3a8a', labelEn: 'Central Govt', labelKn: 'ಕೇಂದ್ರ ಸರ್ಕಾರ' },
  JOINT: { bg: '#dcfce7', color: '#065f46', labelEn: 'Joint (State + Central)', labelKn: 'ಜಂಟಿ (ರಾಜ್ಯ + ಕೇಂದ್ರ)' },
};

const MODE_LABELS = {
  ONLINE_PORTAL: { en: 'Apply Online via Official Portal', kn: 'ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ಮೂಲಕ ಆನ್‌ಲೈನ್ ಅರ್ಜಿ' },
  RSK_OFFICE: { en: 'Apply at Taluk Raitha Samparka Kendra (RSK) / Horticulture Office', kn: 'ತಾಲ್ಲೂಕು ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರ (RSK) / ತೋಟಗಾರಿಕೆ ಕಚೇರಿಯಲ್ಲಿ ಅರ್ಜಿ' },
  BANK_PACS: { en: 'Apply via Local PACS / Cooperative Bank', kn: 'ಸ್ಥಳೀಯ PACS / ಸಹಕಾರ ಬ್ಯಾಂಕ್ ಮೂಲಕ ಅರ್ಜಿ' },
};

export default function SubsidiesHub({ lang }) {
  const [schemes, setSchemes] = useState(FALLBACK_SCHEMES);
  const [loading, setLoading] = useState(true);
  const [govFilter, setGovFilter] = useState('ALL'); // 'ALL' | 'STATE' | 'CENTRAL' | 'JOINT'
  const [catFilter, setCatFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedScheme, setSelectedScheme] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function loadSchemes() {
      const { data, error } = await supabase
        .from('farm_schemes')
        .select('*')
        .order('sort_order', { ascending: true });

      if (!cancelled) {
        if (!error && data && data.length > 0) {
          setSchemes(data);
        }
        setLoading(false);
      }
    }
    loadSchemes();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredSchemes = useMemo(() => {
    return schemes.filter((item) => {
      if (govFilter !== 'ALL' && item.gov_level !== govFilter) return false;
      if (catFilter !== 'ALL' && item.category !== catFilter) return false;

      if (searchQuery.trim() !== '') {
        const q = searchQuery.toLowerCase();
        const haystack = [
          item.title_en,
          item.title_kn,
          item.department_en,
          item.department_kn,
          item.summary_en,
          item.summary_kn,
          ...(item.target_crops || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [schemes, govFilter, catFilter, searchQuery]);

  const shareSchemeOnWhatsApp = (scheme) => {
    const title = lang === 'KN' ? scheme.title_kn : scheme.title_en;
    const badge = lang === 'KN' ? scheme.subsidy_badge_kn : scheme.subsidy_badge_en;
    const summary = lang === 'KN' ? scheme.summary_kn : scheme.summary_en;
    const docs = (scheme.documents_required || []).join(', ');

    const text = [
      `*${title}*`,
      `Subsidy: *${badge}*`,
      `${summary}`,
      `Documents: ${docs}`,
      `Portal: ${scheme.portal_url}`,
      `More Karnataka farm schemes: https://karnatakamandi.com/schemes`,
    ].join('\n');

    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div style={{ paddingBottom: '2.5rem' }}>
      {/* FRUITS Farmer ID (FID) Prerequisite Callout Card */}
      <div
        className="km-card"
        style={{
          marginBottom: '1.25rem',
          borderLeft: '5px solid #42145f',
          background: 'linear-gradient(135deg, #ffffff 0%, #faf7fc 100%)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div style={{ flex: '1 1 420px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
            <span
              style={{
                backgroundColor: '#42145f',
                color: '#ffffff',
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '0.18rem 0.55rem',
                borderRadius: 999,
                letterSpacing: '0.03em',
              }}
            >
              {lang === 'KN' ? 'ಮೊದಲ ಹೆಜ್ಜೆ • ಕಡ್ಡಾಯ' : 'PREREQUISITE FOR KARNATAKA FARMERS'}
            </span>
          </div>
          <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 700, color: '#1f2937' }}>
            {lang === 'KN'
              ? 'FRUITS ರೈತ ID (FID) ಮತ್ತು ಭೂಮಿ RTC ಲಿಂಕ್ ಮಾಡಿಸಿ'
              : 'Get Your Karnataka FRUITS Farmer ID (FID) Ready Before Applying'}
          </h2>
          <p style={{ margin: '0.35rem 0 0', fontSize: '0.88rem', color: '#4b5563', lineHeight: 1.5 }}>
            {lang === 'KN'
              ? 'ಕರ್ನಾಟಕದ ಬಹುತೇಕ ಕೃಷಿ ಮತ್ತು ತೋಟಗಾರಿಕೆ ಸಹಾಯಧನಗಳಿಗೆ ಆಧಾರ್, ಬ್ಯಾಂಕ್ ಖಾತೆ ಮತ್ತು ಭೂಮಿ RTC ಯೊಂದಿಗೆ ಲಿಂಕ್ ಆದ FRUITS FID ಸಂಖ್ಯೆ ಅಗತ್ಯವಿದೆ.'
              : 'Most Karnataka Agriculture, Horticulture, and PM-KISAN subsidies require a single-window FRUITS ID (FID) linked with your Aadhaar, bank passbook, and Bhoomi RTC (Pahani).'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <a
            href="https://fruits.karnataka.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="km-primary-btn"
            style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
          >
            {lang === 'KN' ? 'FRUITS ಪೋರ್ಟಲ್ ತೆರೆಯಿರಿ ↗' : 'FRUITS Portal ↗'}
          </a>
          <a
            href="https://landrecords.karnataka.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="km-pill"
            style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', fontWeight: 600 }}
          >
            {lang === 'KN' ? 'ಭೂಮಿ RTC ಪರಿಶೀಲಿಸಿ ↗' : 'Bhoomi RTC ↗'}
          </a>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="km-card" style={{ marginBottom: '1.25rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
            marginBottom: '0.9rem',
          }}
        >
          {/* Government Level Pills */}
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            {[
              { id: 'ALL', label: lang === 'KN' ? 'ಎಲ್ಲಾ ಯೋಜನೆಗಳು' : 'All Schemes' },
              { id: 'STATE', label: lang === 'KN' ? 'ಕರ್ನಾಟಕ ರಾಜ್ಯ' : 'Karnataka State' },
              { id: 'CENTRAL', label: lang === 'KN' ? 'ಕೇಂದ್ರ ಸರ್ಕಾರ' : 'Central Govt' },
              { id: 'JOINT', label: lang === 'KN' ? 'ಜಂಟಿ (ರಾಜ್ಯ + ಕೇಂದ್ರ)' : 'Joint (State + Central)' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setGovFilter(tab.id)}
                className={`km-pill ${govFilter === tab.id ? 'km-pill-active' : ''}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ fontSize: '0.84rem', color: '#6b7280', fontWeight: 600 }}>
            {loading
              ? lang === 'KN' ? 'ಲೋಡ್ ಆಗುತ್ತಿದೆ...' : 'Loading schemes...'
              : `${filteredSchemes.length} ${lang === 'KN' ? 'ಯೋಜನೆಗಳು ಲಭ್ಯ' : 'schemes found'}`}
          </div>
        </div>

        {/* Search & Category Dropdown */}
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <input
            type="text"
            className="km-input"
            placeholder={
              lang === 'KN'
                ? 'ಯೋಜನೆ, ಬೆಳೆ ಅಥವಾ ಇಲಾಖೆ ಹುಡುಕಿ (ಉದಾ: ಕೃಷಿ ಹೊಂಡ, ಸೋಲಾರ್, ಹನಿ ನೀರಾವರಿ)...'
                : 'Search scheme, crop, or benefit (e.g. Krishi Honda, Solar, Drip, Crop Loan)...'
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ flex: 2, minWidth: 220 }}
          />

          <select
            className="km-input"
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            style={{ flex: 1, minWidth: 200 }}
          >
            <option value="ALL">{lang === 'KN' ? 'ಎಲ್ಲಾ ವಿಭಾಗಗಳು' : 'All Categories'}</option>
            <option value="IRRIGATION">{lang === 'KN' ? 'ನೀರಾವರಿ ಮತ್ತು ಕೃಷಿ ಹೊಂಡ' : 'Irrigation & Farm Ponds'}</option>
            <option value="HORTICULTURE">{lang === 'KN' ? 'ತೋಟಗಾರಿಕೆ (ತೆಂಗು/ಅಡಿಕೆ/ಬಾಳೆ)' : 'Horticulture & Plantations'}</option>
            <option value="SOLAR">{lang === 'KN' ? 'ಸೋಲಾರ್ ಪಂಪ್ ಸೆಟ್' : 'Solar Pumps (PM-KUSUM)'}</option>
            <option value="CREDIT">{lang === 'KN' ? 'ಬೆಳೆ ಸಾಲ, ವಿಮೆ ಮತ್ತು DBT' : 'Crop Loans, Insurance & DBT'}</option>
            <option value="MACHINERY">{lang === 'KN' ? 'ಕೃಷಿ ಯಾಂತ್ರೀಕರಣ' : 'Farm Machinery & Tools'}</option>
          </select>
        </div>
      </div>

      {/* Schemes Grid */}
      {filteredSchemes.length === 0 ? (
        <div className="km-card" style={{ textAlign: 'center', padding: '2.5rem', color: '#4b5563' }}>
          {lang === 'KN'
            ? 'ನಿಮ್ಮ ಹುಡುಕಾಟಕ್ಕೆ ಹೊಂದುವ ಯಾವುದೇ ಯೋಜನೆ ಕಂಡುಬಂದಿಲ್ಲ. ಫಿಲ್ಟರ್ ಬದಲಾಯಿಸಿ.'
            : 'No matching schemes found for this filter. Reset filters to view all Karnataka & Central schemes.'}
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '1.15rem',
          }}
        >
          {filteredSchemes.map((scheme) => {
            const govStyle = GOV_BADGE_STYLES[scheme.gov_level] || GOV_BADGE_STYLES.JOINT;
            const title = lang === 'KN' ? scheme.title_kn : scheme.title_en;
            const dept = lang === 'KN' ? scheme.department_kn : scheme.department_en;
            const badge = lang === 'KN' ? scheme.subsidy_badge_kn : scheme.subsidy_badge_en;
            const summary = lang === 'KN' ? scheme.summary_kn : scheme.summary_en;

            return (
              <div
                key={scheme.slug || scheme.id}
                className="km-card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  borderTop: `4px solid ${govStyle.color}`,
                }}
              >
                <div>
                  {/* Top Badges Row */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '0.4rem',
                      marginBottom: '0.65rem',
                    }}
                  >
                    <span
                      style={{
                        backgroundColor: govStyle.bg,
                        color: govStyle.color,
                        fontSize: '0.73rem',
                        fontWeight: 700,
                        padding: '0.2rem 0.6rem',
                        borderRadius: 999,
                      }}
                    >
                      {lang === 'KN' ? govStyle.labelKn : govStyle.labelEn}
                    </span>

                    <span
                      style={{
                        backgroundColor: '#fef3c7',
                        color: '#92400e',
                        fontSize: '0.76rem',
                        fontWeight: 800,
                        padding: '0.22rem 0.65rem',
                        borderRadius: 999,
                      }}
                    >
                      {badge}
                    </span>
                  </div>

                  {/* Title & Department */}
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#111827', lineHeight: 1.35 }}>
                    {title}
                  </h3>
                  <div style={{ fontSize: '0.78rem', color: '#6b7280', marginTop: '0.2rem', fontWeight: 500 }}>
                    {dept}
                  </div>

                  {/* Summary */}
                  <p style={{ margin: '0.7rem 0', fontSize: '0.88rem', color: '#374151', lineHeight: 1.55 }}>
                    {summary}
                  </p>

                  {/* Required Documents Preview Chips */}
                  {scheme.documents_required && scheme.documents_required.length > 0 && (
                    <div style={{ marginTop: '0.65rem' }}>
                      <div style={{ fontSize: '0.73rem', fontWeight: 700, color: '#6b7280', marginBottom: '0.3rem', textTransform: 'uppercase' }}>
                        {lang === 'KN' ? 'ಅಗತ್ಯ ದಾಖಲೆಗಳು:' : 'Key Documents:'}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                        {scheme.documents_required.slice(0, 3).map((doc) => (
                          <span
                            key={doc}
                            style={{
                              fontSize: '0.72rem',
                              backgroundColor: '#f3f4f6',
                              color: '#374151',
                              padding: '0.15rem 0.5rem',
                              borderRadius: 999,
                              border: '1px solid #e5e7eb',
                            }}
                          >
                            {doc}
                          </span>
                        ))}
                        {scheme.documents_required.length > 3 && (
                          <span style={{ fontSize: '0.72rem', color: '#6b7280', padding: '0.15rem 0.35rem' }}>
                            +{scheme.documents_required.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Card Footer Actions */}
                <div
                  style={{
                    marginTop: '1.05rem',
                    paddingTop: '0.75rem',
                    borderTop: '1px solid #f1f5f9',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.5rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <button
                    onClick={() => setSelectedScheme(scheme)}
                    className="km-primary-btn"
                    style={{ fontSize: '0.82rem', padding: '0.45rem 0.85rem' }}
                  >
                    {lang === 'KN' ? 'ಅರ್ಹತೆ ಮತ್ತು ಅರ್ಜಿ ವಿವರ' : 'Eligibility & Apply'}
                  </button>

                  <button
                    onClick={() => shareSchemeOnWhatsApp(scheme)}
                    className="km-wa-btn"
                    style={{ fontSize: '0.8rem', padding: '0.42rem 0.78rem' }}
                  >
                    WhatsApp
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Official Verification Disclaimer */}
      <div
        style={{
          marginTop: '1.5rem',
          padding: '0.9rem 1.1rem',
          backgroundColor: '#f9fafb',
          border: '1px solid #e5e7eb',
          borderRadius: 8,
          fontSize: '0.82rem',
          color: '#4b5563',
          lineHeight: 1.55,
        }}
      >
        <strong>{lang === 'KN' ? 'ಸೂಚನೆ:' : 'Note:'}</strong>{' '}
        {lang === 'KN'
          ? 'ಸಹಾಯಧನದ ಶೇಕಡಾವಾರು, ಘಟಕದ ವೆಚ್ಚದ ಮಿತಿ ಮತ್ತು ಅರ್ಜಿ ಸಲ್ಲಿಕೆಯ ಅವಧಿಯು ವಾರ್ಷಿಕ ಸರ್ಕಾರಿ ಸುತ್ತೋಲೆಗಳು ಹಾಗೂ ಜಿಲ್ಲಾವಾರು ಅನುದಾನದ ಲಭ್ಯತೆಗೆ ಒಳಪಟ್ಟಿರುತ್ತದೆ. ಕಾಮಗಾರಿ ಆರಂಭಿಸುವ ಮುನ್ನ ನಿಮ್ಮ ತಾಲ್ಲೂಕಿನ ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರ (RSK) ಅಥವಾ ತೋಟಗಾರಿಕೆ ಕಚೇರಿಯಲ್ಲಿ ಪ್ರಸ್ತುತ ಮಾರ್ಗಸೂಚಿಗಳನ್ನು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.'
          : 'Subsidy percentages, unit cost caps, and application windows vary by annual government circulars and district budget allocations. Verify current availability at your taluk Raitha Samparka Kendra (RSK) or Horticulture Office before starting work.'}
      </div>

      {/* Scheme Details Modal */}
      {selectedScheme && (
        <div
          onClick={() => setSelectedScheme(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(17, 24, 39, 0.62)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: '#ffffff',
              borderRadius: 10,
              maxWidth: 640,
              width: '100%',
              maxHeight: '88vh',
              overflowY: 'auto',
              padding: '1.5rem',
              boxShadow: '0 20px 45px rgba(0, 0, 0, 0.25)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
              <div>
                <span
                  style={{
                    backgroundColor: '#fef3c7',
                    color: '#92400e',
                    fontSize: '0.76rem',
                    fontWeight: 800,
                    padding: '0.2rem 0.65rem',
                    borderRadius: 999,
                  }}
                >
                  {lang === 'KN' ? selectedScheme.subsidy_badge_kn : selectedScheme.subsidy_badge_en}
                </span>
                <h2 style={{ margin: '0.5rem 0 0.2rem', fontSize: '1.22rem', fontWeight: 700, color: '#111827' }}>
                  {lang === 'KN' ? selectedScheme.title_kn : selectedScheme.title_en}
                </h2>
                <div style={{ fontSize: '0.82rem', color: '#6b7280' }}>
                  {lang === 'KN' ? selectedScheme.department_kn : selectedScheme.department_en}
                </div>
              </div>

              <button
                onClick={() => setSelectedScheme(null)}
                aria-label="Close modal"
                style={{
                  background: '#f3f4f6',
                  border: 'none',
                  borderRadius: 6,
                  padding: '0.35rem 0.65rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  color: '#374151',
                }}
              >
                ✕
              </button>
            </div>

            <p style={{ margin: '0.9rem 0', fontSize: '0.92rem', color: '#374151', lineHeight: 1.6 }}>
              {lang === 'KN' ? selectedScheme.summary_kn : selectedScheme.summary_en}
            </p>

            {/* Eligibility Checklist */}
            <div style={{ marginTop: '1rem' }}>
              <h3 style={{ margin: '0 0 0.45rem', fontSize: '0.92rem', fontWeight: 700, color: '#42145f' }}>
                {lang === 'KN' ? 'ಅರ್ಹತಾ ಮಾನದಂಡಗಳು (Eligibility)' : 'Eligibility Criteria'}
              </h3>
              <ul style={{ margin: 0, paddingLeft: '1.2rem', color: '#374151', fontSize: '0.88rem', lineHeight: 1.6 }}>
                {(lang === 'KN' ? selectedScheme.eligibility_kn : selectedScheme.eligibility_en).map((pt, idx) => (
                  <li key={idx} style={{ marginBottom: '0.25rem' }}>{pt}</li>
                ))}
              </ul>
            </div>

            {/* Required Documents */}
            <div style={{ marginTop: '1rem' }}>
              <h3 style={{ margin: '0 0 0.45rem', fontSize: '0.92rem', fontWeight: 700, color: '#42145f' }}>
                {lang === 'KN' ? 'ಬೇಕಾಗುವ ದಾಖಲೆಗಳು (Required Documents)' : 'Documents Required'}
              </h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {(selectedScheme.documents_required || []).map((doc) => (
                  <span
                    key={doc}
                    style={{
                      fontSize: '0.78rem',
                      backgroundColor: '#faf7fc',
                      color: '#42145f',
                      border: '1px solid #dfd0ec',
                      padding: '0.25rem 0.65rem',
                      borderRadius: 999,
                      fontWeight: 600,
                    }}
                  >
                    ✓ {doc}
                  </span>
                ))}
              </div>
            </div>

            {/* How to Apply Box */}
            <div
              style={{
                marginTop: '1.15rem',
                padding: '0.85rem 1rem',
                backgroundColor: '#faf7fc',
                border: '1px solid #ede9fe',
                borderRadius: 8,
              }}
            >
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#42145f', textTransform: 'uppercase' }}>
                {lang === 'KN' ? 'ಅರ್ಜಿ ಸಲ್ಲಿಸುವ ವಿಧಾನ' : 'How to Apply'}
              </div>
              <div style={{ fontSize: '0.9rem', fontWeight: 600, color: '#111827', marginTop: '0.25rem' }}>
                {lang === 'KN'
                  ? MODE_LABELS[selectedScheme.application_mode]?.kn
                  : MODE_LABELS[selectedScheme.application_mode]?.en}
              </div>
              <div style={{ fontSize: '0.82rem', color: '#6b7280', marginTop: '0.15rem' }}>
                {selectedScheme.portal_name}
              </div>
            </div>

            {/* Modal Footer Buttons */}
            <div
              style={{
                marginTop: '1.25rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.65rem',
              }}
            >
              <a
                href={selectedScheme.portal_url}
                target="_blank"
                rel="noopener noreferrer"
                className="km-primary-btn"
                style={{ textDecoration: 'none' }}
              >
                {lang === 'KN' ? 'ಅಧಿಕೃತ ಪೋರ್ಟಲ್ ತೆರೆಯಿರಿ ↗' : 'Visit Official Portal ↗'}
              </a>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  onClick={() => shareSchemeOnWhatsApp(selectedScheme)}
                  className="km-wa-btn"
                >
                  {lang === 'KN' ? 'WhatsApp ಹಂಚಿಕೊಳ್ಳಿ' : 'Share on WhatsApp'}
                </button>
                <button
                  onClick={() => setSelectedScheme(null)}
                  className="km-pill"
                >
                  {lang === 'KN' ? 'ಮುಚ್ಚಿ' : 'Close'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}