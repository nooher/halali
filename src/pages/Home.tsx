import { Link } from 'react-router-dom';
import {
  Camera, Calculator, ShieldCheck, Bot, LayoutGrid,
  ArrowRight, WifiOff, Smartphone, Download, UserPlus, Receipt,
} from 'lucide-react';
import { useLang, t } from '../lib/i18n';
import { MODULE_NAMES } from '../lib/moduleNames';
import { formatTZS, DIGITAL_SELLER_THRESHOLD_TZS } from '../lib/threshold';
import InstallButton from '../components/InstallButton';

const MODULES = [
  {
    to: '/kuanzia',
    icon: Camera,
    name: MODULE_NAMES.kuanzia,
    sw: 'Jibu maswali mawili ujue kama umefikia kiwango cha TZS milioni 4 kinachohitaji usajili.',
    en: 'Answer two questions to see if you\'ve crossed the TZS 4M threshold that requires registration.',
    tag: { sw: 'Kupanua wigo wa kodi', en: 'Tax base expansion' },
  },
  {
    to: '/mauzo',
    icon: Receipt,
    name: MODULE_NAMES.mauzo,
    sw: 'Rekodi mauzo yako moja kwa moja, au bandika ujumbe wa M-Pesa/Tigo Pesa/Airtel Money.',
    en: 'Log sales directly, or paste an M-Pesa/Tigo Pesa/Airtel Money confirmation.',
    tag: { sw: 'Rekodi za kila siku', en: 'Daily record-keeping' },
  },
  {
    to: '/usajili',
    icon: UserPlus,
    name: MODULE_NAMES.usajili,
    sw: 'Usajili ulioundwa kwa wauzaji wa mtandaoni — jukwaa na handle, si anwani ya duka.',
    en: 'Registration built for online sellers — platform and handle, not a shop address.',
    tag: { sw: 'Huduma za kidijitali', en: 'Digital services' },
  },
  {
    to: '/kadirio',
    icon: Calculator,
    name: MODULE_NAMES.kadirio,
    sw: 'Elewa unachodaiwa kwa lugha rahisi — mauzo, malipo ya content, na kupangisha.',
    en: 'Understand what you owe in plain language — sales, content payments, and hosting.',
    tag: { sw: 'Makadirio rahisi', en: 'Simplified assessment' },
  },
  {
    to: '/uthibitisho',
    icon: ShieldCheck,
    name: MODULE_NAMES.uthibitisho,
    sw: 'Rekodi isiyoweza kubadilishwa kimya kimya — thibitisha uadilifu, pakua uthibitisho wa mapato.',
    en: 'A record that can\'t be silently altered — verify integrity, download proof of income.',
    tag: { sw: 'Uwazi na uadilifu', en: 'Transparency & integrity' },
  },
  {
    to: '/zana',
    icon: Bot,
    name: MODULE_NAMES.zana,
    sw: 'Sera rasmi, viungo muhimu, na msaidizi wa AI unaofanya kazi bila mtandao.',
    en: 'Official policies, key links, and an AI assistant that works fully offline.',
    tag: { sw: 'AI katika huduma', en: 'AI in service delivery' },
  },
];

