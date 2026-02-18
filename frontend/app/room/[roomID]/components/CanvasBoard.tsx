interface Props {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  onMouseDown: React.MouseEventHandler<HTMLCanvasElement>;
  onMouseMove: React.MouseEventHandler<HTMLCanvasElement>;
  onMouseUp: React.MouseEventHandler<HTMLCanvasElement>;
  onDoubleClick: React.MouseEventHandler<HTMLCanvasElement>;
  onMouseLeave: React.MouseEventHandler<HTMLCanvasElement>;
}


export default function CanvasBoard({
  canvasRef,
  onMouseDown,
  onMouseMove,
  onMouseUp,
  onDoubleClick,
onMouseLeave}: Props) {
  return (
    <canvas
      ref={canvasRef}
      className="bg-white rounded-xl shadow-2xl w-full h-full"
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onDoubleClick={onDoubleClick}
onMouseLeave={onMouseLeave}
    />
  );
}
