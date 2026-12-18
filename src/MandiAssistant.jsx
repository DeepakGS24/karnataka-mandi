import { useEffect, useRef, useState } from 'react';

const PREFS_KEY = 'km_farm_prefs_v1';

const KARNATAKA_DISTRICTS = [
  'Bagalkot', 'Ballari', 'Belagavi', 'Bengaluru', 'Bengaluru Rural',
  'Bidar', 'Chamarajanagar', 'Chikkaballapur', 'Chikkamagaluru', 'Chitradurga',
  'Dakshina Kannada', 'Davanagere', 'Dharwad', 'Gadag', 'Hassan',
  'Haveri', 'Kalaburagi', 'Kodagu', 'Kolar', 'Koppal',
  'Mandya', 'Mysuru', 'Raichur', 'Ramanagara', 'Shivamogga',
  'Tumakuru', 'Udupi', 'Uttara Kannada', 'Vijayapura', 'Yadgir',
];

const CROP_CHIPS = [
  { id: 'Copra', labelEn: 'Copra', labelKn: 'ಕೊಬ್ಬರಿ' },
  { id: 'Coconut', labelEn: 'Coconut', labelKn: 'ತೆಂಗಿನಕಾಯಿ' },
  { id: 'Arecanut', labelEn: 'Arecanut', labelKn: 'ಅಡಿಕೆ' },
  { id: 'Banana', labelEn: 'Banana', labelKn: 'ಬಾಳೆಹಣ್ಣು' },
  { id: 'Tomato', labelEn: 'Tomato', labelKn: 'ಟೊಮೇಟೊ' },
  { id: 'Onion', labelEn: 'Onion', labelKn: 'ಈರುಳ್ಳಿ' },
  { id: 'Potato', labelEn: 'Potato', labelKn: 'ಆಲೂಗಡ್ಡೆ' },
  { id: 'Green Chilli', labelEn: 'Green Chilli', labelKn: 'ಹಸಿ ಮೆಣಸಿನಕಾಯಿ' },
];

const STARTER_PROMPTS = [
  {
    id: 'copra',
    icon: '🥥',
    en: 'What is the latest Copra modal rate across Karnataka markets?',
    kn: 'ಕರ್ನಾಟಕ ಮಾರುಕಟ್ಟೆಗಳಲ್ಲಿ ಇತ್ತೀಚಿನ ಕೊಬ್ಬರಿ ಮಾದರಿ ದರ ಎಷ್ಟು?',
  },
  {
    id: 'arecanut',
    icon: '🏆',
    en: 'Which APMC mandi pays the most for Arecanut right now?',
    kn: 'ಈಗ ಅಡಿಕೆಗೆ ಅತಿ ಹೆಚ್ಚು ದರ ನೀಡುವ APMC ಮಾರುಕಟ್ಟೆ ಯಾವುದು?',
  },
  {
    id: 'schemes',
    icon: '📋',
    en: 'Explain Krishi Bhagya and PMKSY drip irrigation subsidies.',
    kn: 'ಕೃಷಿ ಭಾಗ್ಯ ಮತ್ತು PMKSY ಹನಿ ನೀರಾವರಿ ಸಹಾಯಧನ ವಿವರಿಸಿ.',
  },
  {
    id: 'banana',
    icon: '📈',
    en: 'Show the recent 7-day price trend for Banana.',
    kn: 'ಕಳೆದ 7 ದಿನಗಳ ಬಾಳೆಹಣ್ಣು ದರ ಏರಿಳಿತ ತೋರಿಸಿ.',
  },
];

const PATH_TO_PAGE = {
  '/': 'DASHBOARD',
  '/rates': 'RATES',
  '/markets': 'MARKETS',
  '/trends': 'TRENDS',
  '/schemes': 'SCHEMES',
  '/guides': 'GUIDES',
  '/buy': 'BUY',
  '/farmland': 'FARMLAND',
  '/about': 'ABOUT',
  '/contact': 'CONTACT',
  '/privacy': 'PRIVACY',
  '/disclaimer': 'DISCLAIMER',
  '/assistant': 'ASSISTANT',
};

