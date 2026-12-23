export const SEASONS = ['winter', 'spring', 'summer', 'autumn'];
export const CHOICES = ['auto', ...SEASONS, 'off'];

// Northern-hemisphere calendar seasons (month is 0-based).
export function seasonForDate(date = new Date()) {
    return SEASONS[Math.floor(((date.getMonth() + 1) % 12) / 3)];
}

// 1 December to 6 January: the pines get their lights.
export function isHoliday(date = new Date()) {
    return date.getMonth() === 11 || (date.getMonth() === 0 && date.getDate() <= 6);
}

// area = screen pixels per particle (smaller means heavier); max = hard cap.
export const LOOK = {
    winter: {
        area: 3800, max: 450, speed: [35, 95], size: [1.2, 3.8], sway: 22,
        light: { sky: ['#8fb4de', '#d9e8f8'], bits: ['#ffffff'], bank: ['#b7cdea', '#fbfdff'] },
        dark: { sky: ['#0b1426', '#27395a'], bits: ['#ffffff'], bank: ['#43567a', '#667ca0'] },
    },
    spring: {
        area: 17000, max: 110, speed: [28, 60], size: [4, 7.5], sway: 36,
        // pink: peach blossom (đào); yellow: apricot blossom (mai)
        light: { sky: ['#fbe3ec', '#fffaf2'], bits: ['#f28cb1', '#f7a8c4', '#f4c20d'], bank: ['#b9dca0', '#96c97c'] },
        dark: { sky: ['#1d1630', '#40304a'], bits: ['#f28cb1', '#ffc1d9', '#f4c20d'], bank: ['#35543d', '#27432f'] },
    },
    summer: {
        area: 26000, max: 70, speed: [6, 20], size: [1.5, 3], sway: 26,
        light: { sky: ['#bfe8f5', '#fff8d9'], bits: ['#e3a21a'], bank: ['#86bf52', '#5fa038'] },
        dark: { sky: ['#061a22', '#14393a'], bits: ['#e8ff7a'], bank: ['#1f4a30', '#143522'] },
    },
    autumn: {
        area: 21000, max: 90, speed: [35, 75], size: [6, 11], sway: 48,
        light: { sky: ['#f6d9b8', '#fff6ea'], bits: ['#d9601a', '#b8321f', '#e7a522', '#8a5a2b'], bank: ['#c9a06c', '#a8794a'] },
        dark: { sky: ['#1c100c', '#43281b'], bits: ['#d9601a', '#b8321f', '#e7a522', '#8a5a2b'], bank: ['#4a3022', '#35221a'] },
    },
};
