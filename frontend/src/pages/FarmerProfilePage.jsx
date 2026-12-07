import { Link } from 'react-router-dom';
import FarmerLayout from '../components/FarmerLayout';
import { PageVoiceBanner } from '../components/TeluguVoiceButton';
import { useAuth } from '../context/AuthContext';
import { FARMER_VISUALS } from '../utils/farmerVisuals';

/**
 * Farmer-friendly Profile page (/farmer/profile) with Telugu + English labels.
 */
function FarmerProfilePage() {
  const { user } = useAuth();
  const joinedDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-IN')
    : 'N/A';

  const rows = [
    { labelTe: 'పూర్తి పేరు', labelEn: 'Full Name', value: user?.fullName },
    {
      labelTe: 'ఫోన్ నంబర్',
      labelEn: 'Mobile Number',
      value: user?.mobileNumber || 'N/A',
    },
    { labelTe: 'ఈమెయిల్', labelEn: 'Email', value: user?.email },
    {
      labelTe: 'గ్రామం / ఊరు',
      labelEn: 'Village / Town',
      value: user?.village || 'Not specified',
    },
    { labelTe: 'జిల్లా', labelEn: 'District', value: user?.district || 'N/A' },
    { labelTe: 'రాష్ట్రం', labelEn: 'State', value: user?.state || 'N/A' },
    {
      labelTe: 'పూర్తి చిరునామా',
      labelEn: 'Complete Address',
      value: user?.address || 'N/A',
    },
    { labelTe: 'చేరిన తేదీ', labelEn: 'Member Since', value: joinedDate },
  ];

  return (
    <FarmerLayout>
      <div className="space-y-6">
        <PageVoiceBanner
          speechId="profile-guide"
          titleTe="మీ ఖాతా మరియు చిరునామా వివరాలు"
          titleEn="Your Account & Address Details — Listen in Telugu"
          voiceText={`ఇది మీ సీడ్ లింక్ రైతు ఖాతా. మీ పేరు ${
            user?.fullName || ''
          }. మీ చిరునామా ${user?.district || ''}, ${
            user?.state || ''
          }. ఇక్కడ మీ ఆర్డర్లకు ఉపయోగించే వివరాలు చూడవచ్చు.`}
        />

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-green-100 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-4">
            <img
              src={FARMER_VISUALS.myProfile.src}
              alt={FARMER_VISUALS.myProfile.alt}
              className="h-20 w-24 shrink-0 rounded-2xl border-2 border-green-200 object-cover"
            />
            <div>
              <span className="inline-flex rounded-full bg-green-100 px-3 py-1 text-xs font-extrabold text-green-900">
                రైతు ఖాతా • Farmer Account
              </span>
              <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
                {user?.fullName}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/farmer/orders"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 border-green-700 bg-white px-4 py-2 text-xs font-extrabold text-green-800 hover:bg-green-50"
            >
              <img
                src={FARMER_VISUALS.myOrders.src}
                alt={FARMER_VISUALS.myOrders.alt}
                className="h-6 w-8 rounded object-cover"
              />
              <span>నా ఆర్డర్లు • My Orders</span>
            </Link>
            <Link
              to="/farmer/help"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-green-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-green-800"
            >
              <img
                src={FARMER_VISUALS.helpSupport.src}
                alt={FARMER_VISUALS.helpSupport.alt}
                className="h-6 w-8 rounded object-cover border border-white/60"
              />
              <span>సహాయం • Help</span>
            </Link>
          </div>
        </section>

        <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-extrabold text-slate-900">
            వ్యక్తిగత మరియు చిరునామా వివరాలు • Personal &amp; Address Details
          </h2>
          <dl className="mt-4 divide-y divide-slate-100 text-sm">
            {rows.map((row) => (
              <div
                key={row.labelEn}
                className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center"
              >
                <dt>
                  <span className="font-bold text-slate-800">{row.labelTe}</span>{' '}
                  <span className="text-xs font-semibold text-slate-500">
                    ({row.labelEn})
                  </span>
                </dt>
                <dd className="font-bold text-slate-900 sm:text-right">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </FarmerLayout>
  );
}

export default FarmerProfilePage;
