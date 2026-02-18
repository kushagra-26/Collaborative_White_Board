interface Props {
  roomID: string;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
}

export default function Navbar({ roomID, onUndo, onRedo, onClear }: Props) {
  return (
    <div className="flex items-center justify-between px-6 py-4 bg-[#1e293b] shadow-md text-white">
      <h1 className="text-lg font-semibold">Room: {roomID}</h1>

      <div className="flex gap-3">
        <button onClick={onUndo} className="px-4 py-2 bg-blue-600 rounded-lg">
          Undo
        </button>
        <button onClick={onRedo} className="px-4 py-2 bg-green-600 rounded-lg">
          Redo
        </button>
        <button onClick={onClear} className="px-4 py-2 bg-red-600 rounded-lg">
          Clear
        </button>
      </div>
    </div>
  );
}
