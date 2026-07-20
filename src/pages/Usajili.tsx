import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { UserPlus, ExternalLink, ShieldCheck } from 'lucide-react';
import { useLang, t } from '../lib/i18n';
import { useSellerAuth } from '../hooks/useSellerAuth';
import { sellerSignUpSchema, fieldErrors } from '../lib/validation';
import { PLATFORM_OPTS } from '../lib/platforms';
import { MODULE_NAMES } from '../lib/moduleNames';
import type { Platform, SellerIdType } from '../types';

export default function Usajili() {
  const { lang } = useLang();
  const navigate = useNavigate();
  const { signUp } = useSellerAuth();

  const [idType, setIdType] = useState<SellerIdType>('nida');
  const [idNumber, setIdNumber] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [platform, setPlatform] = useState<Platform>('instagram');
  const [handle, setHandle] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setServerError('');
    const parsed = sellerSignUpSchema.safeParse({ idType, idNumber, name, phone, platform, handle, password, confirmPassword });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await signUp(parsed.data);
      navigate('/uthibitisho');
    } catch (err) {
      setServerError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-10">
      <div className="flex items-center gap-3 mb-2">
        <div className="h-11 w-11 rounded-xl bg-lilac-deep flex items-center justify-center text-white">
          <UserPlus className="h-6 w-6" />
        </div>
        <h1 className="font-bold text-2xl text-plum">{t(lang, MODULE_NAMES.usajili)}</h1>
      </div>
      <p className="text-plum/60 mb-6 max-w-2xl">
        {t(lang, {
          sw: 'Jaza fomu hii kuanzisha akaunti yako ya Halali na kuandaa taarifa unazohitaji kupeleka TRA.',
          en: 'Fill this in to set up your Halali account and prepare what you need to take to TRA.',
        })}
      </p>

      <div className="rounded-xl border border-lilac-deep/25 bg-lilac-pale p-4 mb-6 flex gap-2.5 items-start">
        <ShieldCheck className="h-4.5 w-4.5 text-lilac-deep shrink-0 mt-0.5" />
        <p className="text-xs text-plum/75 leading-relaxed">
          {t(lang, {
            sw: 'Halali ni msaidizi wa maandalizi — SI kifaa cha kielektroniki kilichoidhinishwa na TRA. Baada ya kujiandaa hapa, ' +
              'utapelekwa TRA Taxpayer Portal au mtoa huduma wa VFD aliyeidhinishwa kukamilisha usajili rasmi.',
            en: "Halali is a preparation aid — NOT a TRA-certified fiscal device. After you prepare here, you'll be pointed to " +
              "TRA's Taxpayer Portal or a certified VFD provider to complete the official registration.",
          })}
        </p>
      </div>

      <form onSubmit={submit} className="rounded-2xl border border-plum/10 bg-white p-6 space-y-4">
        <div>
          <label className="block text-sm font-semibold text-plum mb-1.5">{t(lang, { sw: 'Aina ya kitambulisho', en: 'ID type' })}</label>
          <div className="flex gap-2">
            {(['nida', 'tin'] as const).map((v) => (
              <button
                type="button"
                key={v}
                onClick={() => setIdType(v)}
                className={`flex-1 rounded-lg border px-3 py-2 text-sm font-semibold ${idType === v ? 'border-lilac-deep bg-lilac-pale text-plum' : 'border-plum/15 text-plum/60'}`}
              >
                {v.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="block text-sm font-semibold text-plum mb-1.5">
            {t(lang, { sw: idType === 'nida' ? 'Namba ya NIDA (tarakimu 20)' : 'Namba ya TIN', en: idType === 'nida' ? 'NIDA number (20 digits)' : 'TIN number' })}
          </label>
          <input value={idNumber} onChange={(e) => setIdNumber(e.target.value)} className="w-full rounded-lg border border-plum/15 px-3 py-2.5 text-sm" />
          {errors.idNumber && <p className="mt-1 text-xs text-red-600">{errors.idNumber}</p>}
        </div>
        <div>
          <label className="block text-sm font-semibold text-plum mb-1.5">{t(lang, { sw: 'Jina lako kamili', en: 'Your full name' })}</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-lg border border-plum/15 px-3 py-2.5 text-sm" />
          {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
        </div>
        <div>
          <label className="block text-sm font-semibold text-plum mb-1.5">{t(lang, { sw: 'Namba ya simu', en: 'Phone number' })}</label>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0712345678" className="w-full rounded-lg border border-plum/15 px-3 py-2.5 text-sm" />
          {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
        </div>
        <div>
          <label className="block text-sm font-semibold text-plum mb-1.5">{t(lang, { sw: 'Jukwaa lako kuu', en: 'Your main platform' })}</label>
          <select value={platform} onChange={(e) => setPlatform(e.target.value as Platform)} className="w-full rounded-lg border border-plum/15 px-3 py-2.5 text-sm bg-white">
            {PLATFORM_OPTS.map((o) => (
              <option key={o.id} value={o.id}>{t(lang, o)}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-semibold text-plum mb-1.5">{t(lang, { sw: 'Jina la akaunti/duka lako mtandaoni', en: 'Your account/shop handle' })}</label>
          <input value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="@duka_langu" className="w-full rounded-lg border border-plum/15 px-3 py-2.5 text-sm" />
          {errors.handle && <p className="mt-1 text-xs text-red-600">{errors.handle}</p>}
        </div>
        <div>
          <label className="block text-sm font-semibold text-plum mb-1.5">{t(lang, { sw: 'Nenosiri', en: 'Password' })}</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-lg border border-plum/15 px-3 py-2.5 text-sm" />
          {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
        </div>
        <div>
          <label className="block text-sm font-semibold text-plum mb-1.5">{t(lang, { sw: 'Thibitisha nenosiri', en: 'Confirm password' })}</label>
          <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full rounded-lg border border-plum/15 px-3 py-2.5 text-sm" />
          {errors.confirmPassword && <p className="mt-1 text-xs text-red-600">{errors.confirmPassword}</p>}
        </div>

        {serverError && <p className="text-sm text-red-600">{serverError}</p>}

        <button type="submit" disabled={busy} className="w-full rounded-xl bg-lilac-deep px-4 py-3 font-semibold text-white hover:bg-plum disabled:opacity-50">
          {busy ? t(lang, { sw: 'Inasajili…', en: 'Registering…' }) : t(lang, { sw: 'Jisajili', en: 'Sign up' })}
        </button>
        <p className="text-center text-sm text-plum/60">
          {t(lang, { sw: 'Tayari una akaunti?', en: 'Already have an account?' })}{' '}
          <Link to="/ingia" className="font-semibold text-lilac-deep underline decoration-dotted">
            {t(lang, { sw: 'Ingia', en: 'Log in' })}
          </Link>
        </p>
      </form>

      <a
        href="https://taxpayerportal.tra.go.tz"
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 inline-flex items-center gap-1.5 text-sm text-plum/60 hover:text-plum underline decoration-dotted"
      >
        <ExternalLink className="h-3.5 w-3.5" />
        {t(lang, { sw: 'Fungua TRA Taxpayer Portal moja kwa moja', en: "Open TRA's Taxpayer Portal directly" })}
      </a>
    </div>
  );
}
