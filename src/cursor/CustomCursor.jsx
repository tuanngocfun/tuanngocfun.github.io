import React, { useEffect, useRef } from "react";

// The ring is moved by writing to the DOM directly: no React re-render
// and no new CSS class for every mouse move.
const base = {
    pointerEvents: "none",
    position: "fixed",
    left: 0,
    top: 0,
    zIndex: 9999,
    width: 20,
    height: 20,
    marginLeft: -10,
    marginTop: -10,
    borderRadius: "50%",
    border: "1px solid white",
    mixBlendMode: "difference", // visible on light and dark backgrounds
    visibility: "hidden",
};

const CustomCursor = () => {
    const ref = useRef(null);

    useEffect(() => {
        const ring = ref.current;
        const move = (e) => {
            ring.style.visibility = "visible";
            // "translate" (not transform) so the click scale grows around the pointer
            ring.style.translate = `${e.clientX}px ${e.clientY}px`;
        };
        const hide = () => { ring.style.visibility = "hidden"; };
        const click = () => {
            ring.animate?.(
                [{ scale: "1", opacity: 1 }, { scale: "3", opacity: 0 }],
                { duration: 500, easing: "ease-out" }
            );
        };

        window.addEventListener("mousemove", move);
        window.addEventListener("click", click);
        document.documentElement.addEventListener("mouseleave", hide);
        return () => {
            window.removeEventListener("mousemove", move);
            window.removeEventListener("click", click);
            document.documentElement.removeEventListener("mouseleave", hide);
        };
    }, []);

    return <div ref={ref} style={base} data-testid="cursor" />;
};

export default CustomCursor;
