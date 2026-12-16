import { useState } from 'react';

const GUIDES_DATA = [
  {
    id: 'apmc-etender-pricing',
    category: 'APMC_PRICING',
    readTime: '4 min read',
    titleEn: 'How Karnataka APMC E-Tender & Open Auction Pricing Works (Min, Modal & Max Explained)',
    titleKn: 'ಕರ್ನಾಟಕ APMC ಇ-ಟೆಂಡರ್ ಮತ್ತು ಬಹಿರಂಗ ಹರಾಜು ದರ ವ್ಯವಸ್ಥೆ ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ?',
    summaryEn:
      'A practical breakdown of how Minimum, Modal, and Maximum rates are discovered on Karnataka APMC floors and how farmers can benchmark lot quality before accepting a bid.',
    summaryKn:
      'ಕರ್ನಾಟಕ APMC ಮಾರುಕಟ್ಟೆಗಳಲ್ಲಿ ಕನಿಷ್ಠ (Min), ಮಾದರಿ (Modal) ಮತ್ತು ಗರಿಷ್ಠ (Max) ದರಗಳು ಹೇಗೆ ನಿರ್ಧಾರವಾಗುತ್ತವೆ ಎಂಬುದರ ಸಂಪೂರ್ಣ ಮಾಹಿತಿ.',
    sections: [
      {
        headingEn: '1. Understanding Minimum, Modal, and Maximum Auction Rates',
        headingKn: '1. ಕನಿಷ್ಠ, ಮಾದರಿ (Modal) ಮತ್ತು ಗರಿಷ್ಠ ದರಗಳ ಅರ್ಥ',
        bodyEn:
          'Every daily APMC report publishes three figures per quintal (100 kg). The Minimum Rate reflects the lowest accepted bid—usually for higher-moisture or smaller-sized lots. The Maximum Rate represents the single highest bid paid for top-grade, well-dried produce. The Modal Rate is the price at which the largest volume of produce traded that day, making it the most reliable benchmark for fair market value.',
        bodyKn:
          'ಪ್ರತಿ APMC ವರದಿಯು ಪ್ರತಿ ಕ್ವಿಂಟಾಲ್‌ಗೆ (100 ಕೆ.ಜಿ) ಮೂರು ದರಗಳನ್ನು ಪ್ರಕಟಿಸುತ್ತದೆ. ಕನಿಷ್ಠ ದರವು (Minimum) ಹೆಚ್ಚು ತೇವಾಂಶ ಅಥವಾ ಸಣ್ಣ ಗಾತ್ರದ ಉತ್ಪನ್ನಗಳಿಗೆ ಸಿಕ್ಕ ಕಡಿಮೆ ಬೆಲೆಯಾಗಿದೆ. ಗರಿಷ್ಠ ದರವು (Maximum) ಅತ್ಯುತ್ತಮ ಗುಣಮಟ್ಟದ ಉತ್ಪನ್ನಕ್ಕೆ ಸಿಕ್ಕ ಅತಿ ಹೆಚ್ಚಿನ ಬೆಲೆಯಾಗಿದೆ. ಮಾದರಿ ದರವು (Modal) ಆ ದಿನ ಅತಿ ಹೆಚ್ಚು ಪ್ರಮಾಣದಲ್ಲಿ ವ್ಯಾಪಾರವಾದ ದರವಾಗಿದ್ದು, ರೈತರಿಗೆ ಅತ್ಯಂತ ವಿಶ್ವಾಸಾರ್ಹ ಮಾನದಂಡವಾಗಿದೆ.',
      },
      {
        headingEn: '2. How Karnataka’s ReMS E-Tender System Protects Growers',
        headingKn: '2. ಕರ್ನಾಟಕದ ReMS ಇ-ಟೆಂಡರ್ ವ್ಯವಸ್ಥೆಯ ಪ್ರಯೋಜನಗಳು',
        bodyEn:
          'Across major Karnataka mandis integrated with Rashtriya e-Market Services (ReMS), incoming farmer lots receive a unique lot ID at the gate. Licensed traders inspect physical samples on the auction floor and submit sealed digital bids before the cut-off time. Because bids remain hidden until closing, traders compete on true quality rather than cartels, and farmers retain the right to reject a bid if it falls below their reserve expectation.',
        bodyKn:
          'ರಾಷ್ಟ್ರೀಯ ಇ-ಮಾರ್ಕೆಟ್ ಸೇವೆಗಳೊಂದಿಗೆ (ReMS) ಸಂಪರ್ಕ ಹೊಂದಿರುವ ಕರ್ನಾಟಕದ ಪ್ರಮುಖ ಮಂಡಿಗಳಲ್ಲಿ ರೈತರ ಉತ್ಪನ್ನಗಳಿಗೆ ಗೇಟ್‌ನಲ್ಲಿಯೇ ಲಾಟ್ ಸಂಖ್ಯೆ ನೀಡಲಾಗುತ್ತದೆ. ವ್ಯಾಪಾರಿಗಳು ಮಾದರಿಯನ್ನು ಪರಿಶೀಲಿಸಿ ಆನ್‌ಲೈನ್ ಮೂಲಕ ಗೌಪ್ಯ ಬಿಡ್ ಸಲ್ಲಿಸುತ್ತಾರೆ. ಬಿಡ್ ತೆರೆಯುವವರೆಗೆ ಯಾರಿಗೂ ದರ ತಿಳಿಯದ ಕಾರಣ ಸ್ಪರ್ಧಾತ್ಮಕ ಬೆಲೆ ಸಿಗುತ್ತದೆ.',
      },
    ],
    ctaLabelEn: 'Check Today’s Live APMC Rates →',
    ctaLabelKn: 'ಇಂದಿನ APMC ದರಗಳನ್ನು ನೋಡಿ →',
    ctaPage: 'RATES',
  },
  {
    id: 'tiptur-arsikere-copra-guide',
    category: 'COPRA_COCONUT',
    readTime: '5 min read',
    titleEn: 'Tiptur, Arsikere & Gubbi Copra Markets: Grading, Moisture Rules & Auction Days',
    titleKn: 'ತಿಪಟೂರು, ಅರಸೀಕೆರೆ ಮತ್ತು ಗುಬ್ಬಿ ಕೊಬ್ಬರಿ ಮಾರುಕಟ್ಟೆ: ಗ್ರೇಡಿಂಗ್, ತೇವಾಂಶ ಮತ್ತು ಹರಾಜು ದಿನಗಳು',
    summaryEn:
      'Why Tiptur sets the benchmark for ball copra across India, how moisture content below 6% boosts auction bids, and key auction schedules in Tumakuru and Hassan.',
    summaryKn:
      'ಭಾರತದಾದ್ಯಂತ ಉಂಡೆ ಕೊಬ್ಬರಿ ದರವನ್ನು ತಿಪಟೂರು ಮಾರುಕಟ್ಟೆ ಹೇಗೆ ನಿರ್ಧರಿಸುತ್ತದೆ ಮತ್ತು ತೇವಾಂಶ ನಿಯಂತ್ರಣದಿಂದ ಹೆಚ್ಚಿನ ಬೆಲೆ ಪಡೆಯುವ ವಿಧಾನ.',
    sections: [
      {
        headingEn: '1. Why Storage Duration & Moisture Control Drive Copra Premiums',
        headingKn: '1. ಸಂಗ್ರಹಣೆ ಅವಧಿ ಮತ್ತು ತೇವಾಂಶ ನಿಯಂತ್ರಣದ ಮಹತ್ವ',
        bodyEn:
          'Ball copra (Unde Kobbari) matured for 10 to 12 months in well-ventilated bamboo or wooden lofts (Atta) develops higher oil content, crisp white kernels, and moisture levels under 6%. Lots with rattle-free, intact whole balls consistently attract maximum bids at Tiptur and Arsikere, whereas cracked or smoky-dried pieces are graded down into lower price slabs.',
        bodyKn:
          'ಗಾಳಿಯಾಡುವ ಅಟ್ಟಗಳಲ್ಲಿ 10 ರಿಂದ 12 ತಿಂಗಳು ಒಣಗಿಸಿದ ಉಂಡೆ ಕೊಬ್ಬರಿಯಲ್ಲಿ ಎಣ್ಣೆಯಂಶ ಹೆಚ್ಚಾಗಿರುತ್ತದೆ ಮತ್ತು ತೇವಾಂಶ 6% ಕ್ಕಿಂತ ಕಡಿಮೆ ಇರುತ್ತದೆ. ಒಡೆಯದ, ಬಿಳಿ ತಿರುಳಿನ ಪೂರ್ಣ ಉಂಡೆಗಳಿಗೆ ತಿಪಟೂರು ಮತ್ತು ಅರಸೀಕೆರೆ ಮಂಡಿಗಳಲ್ಲಿ ಗರಿಷ್ಠ ಬೆಲೆ ಸಿಗುತ್ತದೆ.',
      },
      {
        headingEn: '2. Planning Around Regional Auction Schedules',
        headingKn: '2. ಪ್ರಮುಖ ಕೊಬ್ಬರಿ ಮಾರುಕಟ್ಟೆಗಳ ಹರಾಜು ವೇಳಾಪಟ್ಟಿ',
        bodyEn:
          'In Tumakuru and Hassan districts, major copra auctions cluster on specific days of the week—such as Wednesday and Saturday at Tiptur, Tuesday and Friday at Arsikere, and Monday and Thursday at Gubbi and Huliyar. Arriving a day prior for lot entry and weighment helps growers avoid last-minute congestion.',
        bodyKn:
          'ತುಮಕೂರು ಮತ್ತು ಹಾಸನ ಜಿಲ್ಲೆಗಳಲ್ಲಿ ತಿಪಟೂರು (ಬುಧವಾರ ಮತ್ತು ಶನಿವಾರ), ಅರಸೀಕೆರೆ (ಮಂಗಳವಾರ ಮತ್ತು ಶುಕ್ರವಾರ), ಹಾಗೂ ಗುಬ್ಬಿ ಮತ್ತು ಹುಳಿಯಾರು (ಸೋಮವಾರ ಮತ್ತು ಗುರುವಾರ) ಪ್ರಮುಖ ಕೊಬ್ಬರಿ ಹರಾಜು ದಿನಗಳಾಗಿವೆ.',
      },
    ],
    ctaLabelEn: 'Compare Copra & Coconut Rates →',
    ctaLabelKn: 'ಕೊಬ್ಬರಿ ಮತ್ತು ತೆಂಗಿನ ದರ ಹೋಲಿಸಿ →',
    ctaPage: 'DASHBOARD',
  },
  {
    id: 'karnataka-arecanut-varieties-mandis',
    category: 'ARECANUT_BANANA',
    readTime: '4 min read',
    titleEn: 'Arecanut Varieties in Karnataka (Rashi, Bette, Chali): Major Mandis & Price Factors',
    titleKn: 'ಕರ್ನಾಟಕದ ಅಡಿಕೆ ತಳಿಗಳು (ರಾಶಿ, ಬೆಟ್ಟೆ, ಚಾಲಿ): ಪ್ರಮುಖ ಮಾರುಕಟ್ಟೆಗಳು ಮತ್ತು ದರದ ಅಂಶಗಳು',
    summaryEn:
      'How tender-processed Red Arecanut (Rashi/Bette) in Shivamogga and Sirsi differs from white sun-dried Chali in Mangaluru and Puttur.',
    summaryKn:
      'ಶಿವಮೊಗ್ಗ ಮತ್ತು ಶಿರಸಿಯ ಕೆಂಪು ಅಡಿಕೆ (ರಾಶಿ/ಬೆಟ್ಟೆ) ಹಾಗೂ ಮಂಗಳೂರು ಮತ್ತು ಪುತ್ತೂರಿನ ಬಿಳಿ ಚಾಲಿ ಅಡಿಕೆ ದರಗಳ ವ್ಯತ್ಯಾಸ.',
    sections: [
      {
        headingEn: '1. Red Boiled Varieties vs. White Sun-Dried Chali',
        headingKn: '1. ಕೆಂಪು ಬೇಯಿಸಿದ ಅಡಿಕೆ ಮತ್ತು ಬಿಳಿ ಚಾಲಿ ಅಡಿಕೆ ವ್ಯತ್ಯಾಸ',
        bodyEn:
          'Malnad and central Karnataka markets—led by Shivamogga, Sagar, Sirsi, Davanagere, and Channagiri—primarily trade boiled and colored red varieties such as Rashi Idi, Bette, and Gorabalu. Coastal Dakshina Kannada markets like Mangaluru, Puttur, and Bantwal specialize in ripe sun-dried White Chali (New and Old Supari), where aged single/double chali stocks often command a steady premium.',
        bodyKn:
          'ಶಿವಮೊಗ್ಗ, ಸಾಗರ, ಶಿರಸಿ, ದಾವಣಗೆರೆ ಮತ್ತು ಚನ್ನಗಿರಿ ಮಾರುಕಟ್ಟೆಗಳಲ್ಲಿ ಬೇಯಿಸಿ ಸಂಸ್ಕರಿಸಿದ ರಾಶಿ ಇಡಿ, ಬೆಟ್ಟೆ ಮತ್ತು ಗೊರಬಲು ಕೆಂಪು ಅಡಿಕೆ ಹೆಚ್ಚು ವ್ಯಾಪಾರವಾಗುತ್ತದೆ. ಮಂಗಳೂರು, ಪುತ್ತೂರು ಮತ್ತು ಬಂಟ್ವಾಳ ಮಂಡಿಗಳಲ್ಲಿ ಬಿಸಿಲಿನಲ್ಲಿ ಒಣಗಿಸಿದ ಬಿಳಿ ಚಾಲಿ (ಹೊಸ ಮತ್ತು ಹಳೆಯ ಸುಪಾರಿ) ಪ್ರಮುಖವಾಗಿದೆ.',
      },
      {
        headingEn: '2. Grading Before Bagging Improves Net Realization',
        headingKn: '2. ಚೀಲ ತುಂಬುವ ಮುನ್ನ ಗ್ರೇಡಿಂಗ್ ಮಾಡುವುದರಿಂದ ಆಗುವ ಲಾಭ',
        bodyEn:
          'Mixing split, insect-damaged, or under-dried nuts into a single lot forces traders to quote based on the lowest-quality nuts visible in the sample scoop. Separating Rashi, Bette, and Gorabalu on the farm before transport typically yields higher net returns than selling ungraded mixed lots.',
        bodyKn:
          'ಒಂದೇ ಚೀಲದಲ್ಲಿ ಉತ್ತಮ ಅಡಿಕೆಯೊಂದಿಗೆ ಒಡೆದ ಅಥವಾ ಹುಳು ತಿಂದ ಅಡಿಕೆಯನ್ನು ಬೆರೆಸಿದರೆ ವ್ಯಾಪಾರಿಗಳು ಕಡಿಮೆ ದರಕ್ಕೆ ಬಿಡ್ ಮಾಡುತ್ತಾರೆ. ತೋಟದಲ್ಲೇ ರಾಶಿ, ಬೆಟ್ಟೆ ಮತ್ತು ಗೊರಬಲು ಬೇರ್ಪಡಿಸಿ ಮಾರಾಟ ಮಾಡುವುದರಿಂದ ಹೆಚ್ಚಿನ ಲಾಭ ಪಡೆಯಬಹುದು.',
      },
    ],
    ctaLabelEn: 'View Arecanut Price Trends →',
    ctaLabelKn: 'ಅಡಿಕೆ ಬೆಲೆ ಪ್ರವೃತ್ತಿ ನೋಡಿ →',
    ctaPage: 'TRENDS',
  },
  {
    id: 'karnataka-fruits-farmer-id-guide',
    category: 'SCHEMES_FRUITS',
    readTime: '4 min read',
    titleEn: 'Step-by-Step Guide to Creating Your Karnataka FRUITS Farmer ID (FID)',
    titleKn: 'ಕರ್ನಾಟಕ FRUITS ರೈತ ID (FID) ಪಡೆಯುವುದು ಹೇಗೆ? ಹಂತ-ಹಂತದ ಮಾರ್ಗದರ್ಶಿ',
    summaryEn:
      'Why a single FRUITS ID is mandatory for Krishi Bhagya, PMKSY drip irrigation, PM-KISAN, crop insurance, and MSP procurement in Karnataka.',
    summaryKn:
      'ಕೃಷಿ ಭಾಗ್ಯ, ಹನಿ ನೀರಾವರಿ, PM-KISAN, ಬೆಳೆ ವಿಮೆ ಮತ್ತು ಬೆಂಬಲ ಬೆಲೆ ಖರೀದಿಗೆ FRUITS ರೈತ ID ಏಕೆ ಕಡ್ಡಾಯವಾಗಿದೆ ಮತ್ತು ನೋಂದಣಿ ವಿಧಾನ.',
    sections: [
      {
        headingEn: '1. What Is the FRUITS Portal (fruits.karnataka.gov.in)?',
        headingKn: '1. FRUITS ಪೋರ್ಟಲ್ ಎಂದರೇನು?',
        bodyEn:
          'Farmer Registration and Unified Beneficiary Information System (FRUITS) is Karnataka’s single-window farmer database integrated with Bhoomi land records. Once your agricultural survey numbers (RTC / Pahani) are linked to your Aadhaar and bank account, the portal generates a unique Farmer ID (FID) used automatically across Agriculture, Horticulture, Sericulture, Animal Husbandry, and Cooperative departments.',
        bodyKn:
          'FRUITS (Farmer Registration and Unified Beneficiary Information System) ಎಂಬುದು ಭೂಮಿ ದಾಖಲೆಗಳೊಂದಿಗೆ ಸಂಯೋಜಿತವಾದ ಕರ್ನಾಟಕದ ಏಕಗವಾಕ್ಷಿ ರೈತ ದತ್ತಾಂಶ ವ್ಯವಸ್ಥೆಯಾಗಿದೆ. ಆಧಾರ್, ಬ್ಯಾಂಕ್ ಖಾತೆ ಮತ್ತು ಭೂಮಿ RTC ಲಿಂಕ್ ಆದ ನಂತರ ನಿಮಗೆ ವಿಶಿಷ್ಟ ರೈತ ID (FID) ಸಿಗುತ್ತದೆ.',
      },
      {
        headingEn: '2. Documents Needed for Citizen Registration or RSK Enrollment',
        headingKn: '2. ನೋಂದಣಿಗೆ ಬೇಕಾಗುವ ದಾಖಲೆಗಳು',
        bodyEn:
          'Keep your Aadhaar card (with active mobile OTP), latest Bhoomi RTC (Pahani) copy showing your name, bank passbook front page (NPCI Aadhaar-seeded account), and Caste Certificate (if applying under SC/ST subsidy slabs). You can self-register online via Citizen Login on fruits.karnataka.gov.in or complete biometric verification at your nearest Raitha Samparka Kendra (RSK) or CSC.',
        bodyKn:
          'ಆಧಾರ್ ಕಾರ್ಡ್ (ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಲಿಂಕ್ ಆಗಿರಬೇಕು), ನಿಮ್ಮ ಹೆಸರಿರುವ ಭೂಮಿ RTC (ಪಹಣಿ), ಬ್ಯಾಂಕ್ ಪಾಸ್‌ಬುಕ್ ಪ್ರತಿ ಮತ್ತು ಜಾತಿ ಪ್ರಮಾಣ ಪತ್ರ (SC/ST ವರ್ಗದವರಿಗೆ) ಸಿದ್ಧವಿಟ್ಟುಕೊಂಡು fruits.karnataka.gov.in ಅಥವಾ ಸಮೀಪದ ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರದಲ್ಲಿ (RSK) ನೋಂದಾಯಿಸಬಹುದು.',
      },
    ],
    ctaLabelEn: 'Browse Karnataka Farm Schemes →',
    ctaLabelKn: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳನ್ನು ನೋಡಿ →',
    ctaPage: 'SCHEMES',
  },
  {
    id: 'apmc-deductions-hamali-weighment',
    category: 'APMC_PRICING',
    readTime: '4 min read',
    titleEn: 'Understanding APMC Market Fee, Hamali & Weighment Deductions Before Selling',
    titleKn: 'ಮಂಡಿಯಲ್ಲಿ ಮಾರಾಟ ಮಾಡುವ ಮುನ್ನ ಮಾರುಕಟ್ಟೆ ಶುಲ್ಕ, ಹಮಾಲಿ ಮತ್ತು ತೂಕದ ಕಡಿತಗಳನ್ನು ತಿಳಿಯಿರಿ',
    summaryEn:
      'Know the difference between buyer-paid APMC market fees, authorized unloading/weighment charges (Hamali), and electronic weighbridge slips.',
    summaryKn:
      'ಖರೀದಿದಾರರು ಪಾವತಿಸುವ ಮಾರುಕಟ್ಟೆ ಶುಲ್ಕ, ಅಧಿಕೃತ ಹಮಾಲಿ ವೆಚ್ಚ ಮತ್ತು ಎಲೆಕ್ಟ್ರಾನಿಕ್ ತೂಕದ ರಸೀದಿಯ ಕುರಿತು ರೈತರು ತಿಳಿಯಬೇಕಾದ ನಿಯಮಗಳು.',
    sections: [
      {
        headingEn: '1. Insist on Electronic Weighment & Official Takpatti (Sale Slip)',
        headingKn: '1. ಎಲೆಕ್ಟ್ರಾನಿಕ್ ತೂಕ ಮತ್ತು ಅಧಿಕೃತ ತಕ್‌ಪಟ್ಟಿ (Sale Slip) ಪಡೆಯಿರಿ',
        bodyEn:
          'Always verify that your bags or bunches are weighed on a calibrated electronic scale in your presence and note the net weight after standard tare (empty bag) deduction. Before leaving the yard, collect the official printed sale bill (Takpatti) showing gross weight, tare weight, net weight, winning bid rate per quintal, and itemized deductions.',
        bodyKn:
          'ನಿಮ್ಮ ಸಮ್ಮುಖದಲ್ಲೇ ಎಲೆಕ್ಟ್ರಾನಿಕ್ ತಕ್ಕಡಿಯಲ್ಲಿ ತೂಕ ಮಾಡಿಸಿ, ಖಾಲಿ ಚೀಲದ ತೂಕ ಕಳೆದ ನಂತರದ ನಿವ್ವಳ ತೂಕವನ್ನು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ. ಮಾರುಕಟ್ಟೆಯಿಂದ ಹೊರಡುವ ಮುನ್ನ ಒಟ್ಟು ತೂಕ, ದರ ಮತ್ತು ಕಡಿತಗಳ ವಿವರವಿರುವ ಅಧಿಕೃತ ತಕ್‌ಪಟ್ಟಿ (Sale Slip) ಪಡೆಯಿರಿ.',
      },
      {
        headingEn: '2. Direct Bank Settlement & Dispute Resolution',
        headingKn: '2. ನೇರ ಬ್ಯಾಂಕ್ ಪಾವತಿ ಮತ್ತು ಕುಂದುಕೊರತೆ ಪರಿಹಾರ',
        bodyEn:
          'Under Karnataka APMC rules, statutory market user fees are payable by the licensed buyer rather than deducted arbitrarily from the grower’s bid rate, while unloading/weighing (Hamali) rates are fixed by the local APMC committee schedule. If unauthorized deductions appear on your bill, you can raise a complaint immediately with the APMC Secretary’s office in the yard.',
        bodyKn:
          'ಕರ್ನಾಟಕ APMC ನಿಯಮಗಳ ಪ್ರಕಾರ ಮಾರುಕಟ್ಟೆ ಶುಲ್ಕವನ್ನು ಪರವಾನಗಿ ಪಡೆದ ಖರೀದಿದಾರರು ಪಾವತಿಸಬೇಕು ಮತ್ತು ಹಮಾಲಿ ದರಗಳನ್ನು ಆಯಾ APMC ಸಮಿತಿಯು ನಿಗದಿಪಡಿಸಿರುತ್ತದೆ. ಅನಧಿಕೃತ ಕಡಿತ ಕಂಡುಬಂದರೆ ತಕ್ಷಣ APMC ಕಾರ್ಯದರ್ಶಿಗಳ ಕಚೇರಿಗೆ ದೂರು ನೀಡಬಹುದು.',
      },
    ],
    ctaLabelEn: 'Find Your District APMC Yard →',
    ctaLabelKn: 'ನಿಮ್ಮ ಜಿಲ್ಲೆಯ APMC ಮಾರುಕಟ್ಟೆ ಹುಡುಕಿ →',
    ctaPage: 'MARKETS',
  },
  {
    id: 'banana-harvesting-grading-karnataka',
    category: 'ARECANUT_BANANA',
    readTime: '4 min read',
    titleEn: 'Banana Harvesting, Grading & Wholesale Market Dynamics in Karnataka',
    titleKn: 'ಕರ್ನಾಟಕದಲ್ಲಿ ಬಾಳೆಹಣ್ಣು ಕಟಾವು, ಗ್ರೇಡಿಂಗ್ ಮತ್ತು ಸಗಟು ಮಾರುಕಟ್ಟೆ ದರಗಳ ವಿಶ್ಲೇಷಣೆ',
    summaryEn:
      'How maturity stage (75%–80% fullness), bunch handling, and festival calendars impact daily banana prices in Bengaluru, Mysuru, and Hubballi mandis.',
    summaryKn:
      'ಬಾಳೆಗೊನೆ ಕಟಾವು ಹಂತ, ಪ್ಯಾಕಿಂಗ್ ವಿಧಾನ ಮತ್ತು ಹಬ್ಬದ ಬೇಡಿಕೆಯು ಬೆಂಗಳೂರು, ಮೈಸೂರು ಮತ್ತು ಹುಬ್ಬಳ್ಳಿ ಮಾರುಕಟ್ಟೆ ದರಗಳ ಮೇಲೆ ಹೇಗೆ ಪರಿಣಾಮ ಬೀರುತ್ತದೆ?',
    sections: [
      {
        headingEn: '1. Major Commercial Banana Varieties in Karnataka',
        headingKn: '1. ಕರ್ನಾಟಕದ ಪ್ರಮುಖ ವಾಣಿಜ್ಯ ಬಾಳೆ ತಳಿಗಳು',
        bodyEn:
          'Karnataka’s wholesale banana trade is led by Yelakki Bale (small, aromatic, high-value variety grown across Bengaluru Rural, Ramanagara, Tumakuru, and Mysuru), Grand Naine / Robusta (high-yielding Cavendish variety from Ballari, Chitradurga, and Haveri), and Nendran (grown in coastal and Malnad districts for chips and culinary use). Yelakki typically commands 2× to 3× the per-quintal rate of Robusta due to strong local consumer preference.',
        bodyKn:
          'ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ, ರಾಮನಗರ, ತುಮಕೂರು ಮತ್ತು ಮೈಸೂರು ಭಾಗಗಳಲ್ಲಿ ಬೆಳೆಯುವ ಏಲಕ್ಕಿ ಬಾಳೆಗೆ ಅತಿ ಹೆಚ್ಚಿನ ದರವಿರುತ್ತದೆ. ಬಳ್ಳಾರಿ, ಚಿತ್ರದುರ್ಗ ಮತ್ತು ಹಾವೇರಿ ಭಾಗಗಳಲ್ಲಿ ರೋಬಸ್ಟಾ (G9) ಹಾಗೂ ಕರಾವಳಿ/ಮಲೆನಾಡು ಭಾಗಗಳಲ್ಲಿ ನೇಂದ್ರನ್ ಬಾಳೆ ಪ್ರಮುಖವಾಗಿ ಮಾರಾಟವಾಗುತ್ತದೆ.',
      },
      {
        headingEn: '2. Reducing Post-Harvest Bruising for Better Wholesale Quotes',
        headingKn: '2. ಕಟಾವು ನಂತರದ ಹಾನಿ ತಪ್ಪಿಸಿ ಉತ್ತಮ ಬೆಲೆ ಪಡೆಯುವ ವಿಧಾನ',
        bodyEn:
          'Wholesale buyers discount bunches with latex staining or transit bruising because blackened skins fail to ripen uniformly in ethylene chambers. Harvesting at 75%–80% angular fullness for distant markets, de-handing into cushioned plastic crates, and avoiding direct sun exposure after cutting helps growers secure top-tier modal rates.',
        bodyKn:
          'ಸಾಗಾಣಿಕೆಯಲ್ಲಿ ಗಾಯಗೊಂಡ ಅಥವಾ ಕಲೆಗಳಾದ ಬಾಳೆಕಾಯಿಗಳಿಗೆ ವ್ಯಾಪಾರಿಗಳು ಕಡಿಮೆ ಬೆಲೆ ನೀಡುತ್ತಾರೆ. ದೂರದ ಮಾರುಕಟ್ಟೆಗೆ 75%–80% ಬಲಿತ ಗೊನೆಗಳನ್ನು ಕಟಾವು ಮಾಡಿ, ಪ್ಲಾಸ್ಟಿಕ್ ಕ್ರೇಟ್‌ಗಳಲ್ಲಿ ನೆರಳಿನಲ್ಲಿ ಸಾಗಿಸುವುದರಿಂದ ಗರಿಷ್ಠ ದರ ಪಡೆಯಬಹುದು.',
      },
    ],
    ctaLabelEn: 'Check Today’s Banana Rates →',
    ctaLabelKn: 'ಇಂದಿನ ಬಾಳೆಹಣ್ಣು ದರ ನೋಡಿ →',
    ctaPage: 'RATES',
  },
];

