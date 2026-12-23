import React, { useContext } from 'react';
import AppContext from '../contexts/AppContext';
import { CHOICES } from './config';

function SeasonPicker() {
    const { season, setSeason } = useContext(AppContext);
    return (
        <select
            aria-label="Background season"
            className="form-select form-select-sm bg-dark text-light"
            style={{ width: 'auto', margin: '0 12px 8px 0', textTransform: 'capitalize' }}
            value={season}
            onChange={(e) => setSeason(e.target.value)}
        >
            {CHOICES.map((c) => (
                <option key={c} value={c}>{c}</option>
            ))}
        </select>
    );
}

export default SeasonPicker;