export default function Home() {
  const { lang } = useLang();

  return (
    <div>
      <section className="relative overflow-hidden">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-20">
          <div className="inline-flex items-center gap-2 rounded-full bg-lilac-pale text-plum px-3 py-1 text-xs font-semibold mb-5">
            <LayoutGrid className="h-3.5 w-3.5" />
            {t(lang, { sw: 'Kwa Wauzaji wa Mtandaoni Tanzania', en: "For Tanzania's Online Sellers" })}
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-plum max-w-3xl">
            {t(lang, {
              sw: 'Kodi kwa wauzaji wa Instagram, TikTok, WhatsApp, na Airbnb — imara, wazi, haiwezi kudanganywa.',
              en: 'Tax compliance for Instagram, TikTok, WhatsApp, and Airbnb sellers — solid, transparent, impossible to fake.',
            })}
          </h1>
          <p className="mt-5 text-lg text-plum/70 max-w-2xl">
            {t(lang, {
              sw:
                `Agosti 2025, TRA ilitangaza kuwa wauzaji wa mtandaoni wanaozidi ${formatTZS(DIGITAL_SELLER_THRESHOLD_TZS)} kwa mwaka ` +
                'lazima wajisajili kodi. Hakuna app iliyojengwa kwa ajili yao — mpaka sasa. Halali ni hiyo app: rekodi ya mauzo isiyobadilika, ' +
                'makadirio ya wazi, na msaidizi wa AI wa nje ya mtandao.',
              en:
                `In August 2025, TRA announced that online sellers earning over ${formatTZS(DIGITAL_SELLER_THRESHOLD_TZS)} a year ` +
                'must register for tax. No app existed to help them comply — until now. Halali is that app: a tamper-evident sales ' +
                'record, plain-language estimates, and an offline AI assistant.',
            })}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/kuanzia"
              className="inline-flex items-center gap-2 rounded-xl bg-lilac-deep px-5 py-3 font-semibold text-white hover:bg-plum transition-colors"
            >
              {t(lang, { sw: 'Angalia hali yangu', en: 'Check my status' })}
              <ArrowRight className="h-4.5 w-4.5" />
            </Link>
            <Link
              to="/zana"
              className="inline-flex items-center gap-2 rounded-xl border border-plum/15 px-5 py-3 font-semibold text-plum hover:bg-plum/5 transition-colors"
            >
              <Bot className="h-4 w-4" />
              {t(lang, { sw: 'Uliza Halali AI', en: 'Ask Halali AI' })}
            </Link>
            <InstallButton />
          </div>

          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-plum/60">
            <span className="inline-flex items-center gap-1.5"><WifiOff className="h-4 w-4" /> {t(lang, { sw: 'Inafanya kazi bila mtandao', en: 'Works fully offline' })}</span>
            <span className="inline-flex items-center gap-1.5"><Smartphone className="h-4 w-4" /> {t(lang, { sw: 'Simu, tablet, na kompyuta', en: 'Phone, tablet, and desktop' })}</span>
            <span className="inline-flex items-center gap-1.5"><Download className="h-4 w-4" /> {t(lang, { sw: 'Inapakuliwa kama app', en: 'Installable as an app' })}</span>
          </div>
        </div>
      </section>

      <section className="border-y border-plum/10 bg-white/50">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
          <h2 className="text-2xl font-bold text-plum mb-1">
            {t(lang, { sw: 'Pengo halisi, lisilotatuliwa', en: 'A real, unaddressed gap' })}
          </h2>
          <p className="text-plum/60 mb-8">
            {t(lang, { sw: 'Utafiti uliotumika kubuni Halali', en: "The research behind Halali's design" })}
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <div className="rounded-2xl border border-plum/10 bg-cream p-5">
              <div className="text-3xl font-extrabold text-lilac-deep">{formatTZS(DIGITAL_SELLER_THRESHOLD_TZS)}</div>
              <p className="mt-2 text-sm text-plum/75 leading-snug">
                {t(lang, {
                  sw: 'Kiwango cha mwaka kinacholazimisha usajili wa kodi kwa wauzaji wa Instagram/TikTok/WhatsApp/Facebook/Airbnb/content.',
                  en: "Annual threshold that requires tax registration for Instagram/TikTok/WhatsApp/Facebook/Airbnb/content sellers.",
                })}
              </p>
              <p className="mt-3 text-xs text-plum/40">TRA — tangazo la Agosti 2025</p>
            </div>
            <div className="rounded-2xl border border-plum/10 bg-cream p-5">
              <div className="text-3xl font-extrabold text-lilac-deep">0</div>
              <p className="mt-2 text-sm text-plum/75 leading-snug">
                {t(lang, {
                  sw: 'Programu zilizojengwa mahususi kuwasaidia wauzaji hawa kutimiza wajibu huo — kabla ya Halali.',
                  en: 'Dedicated apps built to help this group comply — before Halali.',
                })}
              </p>
              <p className="mt-3 text-xs text-plum/40">{t(lang, { sw: 'Utafiti wa soko, 2026', en: 'Market research, 2026' })}</p>
            </div>
            <div className="rounded-2xl border border-plum/10 bg-cream p-5">
              <div className="text-3xl font-extrabold text-lilac-deep">100%</div>
              <p className="mt-2 text-sm text-plum/75 leading-snug">
                {t(lang, {
                  sw: 'Ya majibu ya TRA kwa kundi hili yalikuwa ya kienyeji: mafunzo ya maafisa, vituo vya usajili vya kuhamahama, elimu ya umma.',
                  en: "Of TRA's response to this group was analog: officer training, mobile registration centers, public education.",
                })}
              </p>
              <p className="mt-3 text-xs text-plum/40">The Citizen, 2026</p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-14">
        <h2 className="text-2xl font-bold text-plum mb-1">
          {t(lang, { sw: 'Moduli sita, ujenzi wa imani', en: 'Six modules, built on trust' })}
        </h2>
        <p className="text-plum/60 mb-8">
          {t(lang, { sw: 'Kila moduli inashughulikia sehemu moja ya safari yako ya kodi.', en: "Each module addresses one part of your tax journey." })}
        </p>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {MODULES.map((m) => {
            const Icon = m.icon;
            return (
              <Link
                key={m.to}
                to={m.to}
                className="group rounded-2xl border border-plum/10 bg-white p-6 hover:border-lilac-deep hover:shadow-md transition-all"
              >
                <div className="h-11 w-11 rounded-xl bg-lilac-pale flex items-center justify-center text-lilac-deep group-hover:bg-lilac-deep group-hover:text-white transition-colors">
                  <Icon className="h-5.5 w-5.5" />
                </div>
                <h3 className="mt-4 font-bold text-lg text-plum">{t(lang, m.name)}</h3>
                <p className="mt-1.5 text-sm text-plum/65 leading-snug">{t(lang, { sw: m.sw, en: m.en })}</p>
                <span className="mt-3 inline-block text-xs font-semibold text-lilac-deep">{t(lang, m.tag)}</span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