function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { district: '', crops: [] };
    const parsed = JSON.parse(raw);
    return {
      district: typeof parsed?.district === 'string' ? parsed.district : '',
      crops: Array.isArray(parsed?.crops) ? parsed.crops.slice(0, 6) : [],
    };
  } catch {
    return { district: '', crops: [] };
  }
}

function savePrefs(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Storage unavailable (private browsing)
  }
}

function compressImageFile(file, maxSide = 1024, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, '');
        resolve({
          base64,
          mimeType: 'image/jpeg',
          previewUrl: dataUrl,
        });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// Safe inline markdown (**bold** and https:// links) with no dangerouslySetInnerHTML
function renderInlineTokens(text, keyPrefix) {
  const tokenRegex = /(\*\*[^*]+\*\*|https?:\/\/[^\s)<>]+)/g;
  const parts = String(text || '').split(tokenRegex);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={`${keyPrefix}-b-${i}`}>{part.slice(2, -2)}</strong>;
    }
    if (/^https?:\/\//.test(part)) {
      const cleanUrl = part.replace(/[.,;:]+$/, '');
      const trailing = part.slice(cleanUrl.length);
      return (
        <span key={`${keyPrefix}-u-${i}`}>
          <a
            href={cleanUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: '#42145f', fontWeight: 600, textDecoration: 'underline', wordBreak: 'break-all' }}
          >
            {cleanUrl}
          </a>
          {trailing}
        </span>
      );
    }
    return <span key={`${keyPrefix}-t-${i}`}>{part}</span>;
  });
}

function renderMessageBody(text) {
  const lines = String(text || '').split('\n');
  const blocks = [];
  let bullets = [];

  const flushBullets = (idx) => {
    if (bullets.length > 0) {
      blocks.push(
        <ul key={`ul-${idx}`} style={{ margin: '0.35rem 0 0.5rem', paddingLeft: '1.25rem' }}>
          {bullets.map((item, bi) => (
            <li key={`li-${idx}-${bi}`} style={{ marginBottom: '0.25rem', lineHeight: 1.55 }}>
              {renderInlineTokens(item, `li-${idx}-${bi}`)}
            </li>
          ))}
        </ul>
      );
      bullets = [];
    }
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushBullets(idx);
      return;
    }
    if (/^[-*•]\s+/.test(line)) {
      bullets.push(line.replace(/^[-*•]\s+/, ''));
      return;
    }
    flushBullets(idx);
    blocks.push(
      <p key={`p-${idx}`} style={{ margin: idx === 0 ? 0 : '0.45rem 0 0', lineHeight: 1.58 }}>
        {renderInlineTokens(line, `p-${idx}`)}
      </p>
    );
  });
  flushBullets(lines.length);
  return blocks;
}

