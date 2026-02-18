"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { io, Socket } from "socket.io-client";


export default function RoomPage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const socketRef = useRef<Socket | null>(null);
  const isDrawing = useRef(false);
  const roomIdRef = useRef<string>("");

  const params = useParams();
  const roomID = params?.roomID as string;
  const lastPosition = useRef<{ x: number; y: number } | null>(null);
  const [color, setColor] = useState("black");
  const [brushSize, setBrushSize] = useState(2);
  const strokesRef = useRef<any[]>([]);
  const redoStackRef = useRef<any[]>([]);
  const currentStrokeRef = useRef<any[]>([]);

  useEffect(() => {
    if (!roomID) {
      console.log("NO ROOM ID FOUND IN PARAMS:", params);
      return;
    }

    roomIdRef.current = roomID;
    console.log("JOINING ROOM:", roomID);

    const socket = io("http://localhost:3000", {
      transports: ["websocket"],
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("CONNECTED:", socket.id);
      socket.emit("join-room", { roomID: roomID });
    });

    socket.on("receive-segment", (data) => {
      drawLine(data);
    });


    socket.on("stroke-added", ({ stroke, senderId }) => {

      if (socket.id === senderId) return;

      strokesRef.current.push(stroke);
      redoStackRef.current = [];
      redrawCanvas();
    });




    socket.on("board-cleared", () => {
      console.log("BOARD CLEARED");

      strokesRef.current = [];
      redoStackRef.current = [];

      clearCanvas();
    });


    socket.on("undo-action", () => {
      console.log("UNDO ACTION RECEIVED");
      handleUndoLocal();
    });

    socket.on("redo-action", () => {
      console.log("REDO ACTION RECEIVED");
      handleRedoLocal();
    });



    return () => {
      socket.disconnect();
    };
  }, [roomID]);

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


  const handleMouseUp = () => {
    isDrawing.current = false;
    lastPosition.current = null;

    if (currentStrokeRef.current.length === 0) return;

    const stroke = currentStrokeRef.current;

    strokesRef.current.push(stroke);
    redoStackRef.current = [];
    redrawCanvas();

    socketRef.current?.emit("stroke-complete", {
      roomID: roomIdRef.current,
      stroke,
    });

    currentStrokeRef.current = [];
  };



  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current) return;
    if (!socketRef.current) return;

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
      roomID: roomIdRef.current,
      x,
      y,
      prevX,
      prevY,
      color,
      size: brushSize,
    };
    currentStrokeRef.current.push(drawData);
    drawLine(drawData);
    socketRef.current.emit("draw-segment", drawData);



    lastPosition.current = { x, y };
  };

  const redrawCanvas = () => {
    clearCanvas();

    strokesRef.current.forEach((stroke) => {
      stroke.forEach((segment: any) => {
        drawLine(segment);
      });
    });
  };

  const handleUndoLocal = () => {
    console.log("Undo called. Stroke count:", strokesRef.current.length);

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



  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };


  return (
    <div className="flex flex-col items-center justify-center h-screen bg-gray-100">
      <h1 className="text-xl font-bold mb-4">Room: {roomID}</h1>
      <input
        type="color"
        value={color}
        onChange={(e) => setColor(e.target.value)}
        className="mb-4"
      />

      <div className="flex flex-col items-center mb-4">
        <label className="mb-1 font-semibold">
          Brush Size: {brushSize}
        </label>

        <input
          type="range"
          min="1"
          max="20"
          value={brushSize}
          onChange={(e) => setBrushSize(Number(e.target.value))}
        />
      </div>


      <button
        onClick={() => {
          // console.log("BUTTON CLICKED");
          if (!socketRef.current) return;

          socketRef.current.emit("clear-board", {
            roomID: roomIdRef.current,

          });
        }}
        className="mb-4 px-4 py-2 bg-red-500 text-white rounded"
      >
        Clear Board
      </button>

      <div className="flex gap-4 mb-4">
        <button
          onClick={() => {
            if (!socketRef.current) return;

            socketRef.current.emit("undo", {
              roomID: roomIdRef.current,
            });
          }}
          className="px-4 py-2 bg-blue-500 text-white rounded"
        >
          Undo
        </button>


        <button
          onClick={() => {
            if (!socketRef.current) return;

            socketRef.current.emit("redo", {
              roomID: roomIdRef.current,
            });
          }}
          className="px-4 py-2 bg-green-500 text-white rounded"
        >
          Redo
        </button>

      </div>


      <canvas
        ref={canvasRef}
        width={800}
        height={500}
        className="border border-black bg-white"
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseMove={handleMouseMove}
      />
    </div>
  );
}


