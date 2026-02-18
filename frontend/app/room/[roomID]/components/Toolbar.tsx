interface Props {
  color: string;
  setColor: (c: string) => void;
  brushSize: number;
  setBrushSize: (n: number) => void;
}

export default function Toolbar({
  color,
  setColor,
  brushSize,
  setBrushSize,
}: Props) {
  return (
    <div className="absolute left-6 top-1/2 -translate-y-1/2 bg-[#1e293b] p-4 rounded-2xl shadow-xl flex flex-col gap-4 text-white">
      <input
        type="color"
        value={color}
        onChange={(e) => setColor(e.target.value)}
        className="w-10 h-10 cursor-pointer"
      />

      <div className="flex flex-col items-center">
        <span className="text-xs mb-2">Size</span>
        <input
          type="range"
          min="1"
          max="20"
          value={brushSize}
          onChange={(e) => setBrushSize(Number(e.target.value))}
        />
      </div>
    </div>
  );
}
