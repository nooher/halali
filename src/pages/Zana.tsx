import { useEffect, useRef, useState } from 'react';
import { Bot, Send, WifiOff, User, ExternalLink, BookOpen, FileText, ListChecks } from 'lucide-react';
import { useLang, t } from '../lib/i18n';
import { akili, createAkiliSession, type AkiliSession } from '../akili';
import type { AkiliAnswer } from '../akili/types';
import { MODULE_NAMES } from '../lib/moduleNames';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  answer?: AkiliAnswer;
}

const SUGGESTIONS_SW = [
  'Ni lini nasajili kama nauza Instagram?',
  'Nikadirie kodi ya makadirio',
  'Chapa inanilipa content, nikatwe kiasi gani?',
  'Ujumbe wa M-Pesa ni ushahidi wa kutosha?',
  'Mnyororo wa Halali unafanyaje kazi?',
  'Nahitaji VFD gani?',
  'Nikipinga tathmini ya kodi, nifanye nini?',
  'Ninaagiza bidhaa nje ya nchi, forodha ni ipi?',
  'Afisa wa TRA ananiomba rushwa, nifanye nini?',
];

let idSeq = 0;
const nextId = () => `m${++idSeq}`;

const RESOURCES = [
  {
    icon: FileText,
    sw: 'Tangazo la TRA — wauzaji wa mtandaoni (Agosti 2025)',
    en: "TRA's public notice — online sellers (August 2025)",
    href: 'https://www.tra.go.tz/',
  },
  {
    icon: ExternalLink,
    sw: 'TRA Taxpayer Portal — usajili rasmi wa TIN',
    en: 'TRA Taxpayer Portal — official TIN registration',
    href: 'https://taxpayerportal.tra.go.tz',
  },
  {
    icon: ExternalLink,
    sw: 'Watoa huduma wa EFD/VFD walioidhinishwa',
    en: 'Approved EFD/VFD providers',
    href: 'https://www.tra.go.tz/page/efd-vfd-suppliers',
  },
  {
    icon: ExternalLink,
    sw: 'Jedwali rasmi la viwango vya kodi (mwaka huu)',
    en: "This year's official tax rate table",
    href: 'https://www.tra.go.tz/images/uploads/pages/TAXES_AND_DUTIES_AT_A_GLANCE_2025_2026.pdf',
  },
  {
    icon: ExternalLink,
    sw: 'Kodi ya zuio (Withholding Tax) — maelezo rasmi',
    en: 'Withholding Tax — official guidance',
    href: 'https://www.tra.go.tz/page/withholding-tax',
  },
  {
    icon: ExternalLink,
    sw: 'BRELA — usajili wa jina la biashara',
    en: 'BRELA — business name registration',
    href: 'https://www.brela.go.tz',
  },
  {
    icon: ExternalLink,
    sw: 'NIDA — kitambulisho cha taifa',
    en: 'NIDA — national ID',
    href: 'https://www.nida.go.tz',
  },
];

const CHECKLIST = [
  { sw: 'Pata NIDA au TIN', en: 'Get NIDA or TIN' },
  { sw: 'Fungua akaunti ya Halali (Usajili)', en: 'Open a Halali account (Usajili)' },
  { sw: 'Rekodi mauzo yako kila siku (Mauzo)', en: 'Log your sales daily (Mauzo)' },
  { sw: 'Angalia unachodaiwa (Kadirio)', en: 'Check what you owe (Kadirio)' },
  { sw: 'Kamilisha usajili rasmi TRA Taxpayer Portal', en: "Complete official registration on TRA's Taxpayer Portal" },
  { sw: 'Pata VFD ukishafikia kiwango cha kutoa risiti', en: 'Get a VFD once you need to issue receipts' },
  { sw: 'Pakua Uthibitisho la mapato mara kwa mara', en: 'Download your proof of income regularly' },
];

