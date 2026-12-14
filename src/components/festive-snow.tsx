// Neve leggera sul video della home durante le feste. Solo CSS (globals.css,
// «Tema natalizio»): nascosta fuori periodo, ferma con «riduci movimento».
// Fiocchi calcolati con un generatore fisso, uguali su server e browser.

const FLAKES = (() => {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 36 }, () => {
    const size = 2 + random() * 3.5;
    return {
      left: `${(random() * 100).toFixed(1)}%`,
      size: `${size.toFixed(1)}px`,
      opacity: (0.4 + random() * 0.45).toFixed(2),
      duration: `${(9 + random() * 9).toFixed(1)}s`,
      delay: `-${(random() * 18).toFixed(1)}s`,
      drift: `${Math.round((random() - 0.5) * 60)}px`,
      rest: `${Math.round(random() * 92)}%`,
    };
  });
})();

export function FestiveSnow() {
  return (
    <div className="festive-snow festive-only" aria-hidden>
      {FLAKES.map((flake, index) => (
        <span
          key={index}
          className="festive-flake"
          style={
            {
              left: flake.left,
              width: flake.size,
              height: flake.size,
              opacity: flake.opacity,
              animationDuration: flake.duration,
              animationDelay: flake.delay,
              "--drift": flake.drift,
              "--rest": flake.rest,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
