import FarmerLayout from '../components/FarmerLayout';
import SeedLinkAIChatWidget from '../components/SeedLinkAIChatWidget';
import { PageVoiceBanner } from '../components/TeluguVoiceButton';

/**
 * Full-page SeedLink AI Assistant (/farmer/ai) supporting Telugu, English,
 * Roman Telugu, voice input/output, verified product recommendations, and order tracking.
 */
function FarmerAIPage() {
  return (
    <FarmerLayout>
      <div className="space-y-5">
        <PageVoiceBanner
          speechId="ai-page-guide"
          titleTe="సీడ్ లింక్ AI తో మాట్లాడి లేదా టైప్ చేసి సహాయం పొందండి"
          titleEn="Ask SeedLink AI in Telugu, English, or Roman Telugu"
          voiceText="ఇది సీడ్ లింక్ AI సహాయకుడు. ఇక్కడ మీరు విత్తనాలు, ఎరువులు, మీ బడ్జెట్, మరియు మీ ఆర్డర్ ఎక్కడుందో తెలుగులో లేదా ఇంగ్లీష్ లో అడగవచ్చు. మైక్ బటన్ నొక్కి మాట్లాడవచ్చు కూడా."
        />

        <SeedLinkAIChatWidget />
      </div>
    </FarmerLayout>
  );
}

export default FarmerAIPage;