export default function FarmerGuides({ lang, onNavigate }) {
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [expandedId, setExpandedId] = useState(GUIDES_DATA[0].id);

  const categories = [
    { id: 'ALL', labelEn: 'All Guides', labelKn: 'ಎಲ್ಲಾ ಮಾರ್ಗದರ್ಶಿಗಳು' },
    { id: 'APMC_PRICING', labelEn: 'APMC & Pricing', labelKn: 'APMC ಮತ್ತು ದರ ವ್ಯವಸ್ಥೆ' },
    { id: 'COPRA_COCONUT', labelEn: 'Copra & Coconut', labelKn: 'ಕೊಬ್ಬರಿ ಮತ್ತು ತೆಂಗು' },
    { id: 'ARECANUT_BANANA', labelEn: 'Arecanut & Banana', labelKn: 'ಅಡಿಕೆ ಮತ್ತು ಬಾಳೆಹಣ್ಣು' },
    { id: 'SCHEMES_FRUITS', labelEn: 'Govt Schemes & FRUITS ID', labelKn: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು' },
  ];

  const visibleGuides =
    selectedCategory === 'ALL'
      ? GUIDES_DATA
      : GUIDES_DATA.filter((g) => g.category === selectedCategory);

  const shareGuideOnWhatsApp = (guide) => {
    const title = lang === 'KN' ? guide.titleKn : guide.titleEn;
    const summary = lang === 'KN' ? guide.summaryKn : guide.summaryEn;
    const text = [
      `*${title}*`,
      summary,
      'Read full guide on Karnataka Mandi: https://karnatakamandi.com/guides',
    ].join('\n');
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <div style={{ paddingBottom: '2.5rem' }}>
      {/* Intro & Category Filter Card */}
      <div className="km-card" style={{ marginBottom: '1.25rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
            marginBottom: '0.85rem',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 700, color: '#1f2937' }}>
              {lang === 'KN'
                ? 'ರೈತರು ಮತ್ತು ವ್ಯಾಪಾರಿಗಳಿಗಾಗಿ ಕೃಷಿ ಮಾರುಕಟ್ಟೆ ಕೈಪಿಡಿ'
                : 'Karnataka Agricultural Market & Scheme Knowledge Hub'}
            </h2>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.86rem', color: '#4b5563' }}>
              {lang === 'KN'
                ? 'APMC ಹರಾಜು ನಿಯಮಗಳು, ಬೆಳೆ ಗ್ರೇಡಿಂಗ್, FRUITS ID ನೋಂದಣಿ ಮತ್ತು ಸರ್ಕಾರಿ ಸಹಾಯಧನಗಳ ವಿವರವಾದ ಲೇಖನಗಳು.'
                : 'Practical guides on APMC e-tender pricing, copra & arecanut grading, mandi fee rules, and Karnataka FRUITS ID registration.'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`km-pill ${selectedCategory === cat.id ? 'km-pill-active' : ''}`}
            >
              {lang === 'KN' ? cat.labelKn : cat.labelEn}
            </button>
          ))}
        </div>
      </div>

      {/* Editorial Guides List — Full Text Rendered for Reader & Search Engine Accessibility */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
        {visibleGuides.map((guide, index) => {
          const isExpanded = expandedId === guide.id;
          const title = lang === 'KN' ? guide.titleKn : guide.titleEn;
          const summary = lang === 'KN' ? guide.summaryKn : guide.summaryEn;

          return (
            <article
              key={guide.id}
              className="km-card"
              style={{
                padding: '1.45rem 1.6rem',
                borderLeft: isExpanded ? '5px solid #42145f' : '5px solid #dfd0ec',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                  marginBottom: '0.45rem',
                }}
              >
                <span
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    color: '#42145f',
                    backgroundColor: '#f3e8ff',
                    padding: '0.18rem 0.6rem',
                    borderRadius: 999,
                    textTransform: 'uppercase',
                  }}
                >
                  {lang === 'KN' ? `ಮಾರ್ಗದರ್ಶಿ #${index + 1}` : `Guide #${index + 1}`} • {guide.readTime}
                </span>

                <button
                  onClick={() => shareGuideOnWhatsApp(guide)}
                  className="km-wa-btn"
                  style={{ fontSize: '0.76rem', padding: '0.28rem 0.68rem' }}
                >
                  WhatsApp
                </button>
              </div>

              <h2 style={{ margin: '0.25rem 0 0.5rem', fontSize: '1.22rem', fontWeight: 700, color: '#111827', lineHeight: 1.35 }}>
                {title}
              </h2>

              <p style={{ margin: '0 0 0.9rem', fontSize: '0.94rem', color: '#4b5563', lineHeight: 1.6 }}>
                {summary}
              </p>

              {/* Article Sections */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem', marginTop: '0.75rem' }}>
                {guide.sections.map((sec, sIdx) => (
                  <div
                    key={sIdx}
                    style={{
                      backgroundColor: '#faf7fc',
                      border: '1px solid #ede9fe',
                      borderRadius: 8,
                      padding: '0.95rem 1.1rem',
                    }}
                  >
                    <h3 style={{ margin: '0 0 0.35rem', fontSize: '0.98rem', fontWeight: 700, color: '#42145f' }}>
                      {lang === 'KN' ? sec.headingKn : sec.headingEn}
                    </h3>
                    <p style={{ margin: 0, fontSize: '0.91rem', color: '#374151', lineHeight: 1.65 }}>
                      {lang === 'KN' ? sec.bodyKn : sec.bodyEn}
                    </p>
                  </div>
                ))}
              </div>

              {/* Action Footer */}
              <div
                style={{
                  marginTop: '1.05rem',
                  paddingTop: '0.8rem',
                  borderTop: '1px solid #f1f5f9',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.6rem',
                }}
              >
                <button
                  onClick={() => onNavigate(guide.ctaPage)}
                  className="km-primary-btn"
                  style={{ fontSize: '0.84rem', padding: '0.45rem 0.95rem' }}
                >
                  {lang === 'KN' ? guide.ctaLabelKn : guide.ctaLabelEn}
                </button>

                {!isExpanded && (
                  <button
                    onClick={() => setExpandedId(guide.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#42145f',
                      fontWeight: 600,
                      fontSize: '0.82rem',
                      cursor: 'pointer',
                    }}
                  >
                    {lang === 'KN' ? 'ಹೈಲೈಟ್ ಮಾಡಿ' : 'Highlight Guide'}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}