export default function Zana() {
  const { lang } = useLang();
  const sessionRef = useRef<AkiliSession | null>(null);
  if (!sessionRef.current) sessionRef.current = createAkiliSession(akili);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: nextId(),
      role: 'assistant',
      text:
        lang === 'sw'
          ? 'Habari! Mimi ni Halali AI — msaidizi wako wa kodi kwa biashara ya mtandaoni, nafanya kazi bila mtandao. Niulize kuhusu kiwango cha usajili, TIN, kodi ya makadirio, au VFD.'
          : 'Hello! I am Halali AI — your offline tax assistant for online business. Ask me about the registration threshold, TIN, presumptive tax, or VFD.',
    },
  ]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function ask(text: string) {
    const query = text.trim();
    if (!query || busy) return;
    setMessages((m) => [...m, { id: nextId(), role: 'user', text: query }]);
    setInput('');
    setBusy(true);
    const answer = await sessionRef.current!.ask({ text: query, lang });
    const body = lang === 'en' && answer.text.en ? answer.text.en : answer.text.sw;
    setMessages((m) => [...m, { id: nextId(), role: 'assistant', text: body, answer }]);
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
      <div className="flex items-center gap-3 mb-2">
        <div className="h-11 w-11 rounded-xl bg-lilac-deep flex items-center justify-center text-white">
          <BookOpen className="h-6 w-6" />
        </div>
        <h1 className="font-bold text-2xl text-plum">{t(lang, MODULE_NAMES.zana)}</h1>
      </div>
      <p className="text-plum/60 mb-8 max-w-2xl">
        {t(lang, {
          sw: 'Nyaraka rasmi, viungo muhimu, orodha ya hatua, na Halali AI kwa maswali yoyote.',
          en: 'Official documents, key links, a step checklist, and Halali AI for any question.',
        })}
      </p>

      <div className="grid lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="rounded-2xl border border-plum/10 bg-white p-6">
            <h2 className="font-semibold text-plum mb-3 flex items-center gap-2">
              <FileText className="h-4.5 w-4.5 text-lilac-deep" />
              {t(lang, { sw: 'Sera na viungo rasmi', en: 'Policies & official links' })}
            </h2>
            <div className="space-y-2">
              {RESOURCES.map((r) => {
                const Icon = r.icon;
                return (
                  <a
                    key={r.href}
                    href={r.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 rounded-lg border border-plum/10 px-3.5 py-2.5 text-sm text-plum/80 hover:bg-lilac-pale hover:border-lilac-deep/30 transition-colors"
                  >
                    <Icon className="h-4 w-4 text-lilac-deep shrink-0" />
                    {t(lang, r)}
                  </a>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-plum/10 bg-white p-6">
            <h2 className="font-semibold text-plum mb-3 flex items-center gap-2">
              <ListChecks className="h-4.5 w-4.5 text-lilac-deep" />
              {t(lang, { sw: 'Orodha ya hatua', en: 'Step checklist' })}
            </h2>
            <ol className="space-y-2">
              {CHECKLIST.map((c, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm text-plum/80">
                  <span className="h-5 w-5 rounded-full bg-lilac-pale text-plum text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  {t(lang, c)}
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="flex flex-col" style={{ minHeight: '60vh' }}>
          <div className="flex items-center gap-2 mb-3">
            <Bot className="h-4.5 w-4.5 text-lilac-deep" />
            <p className="text-sm font-semibold text-plum">Halali AI</p>
            <span className="text-xs text-plum/45 inline-flex items-center gap-1 ml-auto">
              <WifiOff className="h-3 w-3" />
              {t(lang, { sw: 'Bila mtandao', en: 'Offline' })}
            </span>
          </div>

          <div className="flex-1 rounded-2xl border border-plum/10 bg-white overflow-y-auto p-4 sm:p-5 space-y-4 min-h-[40vh]">
            {messages.map((m) => (
              <div key={m.id} className={`flex gap-2.5 ${m.role === 'user' ? 'justify-end' : ''}`}>
                {m.role === 'assistant' && (
                  <div className="h-8 w-8 shrink-0 rounded-lg bg-lilac-pale flex items-center justify-center text-lilac-deep">
                    <Bot className="h-4.5 w-4.5" />
                  </div>
                )}
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                    m.role === 'user' ? 'bg-plum text-white' : 'bg-cream text-plum'
                  }`}
                >
                  {m.text}
                  {m.answer?.sources && m.answer.sources.length > 0 && (
                    <div className="mt-2.5 pt-2.5 border-t border-plum/10 flex flex-wrap gap-1.5">
                      {m.answer.sources.map((s, i) =>
                        s.url ? (
                          <a
                            key={i}
                            href={s.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] rounded-full bg-lilac-deep/10 px-2 py-0.5 text-lilac-deep hover:bg-lilac-deep/20 underline decoration-dotted"
                          >
                            <ExternalLink className="h-2.5 w-2.5" />
                            {s.label}
                          </a>
                        ) : (
                          <span key={i} className="text-[11px] rounded-full bg-plum/5 px-2 py-0.5 text-plum/60">
                            {s.label}
                          </span>
                        ),
                      )}
                    </div>
                  )}
                </div>
                {m.role === 'user' && (
                  <div className="h-8 w-8 shrink-0 rounded-lg bg-plum/10 flex items-center justify-center text-plum">
                    <User className="h-4.5 w-4.5" />
                  </div>
                )}
              </div>
            ))}
            {busy && (
              <div className="flex gap-2.5">
                <div className="h-8 w-8 shrink-0 rounded-lg bg-lilac-pale flex items-center justify-center text-lilac-deep">
                  <Bot className="h-4.5 w-4.5" />
                </div>
                <div className="rounded-2xl bg-cream px-4 py-3 text-sm text-plum/40">…</div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGESTIONS_SW.map((s) => (
              <button
                key={s}
                onClick={() => ask(s)}
                className="text-xs rounded-full border border-plum/15 px-3 py-1.5 text-plum/70 hover:bg-plum/5"
              >
                {s}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
            className="mt-3 flex gap-2"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t(lang, { sw: 'Andika swali lako…', en: 'Type your question…' })}
              className="flex-1 rounded-xl border border-plum/15 px-4 py-3 text-sm outline-none focus:border-lilac-deep"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="rounded-xl bg-lilac-deep px-4 py-3 text-white disabled:opacity-40 hover:bg-plum"
            >
              <Send className="h-4.5 w-4.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
