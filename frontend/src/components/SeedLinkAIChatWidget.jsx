import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  clearAIChatHistory,
  getAIChatHistory,
  sendAIChatMessage,
} from '../services/api';
import { FARMER_VISUALS } from '../utils/farmerVisuals';
import { formatPrice } from '../utils/productHelpers';
import {
  isSpeechRecognitionSupported,
  startVoiceRecognition,
} from '../utils/speechRecognition';
import {
  getActiveSpeechId,
  isSpeechSupported,
  speakMessage,
  stopTeluguSpeech,
  subscribeSpeechState,
} from '../utils/teluguSpeech';

const SUGGESTED_QUESTIONS = [
  {
    text: 'నాకు ఏ విత్తనాలు కావాలి?',
    sub: 'Which seeds do I need?',
  },
  {
    text: 'నాకు మంచి ఎరువు సూచించండి.',
    sub: 'Recommend a good fertilizer',
  },
  {
    text: 'నా ఆర్డర్ ఎక్కడ ఉంది?',
    sub: 'Where is my order?',
  },
  {
    text: 'నా బడ్జెట్ ₹1000. మంచి విత్తనాలు చూపించండి.',
    sub: 'Seeds under ₹1000 budget',
  },
  {
    text: 'How can I track my order?',
    sub: 'డెలివరీ ట్రాకింగ్ ఎలా చూడాలి?',
  },
  {
    text: 'Which seeds are suitable for my crop?',
    sub: 'నా పంటకు సరైన విత్తనాలు ఏవి?',
  },
];

const LANGUAGE_OPTIONS = [
  { key: 'auto', label: 'ఆటో • Auto' },
  { key: 'te', label: 'తెలుగు • Telugu' },
  { key: 'en', label: 'English' },
];

/**
 * Farmer-friendly AI Assistant chat interface with Telugu/English/Roman-Telugu support,
 * voice input (Web Speech API), voice output, live MongoDB product recommendations,
 * and authenticated order/delivery status lookup.
 */
