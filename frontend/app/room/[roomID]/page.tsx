"use client";

import { useRef, useState } from "react";
import { useParams } from "next/navigation";

import Navbar from "./components/Navbar";
import Toolbar from "./components/Toolbar";
import CanvasBoard from "./components/CanvasBoard";

import { useSocket } from "./hooks/useSocket";
import { useCanvasResize } from "./hooks/useCanvasResize";

export default function RoomPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);
  const lastPosition = useRef<{ x: number; y: number } | null>(null);

  const strokesRef = useRef<any[]>([]);
  const redoStackRef = useRef<any[]>([]);
  const currentStrokeRef = useRef<any[]>([]);

  const params = useParams();
  const roomID = params?.roomID as string;

  const [color, setColor] = useState("black");
  const [brushSize, setBrushSize] = useState(2);

  // ================================
  // Drawing Functions (UNCHANGED)
  // ================================

  const drawLine = (data: any) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.strokeStyle = data.color;
    ctx.lineWidth = data.size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.imageSmoothingEnabled = true;

    ctx.beginPath();
    ctx.moveTo(data.prevX, data.prevY);
    ctx.lineTo(data.x, data.y);
    ctx.stroke();
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const redrawCanvas = () => {
    clearCanvas();

    strokesRef.current.forEach((stroke) => {
      stroke.forEach((segment: any) => {
        drawLine(segment);
      });
    });
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    isDrawing.current = true;
    currentStrokeRef.current = [];

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    lastPosition.current = { x, y };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (!lastPosition.current) {
      lastPosition.current = { x, y };
      return;
    }

    const { x: prevX, y: prevY } = lastPosition.current;

    const drawData = {
      roomID,
      x,
      y,
      prevX,
      prevY,
      color,
      size: brushSize,
    };

    currentStrokeRef.current.push(drawData);
    drawLine(drawData);

    socketRef.current?.emit("draw-segment", drawData);

    lastPosition.current = { x, y };
  };

  const handleMouseUp = () => {
    isDrawing.current = false;
    lastPosition.current = null;

    if (currentStrokeRef.current.length === 0) return;

    const stroke = currentStrokeRef.current;

    strokesRef.current.push(stroke);
    redoStackRef.current = [];
    redrawCanvas();

    socketRef.current?.emit("stroke-complete", {
      roomID,
      stroke,
    });

    currentStrokeRef.current = [];
  };

  const handleUndoLocal = () => {
    if (strokesRef.current.length === 0) return;

    const lastStroke = strokesRef.current.pop();
    redoStackRef.current.push(lastStroke);

    redrawCanvas();
  };

  const handleRedoLocal = () => {
    if (redoStackRef.current.length === 0) return;

    const stroke = redoStackRef.current.pop();
    strokesRef.current.push(stroke);

    redrawCanvas();
  };

  // ================================
  // Custom Hooks (Moved Logic)
  // ================================

  const socketRef = useSocket({
    roomID,
    drawLine,
    redrawCanvas,
    clearCanvas,
    handleUndoLocal,
    handleRedoLocal,
    strokesRef,
    redoStackRef,
  });

  useCanvasResize(canvasRef, redrawCanvas);

  // ================================
  // UI
  // ================================

  return (
    <div className="h-screen w-screen bg-[#0f172a] flex flex-col">
      <Navbar
        roomID={roomID}
        onUndo={() => socketRef.current?.emit("undo", { roomID })}
        onRedo={() => socketRef.current?.emit("redo", { roomID })}
        onClear={() => socketRef.current?.emit("clear-board", { roomID })}
      />

      <div className="flex-1 relative">
        <Toolbar
          color={color}
          setColor={setColor}
          brushSize={brushSize}
          setBrushSize={setBrushSize}
        />

        <CanvasBoard
          canvasRef={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
        />
      </div>
    </div>
  );
}
