"use client";

import { useRef, useState, useCallback } from "react";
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
  const [tool, setTool] = useState<"pen" | "eraser" | "text">("pen");
  const selectedTextIdRef = useRef<string | null>(null);
  const isDraggingTextRef = useRef(false);
  const dragOffsetRef = useRef({ x: 0, y: 0 });



  const drawLine = useCallback((data: any) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = data.size;

    if (data.tool === "eraser") {
      ctx.globalCompositeOperation = "destination-out";
    } else {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = data.color;
    }

    ctx.beginPath();
    ctx.moveTo(data.prevX, data.prevY);
    ctx.lineTo(data.x, data.y);
    ctx.stroke();
  }, []);


  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    strokesRef.current.forEach((item) => {

      
      if (Array.isArray(item)) {
        item.forEach((segment) => {
          drawLine(segment);
        });
      }

          
      else if (item.type === "text") {
        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = item.color;
        ctx.font = `${item.size}px Arial`;
        ctx.fillText(item.text, item.x, item.y);

        const metrics = ctx.measureText(item.text);
        item.width = metrics.width;
        item.height = item.size;

        ctx.fillText(item.text, item.x, item.y);

          if (selectedTextIdRef.current === item.id) {
          ctx.strokeStyle = "blue";
          ctx.strokeRect(
            item.x - 5,
            item.y - item.size,
            item.width + 10,
            item.height + 10
          );
        }
      }
    });
  }, [drawLine]);


  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    isDrawing.current = true;
    currentStrokeRef.current = [];

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    lastPosition.current = { x, y };
    if (tool === "text") {
  const canvas = canvasRef.current;
  if (!canvas) return;

  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

      
  const clickedText = strokesRef.current.find(
    (item) =>
      item.type === "text" &&
      x >= item.x &&
      x <= item.x + item.width &&
      y >= item.y - item.height &&
      y <= item.y
  );

  if (clickedText) {
    selectedTextIdRef.current = clickedText.id;
    isDraggingTextRef.current = true;
    dragOffsetRef.current = {
      x: x - clickedText.x,
      y: y - clickedText.y,
    };
    redrawCanvas();
    return;
  }

    const newText = prompt("Enter text:");
  if (!newText) return;

  const textData = {
    id: Date.now().toString(),
    type: "text",
    x,
    y,
    text: newText,
    color,
    size: brushSize * 4,
    width: 0,
    height: 0,
  };

  strokesRef.current.push(textData);
  redrawCanvas();

  socketRef.current?.emit("add-text", {
    roomID,
    textData,
  });

  return;
}


  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (isDraggingTextRef.current && selectedTextIdRef.current) {
  const canvas = canvasRef.current;
  if (!canvas) return;

  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  const textObj = strokesRef.current.find(
    (item) => item.id === selectedTextIdRef.current
  );

  if (textObj) {
    textObj.x = x - dragOffsetRef.current.x;
    textObj.y = y - dragOffsetRef.current.y;
    redrawCanvas();
  }

  return;
}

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
      tool,
    };

    currentStrokeRef.current.push(drawData);
    drawLine(drawData);

    socketRef.current?.emit("draw-segment", drawData);

    lastPosition.current = { x, y };
  };

  const handleMouseUp = () => {
    isDrawing.current = false;
    lastPosition.current = null;
    if (isDraggingTextRef.current) {
  isDraggingTextRef.current = false;
  selectedTextIdRef.current = null;
  return;
}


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

  const handleDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
  const canvas = canvasRef.current;
  if (!canvas) return;

  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  const clickedText = strokesRef.current.find(
    (item) =>
      item.type === "text" &&
      x >= item.x &&
      x <= item.x + item.width &&
      y >= item.y - item.height &&
      y <= item.y
  );

  if (clickedText) {
    const updated = prompt("Edit text:", clickedText.text);
    if (updated !== null) {
      clickedText.text = updated;
      redrawCanvas();
    }
  }
};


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
          tool={tool}
          setTool={setTool}
        />

        <CanvasBoard
          canvasRef={canvasRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onDoubleClick={handleDoubleClick}
        />
      </div>
    </div>
  );
}
