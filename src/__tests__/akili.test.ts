import { describe, it, expect } from 'vitest';
import { akili } from '../akili';

describe('Halali AI — broad TRA/tax coverage', () => {
  it('answers a digital-seller-specific question (threshold)', async () => {
    const ans = await akili.ask('Ni lini nasajili kama nauza Instagram?');
    expect(ans.domain).toBe('halali');
    expect(ans.text.sw).toMatch(/milioni 4/i);
  });

  it('answers a general VAT question', async () => {
    const ans = await akili.ask('VAT ni kiasi gani?');
    expect(ans.domain).toBe('halali');
    expect(ans.text.sw).toMatch(/18%/);
  });

  it('answers a general objections/appeals question', async () => {
    const ans = await akili.ask('Nikipinga tathmini ya kodi, nifanye nini?');
    expect(ans.domain).toBe('halali');
    expect(ans.text.sw).toMatch(/pingamizi/i);
  });

  it('answers a customs/forodha question', async () => {
    const ans = await akili.ask('Ninaagiza bidhaa nje ya nchi, forodha ni ipi?');
    expect(ans.domain).toBe('halali');
    expect(ans.text.sw).toMatch(/forodha/i);
  });

  it('answers a corruption-reporting question', async () => {
    const ans = await akili.ask('Afisa wa TRA ananiomba rushwa, nifanye nini?');
    expect(ans.domain).toBe('halali');
    expect(ans.text.sw).toMatch(/takukuru|pccb/i);
  });

  it('answers a Zanzibar tax question', async () => {
    const ans = await akili.ask('Kuna tofauti gani kati ya TRA na ZRB?');
    expect(ans.domain).toBe('halali');
    expect(ans.text.sw).toMatch(/zrb|zanzibar/i);
  });

  it('falls back gracefully on an unrelated question', async () => {
    const ans = await akili.ask('Habari za leo mvua itanyesha?');
    expect(ans.confidence).toBeDefined();
  });
});
