import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import { useLang, t } from '../lib/i18n';
import { useSellerAuth } from '../hooks/useSellerAuth';
import { sellerLoginSchema, fieldErrors } from '../lib/validation';
import type { SellerIdType } from '../types';

export default function SellerLogin() {
  const { lang } = useLang();
  const navigate = useNavigate();
  const { login } = useSellerAuth();

  const [idType, setIdType] = useState<SellerIdType>('nida');
  const [idNumber, setIdNumber] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setServerError('');
    const parsed = sellerLoginSchema.safeParse({ idType, idNumber, password });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await login(parsed.data.idType, parsed.data.idNumber, parsed.data.password);
      navigate('/mauzo');
    } catch (err) {
      setServerError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 sm:px-6 py-14">
      <div className="flex items-center gap-3 mb-6">
        <div className="h-11 w-11 rounded-xl bg-lilac-deep flex items-center justify-center text-white">
          <LogIn className="h-6 w-6" />
        </div>
        <h1 className="font-bold text-2xl text-plum">{t(lang, { sw: 'Ingia', en: 'Log in' })}</h1>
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
          <label className="block text-sm font-semibold text-plum mb-1.5">{t(lang, { sw: 'Namba ya kitambulisho', en: 'ID number' })}</label>
          <input value={idNumber} onChange={(e) => setIdNumber(e.target.value)} className="w-full rounded-lg border border-plum/15 px-3 py-2.5 text-sm" />
          {errors.idNumber && <p className="mt-1 text-xs text-red-600">{errors.idNumber}</p>}
        </div>
        <div>
          <label className="block text-sm font-semibold text-plum mb-1.5">{t(lang, { sw: 'Nenosiri', en: 'Password' })}</label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-lg border border-plum/15 px-3 py-2.5 text-sm" />
          {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
        </div>

        {serverError && <p className="text-sm text-red-600">{serverError}</p>}

        <button type="submit" disabled={busy} className="w-full rounded-xl bg-lilac-deep px-4 py-3 font-semibold text-white hover:bg-plum disabled:opacity-50">
          {busy ? t(lang, { sw: 'Inaingia…', en: 'Logging in…' }) : t(lang, { sw: 'Ingia', en: 'Log in' })}
        </button>
        <p className="text-center text-sm text-plum/60">
          {t(lang, { sw: 'Huna akaunti?', en: "Don't have an account?" })}{' '}
          <Link to="/usajili" className="font-semibold text-lilac-deep underline decoration-dotted">
            {t(lang, { sw: 'Jisajili', en: 'Sign up' })}
          </Link>
        </p>
      </form>
    </div>
  );
}