export default function MandiAssistant({
  lang = 'EN',
  unit = 'QUINTAL',
  onNavigate,
  onToggleLang,
  onToggleUnit,
}) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [statusNote, setStatusNote] = useState('');
  const [attachedImage, setAttachedImage] = useState(null); // { base64, mimeType, previewUrl, name }
  const [prefs, setPrefs] = useState(() => loadPrefs());
  const [showPrefs, setShowPrefs] = useState(false);

  const fileInputRef = useRef(null);
  const recognitionRef = useRef(null);
  const endRef = useRef(null);
  const langRef = useRef(lang);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  useEffect(() => {
    if (messages.length > 0 || loading) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages.length, loading]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup errors
      }
    };
  }, []);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const navigateInternal = (path) => {
    const pageKey = PATH_TO_PAGE[path];
    if (pageKey && typeof onNavigate === 'function') {
      onNavigate(pageKey);
      return;
    }
    window.location.href = path;
  };

  const toggleCropPref = (cropId) => {
    setPrefs((prev) => {
      const exists = prev.crops.includes(cropId);
      const nextCrops = exists
        ? prev.crops.filter((c) => c !== cropId)
        : prev.crops.length < 6
          ? [...prev.crops, cropId]
          : prev.crops;
      const next = { ...prev, crops: nextCrops };
      savePrefs(next);
      return next;
    });
  };

  const handleDistrictChange = (district) => {
    setPrefs((prev) => {
      const next = { ...prev, district };
      savePrefs(next);
      return next;
    });
  };

  const handleClearChat = () => {
    setMessages([]);
    setStatusNote('');
    setAttachedImage(null);
    setInput('');
  };

  const handleVoiceToggle = () => {
    if (!speechSupported) {
      setStatusNote(
        lang === 'KN'
          ? 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಬೆಂಬಲವಿಲ್ಲ. ದಯವಿಟ್ಟು ಟೈಪ್ ಮಾಡಿ ಕೇಳಿ.'
          : 'Voice dictation is not supported in this browser. Please type your question.'
      );
      return;
    }

    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore stop errors
      }
      setListening(false);
      return;
    }

    setStatusNote('');
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SpeechRec();
    rec.lang = langRef.current === 'KN' ? 'kn-IN' : 'en-IN';
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => setListening(true);
    rec.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setInput(transcript.trim());
    };
    rec.onerror = (event) => {
      setListening(false);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setStatusNote(
          langRef.current === 'KN'
            ? 'ಮೈಕ್ರೊಫೋನ್ ಅನುಮತಿ ನಿರಾಕರಿಸಲಾಗಿದೆ. ಬ್ರೌಸರ್/ಆಪ್ ಸೆಟ್ಟಿಂಗ್‌ನಲ್ಲಿ ಅನುಮತಿಸಿ.'
            : 'Microphone permission was denied. Please allow mic access in browser/app settings.'
        );
      } else if (event.error === 'no-speech') {
        setStatusNote(
          langRef.current === 'KN'
            ? 'ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೊಮ್ಮೆ ಪ್ರಯತ್ನಿಸಿ.'
            : 'No speech detected. Please tap the mic and try again.'
        );
      } else {
        setStatusNote(
          langRef.current === 'KN'
            ? 'ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಲಭ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಟೈಪ್ ಮಾಡಿ.'
            : 'Voice input stopped unexpectedly. You can type your question below.'
        );
      }
    };
    rec.onend = () => setListening(false);

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      setListening(false);
      setStatusNote(
        lang === 'KN'
          ? 'ಮೈಕ್ರೊಫೋನ್ ಆರಂಭಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.'
          : 'Could not start microphone right now.'
      );
    }
  };

  const handleImagePick = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setStatusNote(
        lang === 'KN' ? 'ದಯವಿಟ್ಟು ಚಿತ್ರ (JPEG/PNG/WebP) ಆಯ್ಕೆಮಾಡಿ.' : 'Please choose a valid image file (JPEG, PNG, or WebP).'
      );
      return;
    }
    setStatusNote('');
    try {
      const compressed = await compressImageFile(file);
      setAttachedImage({ ...compressed, name: file.name });
    } catch (err) {
      setStatusNote(err.message || 'Could not process image.');
    }
  };

  const sendMessage = async (overrideText) => {
    const textToSend = (overrideText !== undefined ? overrideText : input).trim();
    const imageToSend = attachedImage;

    if ((!textToSend && !imageToSend) || loading) return;

    if (listening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore stop errors
      }
      setListening(false);
    }

    setStatusNote('');
    if (overrideText === undefined) setInput('');
    setAttachedImage(null);

    const historyForApi = messages.slice(-6).map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      text: m.text,
    }));

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      text:
        textToSend ||
        (lang === 'KN'
          ? 'ಈ ಚಿತ್ರವನ್ನು ಪರಿಶೀಲಿಸಿ (ತಕ್‌ಪಟ್ಟಿ ಅಥವಾ ಬೆಳೆ ಫೋಟೋ).'
          : 'Please check this photo (APMC takpatti slip or crop photo).'),
      imagePreview: imageToSend?.previewUrl || null,
    };

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          lang,
          unit,
          history: historyForApi,
          preferences: prefs.district || prefs.crops.length > 0 ? prefs : null,
          ...(imageToSend
            ? { imageBase64: imageToSend.base64, imageMimeType: imageToSend.mimeType }
            : {}),
        }),
      });

      const data = await res.json().catch(() => ({}));
      const replyText =
        data?.reply ||
        (lang === 'KN'
          ? 'ಕ್ಷಮಿಸಿ, ಈ ಕ್ಷಣದಲ್ಲಿ ಉತ್ತರ ಪಡೆಯಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ.'
          : 'Sorry, could not get a reply right now. Please try again.');

      setMessages((prev) => [
        ...prev,
        {
          id: `m-${Date.now()}`,
          role: 'model',
          text: replyText,
          actions: Array.isArray(data?.actions) ? data.actions : [],
          dataAsOf: data?.dataAsOf || null,
          provider: data?.provider || null,
          isError: !res.ok,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'model',
          text:
            lang === 'KN'
              ? 'ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ. ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿ ಲೈವ್ ದರಗಳು ಲಭ್ಯವಿರುವುದಿಲ್ಲ.'
              : 'Could not reach the assistant server. Please check your mobile data or Wi-Fi connection and try again.',
          actions: [{ type: 'link', label: 'View Live Rates', labelKn: 'ಲೈವ್ ದರಗಳನ್ನು ನೋಡಿ', path: '/rates' }],
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const hasSavedPrefs = Boolean(prefs.district) || prefs.crops.length > 0;

  return (
    <div style={{ maxWidth: 780, margin: '0 auto', paddingBottom: '2.5rem' }}>
      {/* Bharat Vistaar–inspired Top Assistant Shell Card */}
      <div
        className="km-card"
        style={{
          padding: 0,
          overflow: 'hidden',
          border: '1px solid #dfd0ec',
          borderRadius: 16,
          display: 'flex',
          flexDirection: 'column',
          minHeight: '68vh',
          backgroundColor: '#f9f6fc',
        }}
      >
        {/* Inner Header Bar */}
        <div
          style={{
            background: 'linear-gradient(135deg, #280a3b 0%, #42145f 100%)',
            color: '#ffffff',
            padding: '0.85rem 1.1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.6rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                backgroundColor: 'rgba(255,255,255,0.16)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.15rem',
                flexShrink: 0,
              }}
              aria-hidden="true"
            >
              🌾
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '1.02rem', lineHeight: 1.2 }}>
                {lang === 'KN' ? 'ಮಂಡಿ ಸಹಾಯಕ' : 'Mandi Sahayaka'}
              </div>
              <div style={{ fontSize: '0.73rem', color: '#e9d8fd' }}>
                {lang === 'KN'
                  ? 'APMC ದರಗಳು • ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು • ತಕ್‌ಪಟ್ಟಿ'
                  : 'Live APMC Rates • Farm Schemes • Takpatti Check'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            {typeof onToggleLang === 'function' && (
              <button
                type="button"
                onClick={onToggleLang}
                style={{
                  backgroundColor: 'rgba(255,255,255,0.14)',
                  color: '#ffffff',
                  border: '1px solid rgba(255,255,255,0.28)',
                  borderRadius: 999,
                  padding: '0.3rem 0.65rem',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
                aria-label="Toggle Language"
              >
                {lang === 'KN' ? 'EN' : 'ಕನ್ನಡ'}
              </button>
            )}
            {typeof onToggleUnit === 'function' && (
              <button
                type="button"
                onClick={onToggleUnit}
                style={{
                  backgroundColor: 'rgba(255,255,255,0.14)',
                  color: '#ffffff',
                  border: '1px solid rgba(255,255,255,0.28)',
                  borderRadius: 999,
                  padding: '0.3rem 0.65rem',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
                aria-label="Toggle Price Unit"
              >
                {unit === 'KG' ? '₹/Kg' : '₹/Qtl'}
              </button>
            )}
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClearChat}
                style={{
                  backgroundColor: 'transparent',
                  color: '#f3e8ff',
                  border: '1px solid rgba(255,255,255,0.28)',
                  borderRadius: 999,
                  padding: '0.3rem 0.65rem',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {lang === 'KN' ? 'ಹೊಸ ಚಾಟ್' : 'New Chat'}
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Body */}
        <div style={{ flex: 1, padding: '1rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {/* Zero-Login Farm Preferences Banner (replaces "Connect with AgriStack") */}
          <div
            style={{
              background: 'linear-gradient(120deg, #ede9fe 0%, #f5f3ff 65%, #ffffff 100%)',
              border: '1px solid #d8c7eb',
              borderRadius: 14,
              padding: '0.9rem 1rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 190 }}>
                <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#280a3b' }}>
                  {lang === 'KN' ? 'ನನ್ನ ಕೃಷಿ ಆದ್ಯತೆಗಳು (ಲಾಗಿನ್ ಅಗತ್ಯವಿಲ್ಲ)' : 'My Farm Preferences (Zero Login)'}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#4b5563', marginTop: '0.15rem' }}>
                  {hasSavedPrefs
                    ? `${prefs.district || (lang === 'KN' ? 'ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳು' : 'All Districts')}${
                        prefs.crops.length ? ` • ${prefs.crops.join(', ')}` : ''
                      }`
                    : lang === 'KN'
                      ? 'ನಿಮ್ಮ ಜಿಲ್ಲೆ ಮತ್ತು ಪ್ರಮುಖ ಬೆಳೆಗಳನ್ನು ಉಳಿಸಿ. ಆಧಾರ್ ಅಥವಾ ಲಾಗಿನ್ ಬೇಡ.'
                      : 'Save your home district & favorite crops locally on this phone. No Aadhaar or login needed.'}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setShowPrefs((s) => !s)}
                  className="km-primary-btn"
                  style={{ fontSize: '0.78rem', padding: '0.42rem 0.85rem', borderRadius: 999 }}
                >
                  {showPrefs
                    ? lang === 'KN' ? 'ಮುಚ್ಚಿ' : 'Done'
                    : hasSavedPrefs
                      ? lang === 'KN' ? 'ಬದಲಾಯಿಸಿ' : 'Edit Preferences'
                      : lang === 'KN' ? 'ಆದ್ಯತೆ ಸೇರಿಸಿ →' : 'Set My Crops →'}
                </button>
                <button
                  type="button"
                  onClick={() => navigateInternal('/guides')}
                  style={{
                    backgroundColor: '#ffffff',
                    color: '#42145f',
                    border: '1px solid #c4b5fd',
                    borderRadius: 999,
                    padding: '0.42rem 0.8rem',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {lang === 'KN' ? 'FRUITS ID ಮಾರ್ಗದರ್ಶಿ' : 'FRUITS ID Guide'}
                </button>
              </div>
            </div>

            {showPrefs && (
              <div style={{ marginTop: '0.85rem', paddingTop: '0.8rem', borderTop: '1px solid #dfd0ec' }}>
                <div style={{ marginBottom: '0.65rem' }}>
                  <label
                    htmlFor="km-pref-district"
                    style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, color: '#280a3b', marginBottom: '0.28rem' }}
                  >
                    {lang === 'KN' ? 'ನಿಮ್ಮ ಜಿಲ್ಲೆ' : 'Home District'}
                  </label>
                  <select
                    id="km-pref-district"
                    className="km-input"
                    value={prefs.district}
                    onChange={(e) => handleDistrictChange(e.target.value)}
                    style={{ width: '100%', maxWidth: 280, padding: '0.45rem 0.65rem', fontSize: '0.86rem' }}
                  >
                    <option value="">{lang === 'KN' ? '— ಎಲ್ಲಾ ಜಿಲ್ಲೆಗಳು —' : '— All Karnataka Districts —'}</option>
                    {KARNATAKA_DISTRICTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#280a3b', marginBottom: '0.35rem' }}>
                    {lang === 'KN' ? 'ಪ್ರಮುಖ ಬೆಳೆಗಳು (ಗರಿಷ್ಠ 6)' : 'Favorite Crops (up to 6)'}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                    {CROP_CHIPS.map((c) => {
                      const active = prefs.crops.includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => toggleCropPref(c.id)}
                          style={{
                            border: active ? '1px solid #42145f' : '1px solid #d1d5db',
                            backgroundColor: active ? '#42145f' : '#ffffff',
                            color: active ? '#ffffff' : '#374151',
                            borderRadius: 999,
                            padding: '0.28rem 0.7rem',
                            fontSize: '0.76rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          {lang === 'KN' ? c.labelKn : c.labelEn}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Starter Prompt Cards (shown before first message) */}
          {messages.length === 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {STARTER_PROMPTS.map((item) => {
                const promptText = lang === 'KN' ? item.kn : item.en;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => sendMessage(promptText)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.85rem',
                      textAlign: 'left',
                      width: '100%',
                      backgroundColor: '#ffffff',
                      border: '1px solid #e5ddf0',
                      borderRadius: 14,
                      padding: '0.88rem 1rem',
                      cursor: 'pointer',
                      boxShadow: '0 2px 6px rgba(40, 10, 59, 0.04)',
                      color: '#1f2937',
                      fontSize: '0.94rem',
                      fontWeight: 600,
                      lineHeight: 1.4,
                    }}
                  >
                    <span
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: '50%',
                        backgroundColor: '#f3e8ff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.2rem',
                        flexShrink: 0,
                      }}
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>
                    <span>{promptText}</span>
                  </button>
                );
              })}

              <div
                style={{
                  marginTop: '0.25rem',
                  backgroundColor: '#ede9fe',
                  color: '#42145f',
                  padding: '0.5rem 0.85rem',
                  borderRadius: 10,
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  textAlign: 'center',
                }}
              >
                {lang === 'KN'
                  ? 'ಮೈಕ್ರೊಫೋನ್ ಒತ್ತಿ ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡಿ ಅಥವಾ ತಕ್‌ಪಟ್ಟಿ / ಬೆಳೆ ಫೋಟೋ ಕಳುಹಿಸಿ'
                  : 'Tap the microphone to speak, or attach a takpatti / crop photo to check'}
              </div>
            </div>
          )}

          {/* Chat Thread */}
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: isUser ? 'flex-end' : 'flex-start',
                }}
              >
                <div
                  style={{
                    maxWidth: '90%',
                    backgroundColor: isUser ? '#42145f' : msg.isError ? '#fef2f2' : '#ffffff',
                    color: isUser ? '#ffffff' : msg.isError ? '#991b1b' : '#1f2937',
                    border: isUser ? 'none' : msg.isError ? '1px solid #fecaca' : '1px solid #e5ddf0',
                    borderRadius: isUser ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                    padding: '0.78rem 0.95rem',
                    fontSize: '0.92rem',
                    boxShadow: '0 1px 4px rgba(17, 24, 39, 0.05)',
                    overflowWrap: 'anywhere',
                  }}
                >
                  {msg.imagePreview && (
                    <img
                      src={msg.imagePreview}
                      alt={lang === 'KN' ? 'ಅಪ್‌ಲೋಡ್ ಮಾಡಿದ ಚಿತ್ರ' : 'Uploaded attachment'}
                      style={{
                        maxWidth: 220,
                        maxHeight: 200,
                        borderRadius: 10,
                        display: 'block',
                        marginBottom: '0.5rem',
                        objectFit: 'cover',
                        border: '1px solid rgba(255,255,255,0.25)',
                      }}
                    />
                  )}
                  {isUser ? <div style={{ lineHeight: 1.5 }}>{msg.text}</div> : renderMessageBody(msg.text)}
                </div>

                {/* Metadata & Action Chips */}
                {!isUser && (msg.dataAsOf || (msg.actions && msg.actions.length > 0)) && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.4rem', maxWidth: '92%' }}>
                    {msg.dataAsOf && (
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 600,
                          color: '#065f46',
                          backgroundColor: '#d1fae5',
                          padding: '0.24rem 0.58rem',
                          borderRadius: 999,
                        }}
                      >
                        {lang === 'KN' ? `ದತ್ತಾಂಶ ದಿನಾಂಕ: ${msg.dataAsOf}` : `Data as of ${msg.dataAsOf}`}
                        {msg.provider === 'cache' ? (lang === 'KN' ? ' • ಕ್ಯಾಶ್' : ' • Cached') : ''}
                      </span>
                    )}

                    {(msg.actions || []).map((act, ai) => {
                      const label = lang === 'KN' ? act.labelKn || act.label : act.label;
                      if (act.type === 'whatsapp' && act.url) {
                        return (
                          <a
                            key={`act-${ai}`}
                            href={act.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="km-wa-btn"
                            style={{ fontSize: '0.72rem', padding: '0.24rem 0.65rem', textDecoration: 'none', borderRadius: 999 }}
                          >
                            {label}
                          </a>
                        );
                      }
                      if (act.path) {
                        return (
                          <button
                            key={`act-${ai}`}
                            type="button"
                            onClick={() => navigateInternal(act.path)}
                            style={{
                              backgroundColor: '#f3e8ff',
                              color: '#42145f',
                              border: '1px solid #d8b4fe',
                              borderRadius: 999,
                              padding: '0.24rem 0.65rem',
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {label} →
                          </button>
                        );
                      }
                      return null;
                    })}
                  </div>
                )}
              </div>
            );
          })}

          {loading && (
            <div
              style={{
                alignSelf: 'flex-start',
                backgroundColor: '#ffffff',
                border: '1px solid #e5ddf0',
                borderRadius: '16px 16px 16px 4px',
                padding: '0.7rem 0.95rem',
                fontSize: '0.86rem',
                color: '#42145f',
                fontWeight: 600,
              }}
            >
              {lang === 'KN'
                ? 'APMC ದರಗಳು ಮತ್ತು ಯೋಜನೆಗಳನ್ನು ಪರಿಶೀಲಿಸಲಾಗುತ್ತಿದೆ…'
                : 'Checking live APMC data & schemes…'}
            </div>
          )}

          <div ref={endRef} />
        </div>

        {/* Sticky Bottom Composer */}
        <div
          style={{
            borderTop: '1px solid #e5ddf0',
            backgroundColor: '#ffffff',
            padding: '0.7rem 0.85rem 0.75rem',
          }}
        >
          {statusNote && (
            <div
              style={{
                fontSize: '0.76rem',
                color: '#9a3412',
                backgroundColor: '#fff7ed',
                border: '1px solid #fed7aa',
                borderRadius: 8,
                padding: '0.35rem 0.65rem',
                marginBottom: '0.5rem',
              }}
            >
              {statusNote}
            </div>
          )}

          {attachedImage && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.55rem',
                backgroundColor: '#f6f1fa',
                border: '1px solid #dfd0ec',
                borderRadius: 10,
                padding: '0.3rem 0.55rem 0.3rem 0.3rem',
                marginBottom: '0.5rem',
              }}
            >
              <img
                src={attachedImage.previewUrl}
                alt="Preview"
                style={{ width: 38, height: 38, borderRadius: 6, objectFit: 'cover' }}
              />
              <span style={{ fontSize: '0.76rem', color: '#374151', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {attachedImage.name || 'Photo'}
              </span>
              <button
                type="button"
                onClick={() => setAttachedImage(null)}
                style={{
                  border: 'none',
                  background: '#dfd0ec',
                  color: '#280a3b',
                  borderRadius: '50%',
                  width: 22,
                  height: 22,
                  fontWeight: 700,
                  cursor: 'pointer',
                  lineHeight: 1,
                }}
                aria-label="Remove image"
              >
                ×
              </button>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            {/* Mic Button */}
            <button
              type="button"
              onClick={handleVoiceToggle}
              disabled={loading}
              title={lang === 'KN' ? 'ಧ್ವನಿಯ ಮೂಲಕ ಕೇಳಿ' : 'Ask with voice'}
              aria-label={listening ? 'Stop listening' : 'Start voice input'}
              style={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                border: 'none',
                backgroundColor: listening ? '#dc2626' : '#42145f',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
                boxShadow: listening ? '0 0 0 4px rgba(220,38,38,0.22)' : '0 2px 6px rgba(66,20,95,0.25)',
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="9" y="2" width="6" height="12" rx="3" />
                <path d="M5 10a7 7 0 0 0 14 0" />
                <line x1="12" y1="17" x2="12" y2="21" />
                <line x1="8" y1="21" x2="16" y2="21" />
              </svg>
            </button>

            {/* Input + Camera Wrapper */}
            <div
              style={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                border: '1.5px solid #cbd5e1',
                borderRadius: 12,
                padding: '0.15rem 0.4rem 0.15rem 0.7rem',
                backgroundColor: '#ffffff',
                minWidth: 0,
              }}
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                maxLength={800}
                placeholder={
                  listening
                    ? lang === 'KN' ? 'ಕೇಳಿಸಿಕೊಳ್ಳಲಾಗುತ್ತಿದೆ… ಮಾತನಾಡಿ' : 'Listening… speak now'
                    : lang === 'KN' ? 'ನಿಮ್ಮ ಪ್ರಶ್ನೆಯನ್ನು ಕೇಳಿ…' : 'Ask your question…'
                }
                disabled={loading}
                style={{
                  flex: 1,
                  border: 'none',
                  outline: 'none',
                  fontSize: '0.93rem',
                  padding: '0.52rem 0.25rem',
                  color: '#111827',
                  backgroundColor: 'transparent',
                  minWidth: 0,
                }}
              />

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImagePick}
                style={{ display: 'none' }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={loading}
                title={lang === 'KN' ? 'ತಕ್‌ಪಟ್ಟಿ ಅಥವಾ ಬೆಳೆ ಫೋಟೋ ಸೇರಿಸಿ' : 'Attach takpatti or crop photo'}
                aria-label="Attach photo"
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: '#b45309',
                  padding: '0.4rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                  <circle cx="12" cy="13" r="4" />
                </svg>
              </button>
            </div>

            {/* Send Button */}
            <button
              type="button"
              onClick={() => sendMessage()}
              disabled={loading || (!input.trim() && !attachedImage)}
              aria-label="Send message"
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                border: 'none',
                backgroundColor: loading || (!input.trim() && !attachedImage) ? '#d1d5db' : '#42145f',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: loading || (!input.trim() && !attachedImage) ? 'not-allowed' : 'pointer',
                flexShrink: 0,
              }}
            >
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="22" y1="2" x2="11" y2="13" />
                <polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </div>

          <div style={{ marginTop: '0.5rem', textAlign: 'center', fontSize: '0.7rem', color: '#6b7280', lineHeight: 1.4 }}>
            {lang === 'KN'
              ? 'AI ರಚಿಸಿದ ಮಾಹಿತಿ. ವ್ಯಾಪಾರಕ್ಕೂ ಮುನ್ನ ಸ್ಥಳೀಯ APMC ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಪರಿಶೀಲಿಸಿ. ಆಧಾರ್, OTP ಅಥವಾ ಬ್ಯಾಂಕ್ ವಿವರಗಳನ್ನು ಹಂಚಿಕೊಳ್ಳಬೇಡಿ.'
              : 'AI-generated content. Please verify locally at your APMC yard before trading. Do not enter Aadhaar, OTP, or bank details.'}
          </div>
        </div>
      </div>
    </div>
  );
}