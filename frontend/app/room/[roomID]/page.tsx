"use client";

import { useRef, useState, useCallback, useEffect } from "react";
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
  const selectedTextIdRef = useRef<string | null>(null);
  const isDraggingTextRef = useRef(false);
  const dragOffsetRef = useRef({ x: 0, y: 0 });

  type Tool = "pen" | "eraser" | "text" | "select";
  type Interaction = "idle" | "drawing" | "dragging-text";

  const [tool, setTool] = useState<Tool>("pen");

  const interactionRef = useRef<Interaction>("idle");

useEffect(() => {
  interactionRef.current = "idle";
  isDrawing.current = false;

  selectedTextIdRef.current = null;
  redrawCanvas();
}, [tool]);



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
  ctx.save();  

  ctx.globalCompositeOperation = "source-over";
  ctx.lineWidth = 1;              
  ctx.strokeStyle = "#2563eb";   
  ctx.setLineDash([6, 4]);        

  ctx.strokeRect(
    item.x - 4,
    item.y - item.size,
    item.width + 8,
    item.height + 8
  );

  ctx.restore();  
}
      }
    });
  }, [drawLine]);


  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
  const canvas = canvasRef.current;
  if (!canvas) return;

  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  if (tool === "pen" || tool === "eraser") {
    interactionRef.current = "drawing";
    isDrawing.current = true;
    currentStrokeRef.current = [];
    lastPosition.current = { x, y };
    return;
  }

  if (tool === "text") {

  const clickedText = strokesRef.current.find(
    (item) =>
      item.type === "text" &&
      x >= item.x &&
      x <= item.x + item.width &&
      y >= item.y - item.height &&
      y <= item.y
  );

  if (clickedText) return;

  const text = prompt("Enter text:");
  if (!text) return;

    const textData = {
      id: Date.now().toString(),
      type: "text",
      x,
      y,
      text,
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

  if (tool === "select") {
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
      interactionRef.current = "dragging-text";
      dragOffsetRef.current = {
        x: x - clickedText.x,
        y: y - clickedText.y,
      };
      redrawCanvas();
    }

    return;
  }
};


  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
  const canvas = canvasRef.current;
  if (!canvas) return;

  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  if (interactionRef.current === "drawing") {
    if (!lastPosition.current) return;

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
    return;
  }

  if (interactionRef.current === "dragging-text") {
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
};


 const handleMouseUp = () => {
 
  if (interactionRef.current === "drawing") {
    isDrawing.current = false;
    interactionRef.current = "idle";

    if (currentStrokeRef.current.length > 0) {
      const stroke = currentStrokeRef.current;

      strokesRef.current.push(stroke);
      redrawCanvas();

      socketRef.current?.emit("stroke-complete", {
        roomID,
        stroke,
      });

      currentStrokeRef.current = [];
    }

    return;
  }

 if (interactionRef.current === "dragging-text") {

  const textObj = strokesRef.current.find(
    (item) =>
      item.type === "text" &&
      item.id === selectedTextIdRef.current
  );

  if (textObj) {
    socketRef.current?.emit("move-text", {
      roomID,
      textId: textObj.id,
      x: textObj.x,
      y: textObj.y,
    });
  }

  interactionRef.current = "idle";
  selectedTextIdRef.current = null;
  redrawCanvas();
  return;
}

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
  if (tool !== "select") return;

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

  if (!clickedText) return;

  const updated = prompt("Edit text:", clickedText.text);
  if (updated === null) return;

  clickedText.text = updated;

  redrawCanvas();
  socketRef.current?.emit("update-text", {
    roomID,
    textId: clickedText.id,
    newText: updated,
  });
};


const handleMouseLeave = () => {
  interactionRef.current = "idle";
  isDrawing.current = false;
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
          onMouseLeave={handleMouseLeave}
        />
      </div>
    </div>
  );
}