function SeedLinkAIChatWidget({
  compact = false,
  onClose = null,
}) {
  const [messages, setMessages] = useState([]);
  const [conversationId, setConversationId] = useState('');
  const [language, setLanguage] = useState('auto');
  const [inputText, setInputText] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [micListening, setMicListening] = useState(false);
  const [micError, setMicError] = useState('');
  const [activeSpeechId, setActiveSpeechId] = useState(() => getActiveSpeechId());

  const recognitionRef = useRef(null);
  const scrollAnchorRef = useRef(null);
  const ttsSupported = isSpeechSupported();
  const micSupported = isSpeechRecognitionSupported();

  useEffect(() => {
    return subscribeSpeechState(setActiveSpeechId);
  }, []);

  useEffect(() => {
    let active = true;
    const loadHistory = async () => {
      setLoadingHistory(true);
      try {
        const res = await getAIChatHistory();
        if (!active) return;
        setConversationId(res.conversationId || '');
        setLanguage(res.language || 'auto');
        setMessages(res.messages || []);
      } catch {
        // Keep chat usable even if initial history load had a transient issue
      } finally {
        if (active) setLoadingHistory(false);
      }
    };
    loadHistory();
    return () => {
      active = false;
      recognitionRef.current?.abort?.();
    };
  }, []);

  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  const handleSend = async (overrideText = null) => {
    const text = (overrideText ?? inputText).trim();
    if (!text || sending) return;

    setErrorMsg('');
    setMicError('');
    if (!overrideText) {
      setInputText('');
    }

    const optimisticUserMsg = {
      _id: `temp-u-${Date.now()}`,
      role: 'user',
      content: text,
      language,
    };
    setMessages((prev) => [...prev, optimisticUserMsg]);
    setSending(true);

    try {
      const res = await sendAIChatMessage({
        message: text,
        language,
        conversationId,
      });
      setConversationId(res.conversationId || conversationId);
      setMessages((prev) => [
        ...prev.filter((m) => m._id !== optimisticUserMsg._id),
        { ...optimisticUserMsg, _id: `u-${Date.now()}` },
        res.message,
      ]);
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m._id !== optimisticUserMsg._id));
      if (!overrideText) {
        setInputText(text);
      }
      setErrorMsg(
        err.message ||
          'క్షమించండి, ప్రస్తుతం AI అందుబాటులో లేదు. • SeedLink AI could not respond right now.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleClearChat = async () => {
    stopTeluguSpeech();
    setErrorMsg('');
    setMicError('');
    try {
      await clearAIChatHistory(conversationId);
      setMessages([]);
      setConversationId('');
    } catch (err) {
      setErrorMsg(err.message || 'Unable to clear chat history.');
    }
  };

  const handleVoiceInput = () => {
    setMicError('');
    if (micListening) {
      recognitionRef.current?.stop?.();
      setMicListening(false);
      return;
    }

    const recognitionLang = language === 'en' ? 'en-IN' : 'te-IN';
    setMicListening(true);
    recognitionRef.current = startVoiceRecognition({
      lang: recognitionLang,
      onResult: (transcript) => {
        setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      },
      onError: (msg) => {
        setMicError(msg);
        setMicListening(false);
      },
      onEnd: () => {
        setMicListening(false);
      },
    });

    if (!recognitionRef.current) {
      setMicListening(false);
    }
  };

  return (
    <div
      className={`flex flex-col overflow-hidden rounded-2xl border-2 border-green-200 bg-white shadow-sm ${
        compact ? 'h-[78vh] max-h-[680px] w-full' : 'min-h-[640px] w-full'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-green-100 bg-green-700 px-4 py-3 text-white">
        <div className="flex items-center gap-3">
          <img
            src={FARMER_VISUALS.helpSupport.src}
            alt="SeedLink AI Farmer Assistant"
            className="h-11 w-14 shrink-0 rounded-xl border-2 border-white/80 object-cover"
          />
          <div>
            <h2 className="text-base font-extrabold leading-tight sm:text-lg">
              సీడ్ లింక్ AI సహాయకుడు • SeedLink AI
            </h2>
            <p className="text-[11px] font-semibold text-green-100">
              విత్తనాలు, ఎరువులు &amp; ఆర్డర్ సహాయం • తెలుగు / English / Roman Telugu
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {ttsSupported && activeSpeechId && (
            <button
              type="button"
              onClick={stopTeluguSpeech}
              className="min-h-[38px] rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer"
            >
              మాట ఆపండి • Stop Voice
            </button>
          )}
          <button
            type="button"
            onClick={handleClearChat}
            disabled={sending || messages.length === 0}
            className="min-h-[38px] rounded-xl border border-white/50 bg-green-800 px-3 py-1.5 text-xs font-bold text-white hover:bg-green-900 disabled:opacity-50 cursor-pointer"
          >
            క్లియర్ • Clear Chat
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close SeedLink AI chat"
              className="min-h-[38px] rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-green-900 hover:bg-green-50 cursor-pointer"
            >
              మూయండి • Close
            </button>
          )}
        </div>
      </div>

      {/* Language Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-green-100 bg-green-50/70 px-4 py-2">
        <span className="text-xs font-extrabold text-green-950">
          భాష • Language:
        </span>
        <div className="flex flex-wrap gap-1.5">
          {LANGUAGE_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setLanguage(opt.key)}
              className={`min-h-[34px] rounded-xl px-3 py-1 text-xs font-bold transition cursor-pointer ${
                language === opt.key
                  ? 'bg-green-700 text-white shadow-xs'
                  : 'border border-green-200 bg-white text-green-900 hover:bg-green-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/80 p-4">
        {loadingHistory ? (
          <div className="rounded-2xl border border-green-100 bg-white p-6 text-center text-sm font-bold text-slate-600">
            చాట్ వివరాలు లోడ్ అవుతున్నాయి... Loading SeedLink AI...
          </div>
        ) : messages.length === 0 ? (
          <div className="space-y-4">
            <div className="rounded-2xl border-2 border-green-200 bg-white p-4 shadow-xs">
              <p className="text-base font-extrabold text-green-950">
                నమస్కారం! నేను సీడ్ లింక్ AI సహాయకుడిని.
              </p>
              <p className="mt-1 text-sm font-medium text-slate-700">
                విత్తనాలు, ఎరువులు, మీ బడ్జెట్, పంట సీజన్లు, లేదా మీ ఆర్డర్ ఎక్కడుందో తెలుగులో, ఇంగ్లీష్ లో లేదా రోమన్ తెలుగులో అడగండి.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Ask me in Telugu, English, or Roman Telugu about verified SeedLink products, crops, orders, and deliveries.
              </p>
            </div>

            <div>
              <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-green-900">
                నమూనా ప్రశ్నలు • Tap a Question
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q.text}
                    type="button"
                    disabled={sending}
                    onClick={() => handleSend(q.text)}
                    className="flex min-h-[56px] flex-col items-start justify-center rounded-2xl border-2 border-green-200 bg-white px-4 py-2.5 text-left transition hover:border-green-600 hover:bg-green-50 cursor-pointer"
                  >
                    <span className="text-sm font-extrabold text-slate-900">
                      {q.text}
                    </span>
                    <span className="text-[11px] font-semibold text-green-800">
                      {q.sub}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              const speechId = `ai-msg-${msg._id || idx}`;
              const isSpeaking = activeSpeechId === speechId;

              return (
                <div
                  key={msg._id || idx}
                  className={`flex flex-col ${
                    isUser ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm sm:max-w-[85%] sm:text-base ${
                      isUser
                        ? 'bg-green-700 font-semibold text-white shadow-xs'
                        : 'border-2 border-green-200 bg-white text-slate-900 shadow-xs'
                    }`}
                  >
                    {!isUser && (
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                        <span className="text-xs font-extrabold text-green-800">
                          SeedLink AI
                        </span>
                        {ttsSupported && (
                          <button
                            type="button"
                            onClick={() =>
                              speakMessage(
                                speechId,
                                msg.content,
                                msg.language === 'en' ? 'en' : 'auto'
                              )
                            }
                            className={`min-h-[34px] rounded-xl px-3 py-1 text-xs font-extrabold transition cursor-pointer ${
                              isSpeaking
                                ? 'bg-amber-400 text-slate-950'
                                : 'border border-green-700 bg-green-50 text-green-900 hover:bg-green-100'
                            }`}
                          >
                            {isSpeaking ? 'ఆపండి • Stop' : 'వినండి • Listen'}
                          </button>
                        )}
                      </div>
                    )}

                    <p className="whitespace-pre-line leading-relaxed">
                      {msg.content}
                    </p>

                    {/* Verified Product Cards from MongoDB */}
                    {!isUser && msg.recommendedProducts?.length > 0 && (
                      <div className="mt-3 space-y-2.5 border-t border-slate-100 pt-3">
                        <p className="text-xs font-extrabold uppercase tracking-wider text-green-800">
                          సీడ్ లింక్ ఆమోదించిన సరుకులు • Verified SeedLink Products
                        </p>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {msg.recommendedProducts.map((prod) => {
                            const fallbackVisual =
                              prod.category === 'Seeds'
                                ? FARMER_VISUALS.buySeeds
                                : FARMER_VISUALS.buyFertilizers;

                            return (
                              <div
                                key={prod.productId}
                                className="flex flex-col justify-between overflow-hidden rounded-xl border border-green-200 bg-green-50/40 p-3 text-xs"
                              >
                                <div className="flex gap-2.5">
                                  <img
                                    src={prod.image || fallbackVisual.src}
                                    alt={prod.name}
                                    className="h-16 w-16 shrink-0 rounded-lg border border-green-100 object-cover"
                                  />
                                  <div className="min-w-0">
                                    <p className="line-clamp-2 text-sm font-extrabold text-slate-900">
                                      {prod.name}
                                    </p>
                                    <p className="mt-0.5 font-semibold text-slate-600">
                                      {prod.supplierName}
                                    </p>
                                    <p className="mt-1 text-sm font-extrabold text-green-900">
                                      {formatPrice(prod.effectivePrice)} /{' '}
                                      {prod.packageSize} {prod.unit}
                                    </p>
                                    <span
                                      className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                        prod.inStock
                                          ? 'bg-green-100 text-green-900'
                                          : 'bg-red-100 text-red-800'
                                      }`}
                                    >
                                      {prod.inStock
                                        ? `అందుబాటులో ఉంది (${prod.stockQuantity})`
                                        : 'స్టాక్ లేదు • Out of Stock'}
                                    </span>
                                  </div>
                                </div>

                                <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                                  <Link
                                    to={`/farmer/products/${prod.productId}`}
                                    onClick={() => onClose?.()}
                                    className="flex min-h-[38px] items-center justify-center rounded-lg bg-green-700 px-2 py-1.5 text-center text-[11px] font-extrabold text-white hover:bg-green-800"
                                  >
                                    చూడండి • View
                                  </Link>
                                  <Link
                                    to={`/farmer/compare?productId=${prod.productId}`}
                                    onClick={() => onClose?.()}
                                    className="flex min-h-[38px] items-center justify-center rounded-lg border border-green-700 bg-white px-2 py-1.5 text-center text-[11px] font-extrabold text-green-900 hover:bg-green-50"
                                  >
                                    పోల్చండి • Compare
                                  </Link>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Authenticated Order & Delivery Cards */}
                    {!isUser && msg.relatedOrders?.length > 0 && (
                      <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                        <p className="text-xs font-extrabold uppercase tracking-wider text-sky-900">
                          మీ ఆర్డర్లు &amp; డెలివరీ • Your Orders
                        </p>
                        {msg.relatedOrders.map((ord) => (
                          <div
                            key={ord.orderId}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50/50 p-3 text-xs"
                          >
                            <div>
                              <p className="text-sm font-extrabold text-slate-900">
                                {ord.orderNumber}
                              </p>
                              <p className="text-slate-700">
                                మొత్తం: <strong>{formatPrice(ord.orderTotal)}</strong>{' '}
                                &bull; స్థితి: <strong>{ord.status}</strong> &bull; డెలివరీ:{' '}
                                <strong>{ord.deliveryStatus}</strong>
                              </p>
                              {ord.trackingNumber && (
                                <p className="text-[11px] text-slate-600">
                                  Tracking: <strong>{ord.trackingNumber}</strong>
                                </p>
                              )}
                            </div>
                            <div className="flex gap-1.5">
                              <Link
                                to={`/farmer/orders/${ord.orderId}/delivery`}
                                onClick={() => onClose?.()}
                                className="inline-flex min-h-[36px] items-center rounded-lg bg-green-700 px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-green-800"
                              >
                                ట్రాక్ • Track
                              </Link>
                              <Link
                                to={`/farmer/orders/${ord.orderId}`}
                                onClick={() => onClose?.()}
                                className="inline-flex min-h-[36px] items-center rounded-lg border border-green-700 bg-white px-3 py-1.5 text-[11px] font-extrabold text-green-900 hover:bg-green-50"
                              >
                                వివరాలు • Details
                              </Link>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {messages.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2">
                {SUGGESTED_QUESTIONS.slice(0, 3).map((q) => (
                  <button
                    key={q.text}
                    type="button"
                    disabled={sending}
                    onClick={() => handleSend(q.text)}
                    className="rounded-full border border-green-300 bg-white px-3 py-1.5 text-xs font-bold text-green-900 hover:bg-green-50 cursor-pointer"
                  >
                    {q.text}
                  </button>
                ))}
              </div>
            )}
          </>
        )}

        {sending && (
          <div className="flex items-start">
            <div className="flex items-center gap-2.5 rounded-2xl border-2 border-green-200 bg-white px-4 py-3 text-sm font-bold text-green-900">
              <span className="inline-flex gap-1" aria-hidden="true">
                <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-green-700" />
                <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-green-700 [animation-delay:0.15s]" />
                <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-green-700 [animation-delay:0.3s]" />
              </span>
              <span>సీడ్ లింక్ AI ఆలోచిస్తోంది... Thinking...</span>
            </div>
          </div>
        )}

        <div ref={scrollAnchorRef} />
      </div>

      {/* Error & Microphone Feedback */}
      {(errorMsg || micError) && (
        <div className="space-y-1 border-t border-red-200 bg-red-50 px-4 py-2.5 text-xs font-bold text-red-900">
          {errorMsg && <p>{errorMsg}</p>}
          {micError && <p>{micError}</p>}
        </div>
      )}

      {/* Input & Voice Controls */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="border-t-2 border-green-100 bg-white p-3"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex flex-1 items-center gap-2">
            <button
              type="button"
              onClick={handleVoiceInput}
              disabled={!micSupported && !micListening}
              title={
                micSupported
                  ? 'మాట్లాడి అడగండి • Speak your question'
                  : 'Voice recognition not supported in this browser'
              }
              className={`min-h-[48px] shrink-0 rounded-xl px-3.5 py-2 text-xs font-extrabold transition cursor-pointer ${
                micListening
                  ? 'animate-pulse border-2 border-red-600 bg-red-600 text-white'
                  : 'border-2 border-green-700 bg-green-50 text-green-950 hover:bg-green-100 disabled:opacity-50'
              }`}
            >
              {micListening
                ? 'వినబడుతోంది... Stop'
                : 'మైక్ • Mic'}
            </button>

            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="తెలుగులో, ఇంగ్లీష్ లో లేదా 'naku seeds kavali' అని అడగండి..."
              maxLength={1000}
              aria-label="Ask SeedLink AI"
              className="min-h-[48px] w-full rounded-xl border-2 border-slate-200 bg-slate-50 px-3.5 py-2 text-sm font-medium text-slate-900 focus:border-green-700 focus:bg-white focus:outline-none sm:text-base"
            />
          </div>

          <button
            type="submit"
            disabled={sending || !inputText.trim()}
            className="min-h-[48px] shrink-0 rounded-xl bg-green-700 px-5 py-2.5 text-sm font-extrabold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            పంపండి • Send
          </button>
        </div>

        <p className="mt-1.5 text-[11px] font-medium text-slate-500">
          సూచన: వ్యవసాయ మందులు లేదా పంట రోగాల కోసం తప్పకుండా స్థానిక వ్యవసాయ నిపుణుడిని సంప్రదించండి. • Consult a local agri-expert for pesticide dosages.
        </p>
      </form>
    </div>
  );
}

export default SeedLinkAIChatWidget;
