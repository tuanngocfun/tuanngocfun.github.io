import { seasonForDate, isHoliday } from './config';
import { makeBank, deposit } from './engine';

test('months map to seasons', () => {
    const at = (m) => seasonForDate(new Date(2026, m, 15));
    expect([at(11), at(1), at(2), at(5), at(8), at(10)])
        .toEqual(['winter', 'winter', 'spring', 'summer', 'autumn', 'autumn']);
});

test('holiday lights run from December to 6 January', () => {
    expect(isHoliday(new Date(2026, 11, 23))).toBe(true);
    expect(isHoliday(new Date(2027, 0, 7))).toBe(false);
});

test('snow piles up where it lands and never passes the cap', () => {
    const bank = makeBank(600);
    const before = bank.height[50];
    deposit(bank, 300, 2);
    expect(bank.height[50]).toBeGreaterThan(before);
    for (let i = 0; i < 500; i += 1) deposit(bank, 300, 2);
    expect(bank.height[50]).toBeCloseTo(bank.cap[50], 4);
});
