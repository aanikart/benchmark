export function Scrubber({
  value,
  min,
  max,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <label
      style={{
        position: "relative",
        zIndex: 1,
        display: "grid",
        gap: 8,
        color: "#36483C",
        fontFamily: "SourceSans3",
        fontSize: 16,
      }}
    >
      Shared position · {value.toFixed(1)} seconds
      <input
        aria-label="Shared comparison position"
        type="range"
        min={min}
        max={max}
        step={0.05}
        value={Math.max(min, Math.min(max, value))}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ width: "100%", minHeight: 48, accentColor: "#536F50" }}
      />
    </label>
  );
}
