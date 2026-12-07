import { Link } from 'react-router-dom';
import FarmerLayout from '../components/FarmerLayout';
import TeluguVoiceButton, {
  PageVoiceBanner,
} from '../components/TeluguVoiceButton';
import { FARMER_VISUALS } from '../utils/farmerVisuals';

const HELP_GUIDES = [
  {
    id: 'help-buy',
    visual: FARMER_VISUALS.buyProducts,
    titleTe: '1. విత్తనాలు మరియు ఎరువులు ఎలా కొనాలి?',
    titleEn: '1. How to Buy Seeds & Fertilizers',
    descTe:
      'ముందుగా విత్తనాలు లేదా ఎరువులు ఎంచుకోండి. ఆ తర్వాత "సంచిలో వేయండి (Add to Cart)" బటన్ నొక్కండి.',
    descEn:
      'Tap Seeds or Fertilizers, pick your item, and tap the big green "Add to Cart" button.',
    voiceText:
      'విత్తనాలు లేదా ఎరువులు కొనడానికి, ముందుగా విత్తనాలు లేదా ఎరువులు బటన్ నొక్కండి. మీకు కావలసిన సరుకు ఎంచుకొని, సంచిలో వేయండి బటన్ నొక్కండి.',
    to: '/farmer/products',
    ctaTe: 'సరుకులు చూడండి',
    ctaEn: 'Browse Products',
  },
  {
    id: 'help-cart-pay',
    visual: FARMER_VISUALS.payments,
    titleTe: '2. ఆర్డర్ మరియు చెల్లింపు ఎలా చేయాలి?',
    titleEn: '2. How to Place Order & Pay',
    descTe:
      'కొనుగోలు సంచి (Cart) లోకి వెళ్ళి మీ చిరునామా రాయండి. మీరు ఆన్‌లైన్ లో లేదా సరుకు వచ్చిన తర్వాత నగదు ఇవ్వవచ్చు.',
    descEn:
      'Open your Cart, enter your delivery address, and choose Cash on Delivery or Online Razorpay payment.',
    voiceText:
      'కొనుగోలు సంచిలోకి వెళ్ళి మీ ఇంటి చిరునామా ఇవ్వండి. మీరు ఆన్‌లైన్ లో చెల్లించవచ్చు లేదా సరుకు ఇంటికి వచ్చిన తర్వాత డబ్బు ఇవ్వవచ్చు.',
    to: '/farmer/cart',
    ctaTe: 'కొనుగోలు సంచి తెరవండి',
    ctaEn: 'Open Cart',
  },
  {
    id: 'help-delivery',
    visual: FARMER_VISUALS.deliveryTracking,
    titleTe: '3. సరుకు ఎక్కడుందో ఎలా చూడాలి?',
    titleEn: '3. How to Track Your Delivery',
    descTe:
      '"నా ఆర్డర్లు" లేదా "డెలివరీ ట్రాకింగ్" లోకి వెళ్ళి మీ సరుకు ఎక్కడుందో చూడవచ్చు. సరుకు అందిన తర్వాత "సరుకు అందింది" నొక్కండి.',
    descEn:
      'Open Delivery Tracking to see live delivery steps, driver phone number, and confirm when your order arrives.',
    voiceText:
      'మీ ఆర్డర్ ఎక్కడికి వచ్చిందో చూడటానికి డెలివరీ ట్రాకింగ్ పేజీ తెరవండి. సరుకు మీ చేతికి అందిన తర్వాత సరుకు అందింది బటన్ నొక్కండి.',
    to: '/farmer/deliveries',
    ctaTe: 'డెలివరీ చూడండి',
    ctaEn: 'Track Delivery',
  },
  {
    id: 'help-invoice',
    visual: FARMER_VISUALS.invoices,
    titleTe: '4. బిల్లు (Invoice) ఎలా పొందాలి?',
    titleEn: '4. How to Download Your Bill',
    descTe:
      'ప్రతి ఆర్డర్ కు బిల్లు ఉంటుంది. "బిల్లులు" పేజీలో "PDF డౌన్‌లోడ్" నొక్కండి.',
    descEn:
      'Open Invoices anytime to view or download a PDF bill for every supplier order.',
    voiceText:
      'మీ ప్రతి ఆర్డర్ కు బిల్లు ఉంటుంది. బిల్లులు పేజీలోకి వెళ్ళి మీ బిల్లును పిడిఎఫ్ గా డౌన్‌లోడ్ చేసుకోవచ్చు.',
    to: '/farmer/invoices',
    ctaTe: 'బిల్లులు చూడండి',
    ctaEn: 'View Invoices',
  },
  {
    id: 'help-orders',
    visual: FARMER_VISUALS.myOrders,
    titleTe: '5. ఆర్డర్ రద్దు (Cancel) చేయవచ్చా?',
    titleEn: '5. Can I Cancel an Order?',
    descTe:
      'వ్యాపారి ఇంకా అంగీకరించని (Pending) ఆర్డర్లను మాత్రమే "నా ఆర్డర్లు" లో రద్దు చేయవచ్చు.',
    descEn:
      'You can cancel an order inside My Orders while it is still Pending before the supplier accepts it.',
    voiceText:
      'వ్యాపారి ఇంకా అంగీకరించకముందే, పెండింగ్ లో ఉన్న ఆర్డర్ ను మీరు నా ఆర్డర్లు పేజీలో రద్దు చేసుకోవచ్చు.',
    to: '/farmer/orders',
    ctaTe: 'నా ఆర్డర్లు చూడండి',
    ctaEn: 'My Orders',
  },
  {
    id: 'help-sell',
    visual: FARMER_VISUALS.sellProducts,
    titleTe: '6. మీరు విత్తనాలు / ఎరువులు అమ్మాలనుకుంటున్నారా?',
    titleEn: '6. Want to Sell Products on SeedLink?',
    descTe:
      'మీరు లైసెన్స్ పొందిన వ్యాపారి అయితే, సప్లయర్ ఖాతా ద్వారా మీ విత్తనాలు మరియు ఎరువులు అమ్మవచ్చు.',
    descEn:
      'Licensed agricultural sellers can register a Supplier account to list verified seeds and fertilizers.',
    voiceText:
      'మీరు లైసెన్స్ ఉన్న వ్యాపారి అయితే, సప్లయర్ ఖాతా ద్వారా సీడ్ లింక్ లో విత్తనాలు మరియు ఎరువులు అమ్మవచ్చు.',
    to: '/register/supplier',
    ctaTe: 'వ్యాపారి ఖాతా తెరవండి',
    ctaEn: 'Seller Registration',
  },
];

