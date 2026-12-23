import { useState } from 'react';
import { CHOICES } from './config';

const KEY = 'season';

export default function useSeasonChoice() {
    const [choice, setChoice] = useState(() => {
        try {
            const saved = window.localStorage.getItem(KEY);
            return CHOICES.includes(saved) ? saved : 'auto';
        } catch {
            return 'auto';
        }
    });
    const choose = (value) => {
        setChoice(value);
        try {
            window.localStorage.setItem(KEY, value);
        } catch {
            // private mode: the choice just lasts for this visit
        }
    };
    return [choice, choose];
}
