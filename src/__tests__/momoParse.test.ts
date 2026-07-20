import { describe, it, expect } from 'vitest';
import { parseMomoMessage } from '../lib/momoParse';

describe('parseMomoMessage', () => {
  it('parses a typical M-Pesa confirmation with name and phone', () => {
    const msg = 'Umepokea Tshs20,000.00 kutoka JOHN MWITA 0712345678 tarehe 19/7/2026 saa 10:30 AM.';
    const result = parseMomoMessage(msg);
    expect(result).not.toBeNull();
    expect(result?.amount).toBe(20000);
    expect(result?.senderName).toBe('JOHN MWITA');
    expect(result?.senderPhone).toBe('0712345678');
    expect(result?.confidence).toBe('high');
  });

  it('parses an amount with decimals and a 255-prefixed phone', () => {
    const msg = 'Umepokea TZS 5,500.50 kutoka MARIA JOSEPH 255765432109 tarehe 20/7/2026';
    const result = parseMomoMessage(msg);
    expect(result?.amount).toBe(5500.5);
    expect(result?.senderPhone).toBe('255765432109');
  });

  it('returns null when there is no amount at all', () => {
    expect(parseMomoMessage('Habari, nimefika sokoni.')).toBeNull();
  });

  it('returns null for empty input', () => {
    expect(parseMomoMessage('   ')).toBeNull();
  });

  it('marks low confidence when it cannot find a name or phone', () => {
    const result = parseMomoMessage('Tshs1,000 tu.');
    expect(result?.amount).toBe(1000);
    expect(result?.confidence).toBe('low');
  });
});