/**
 * Farmer Help & Customer Support Page (/farmer/help) with realistic photos and Telugu voice guides.
 */
function FarmerHelpPage() {
  return (
    <FarmerLayout>
      <div className="space-y-6">
        <PageVoiceBanner
          speechId="help-page-intro"
          titleTe="సహాయం మరియు కస్టమర్ మద్దతు — మీకు ఏ సహాయం కావాలి?"
          titleEn="Help & Customer Support — Tap Listen for Telugu Guide"
          voiceText="సీడ్ లింక్ సహాయ కేంద్రానికి స్వాగతం. ఇక్కడ విత్తనాలు కొనడం, డబ్బు చెల్లించడం, డెలివరీ చూడటం, మరియు బిల్లు డౌన్‌లోడ్ చేయడం గురించి సులభంగా తెలుగులో వినవచ్చు."
        />

        {/* Support Contact Card */}
        <section className="rounded-2xl border-2 border-green-200 bg-white p-6 shadow-xs">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-4">
              <img
                src={FARMER_VISUALS.helpSupport.src}
                alt={FARMER_VISUALS.helpSupport.alt}
                className="h-16 w-24 shrink-0 rounded-2xl border border-green-200 object-cover"
              />
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900">
                  సహాయం &amp; మద్దతు (Help &amp; Support)
                </h1>
                <p className="mt-1 text-sm font-medium text-slate-600">
                  అర్థం కాకపోతే కింద ఉన్న వినండి బటన్ నొక్కి తెలుగులో వినండి.
                </p>
                <p className="text-xs text-slate-500">
                  Tap any voice button below to hear step-by-step help in Telugu.
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-green-200 bg-green-50 p-4 text-sm">
              <p className="font-bold text-green-900">
                రైతు సహాయ కేంద్రం (Farmer Support)
              </p>
              <p className="mt-1 font-extrabold text-green-800">
                support@seedlink.in
              </p>
              <p className="text-xs text-green-700">
                Mon–Sat • 8:00 AM – 7:00 PM
              </p>
            </div>
          </div>
        </section>

        {/* Visual Help Cards with Photos & Voice Buttons */}
        <section className="grid gap-4 md:grid-cols-2">
          {HELP_GUIDES.map((guide) => (
            <article
              key={guide.id}
              className="flex flex-col justify-between gap-4 overflow-hidden rounded-2xl border border-green-100 bg-white p-5 shadow-xs"
            >
              <div className="space-y-3">
                <div className="flex items-start gap-3.5">
                  <img
                    src={guide.visual.src}
                    alt={guide.visual.alt}
                    className="h-16 w-24 shrink-0 rounded-xl border border-green-200 object-cover"
                  />
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900">
                      {guide.titleTe}
                    </h2>
                    <p className="text-xs font-bold text-green-700">
                      {guide.titleEn}
                    </p>
                  </div>
                </div>

                <p className="text-sm font-medium leading-relaxed text-slate-800">
                  {guide.descTe}
                </p>
                <p className="text-xs text-slate-500">{guide.descEn}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-3">
                <TeluguVoiceButton
                  speechId={guide.id}
                  text={guide.voiceText}
                  compact
                  label="వినండి • Listen"
                />

                <Link
                  to={guide.to}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-green-700 px-4 py-2 text-xs font-bold text-white hover:bg-green-800"
                >
                  {guide.ctaTe} • {guide.ctaEn}
                </Link>
              </div>
            </article>
          ))}
        </section>

        {/* Quick Cart Shortcut */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-200 bg-green-50 p-5">
          <div className="flex items-center gap-3.5">
            <img
              src={FARMER_VISUALS.myCart.src}
              alt={FARMER_VISUALS.myCart.alt}
              className="h-12 w-16 shrink-0 rounded-xl border border-green-200 object-cover"
            />
            <div>
              <p className="text-sm font-extrabold text-green-950">
                మీ సంచిలో ఉన్న సరుకులు చూడాలనుకుంటున్నారా?
              </p>
              <p className="text-xs text-green-800">
                Ready to review items in your shopping cart?
              </p>
            </div>
          </div>
          <Link
            to="/farmer/cart"
            className="inline-flex min-h-[48px] items-center rounded-xl bg-green-700 px-5 py-3 text-sm font-bold text-white hover:bg-green-800"
          >
            సంచి తెరవండి • Open Cart
          </Link>
        </section>
      </div>
    </FarmerLayout>
  );
}

export default FarmerHelpPage;
