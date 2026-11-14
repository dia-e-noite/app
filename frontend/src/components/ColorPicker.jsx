import { COLORS } from "@/lib/api";

export const ColorPicker = ({ value, onChange }) => (
  <div className="flex flex-wrap gap-2" data-testid="color-picker">
    {COLORS.map((c) => (
      <button type="button" key={c} onClick={() => onChange(c)} data-testid={`color-option-${c.slice(1)}`}
        className={`h-7 w-7 rounded-full transition-transform hover:scale-110 ${value === c ? "ring-2 ring-offset-2 ring-offset-[#111827] ring-white" : ""}`}
        style={{ background: c }} />
    ))}
  </div>
);
