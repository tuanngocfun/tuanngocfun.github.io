import React, { useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { LOOK, seasonForDate } from './config';
import { createScene } from './engine';

function SeasonBackground({ choice, dark }) {
    const canvasRef = useRef(null);
    const sceneRef = useRef(null);
    const darkRef = useRef(dark);
    const season = choice === 'auto' ? seasonForDate() : choice;

    useEffect(() => {
        if (season === 'off') return undefined;
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        sceneRef.current = createScene(canvasRef.current, { season, dark: darkRef.current, reduced });
        return () => sceneRef.current.destroy();
    }, [season]);

    useEffect(() => {
        darkRef.current = dark;
        sceneRef.current?.setDark(dark);
    }, [dark]);

    if (season === 'off') return null;
    const [top, bottom] = LOOK[season][dark ? 'dark' : 'light'].sky;
    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            data-season={season}
            style={{
                position: 'fixed',
                inset: 0,
                width: '100vw',
                height: '100vh',
                zIndex: -1,
                pointerEvents: 'none',
                background: `linear-gradient(${top}, ${bottom})`,
            }}
        />
    );
}

SeasonBackground.propTypes = {
    choice: PropTypes.string.isRequired,
    dark: PropTypes.bool.isRequired,
};

export default SeasonBackground;
