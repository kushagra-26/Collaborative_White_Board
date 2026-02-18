import { useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";

interface Props {
    roomID: string;
    drawLine: (data: any) => void;
    redrawCanvas: () => void;
    clearCanvas: () => void;
    handleUndoLocal: () => void;
    handleRedoLocal: () => void;
    strokesRef: any;
    redoStackRef: any;
}

export function useSocket({
    roomID,
    drawLine,
    redrawCanvas,
    clearCanvas,
    handleUndoLocal,
    handleRedoLocal,
    strokesRef,
    redoStackRef,
}: Props) {
    const socketRef = useRef<Socket | null>(null);
    const roomIdRef = useRef<string>("");

    useEffect(() => {
        if (!roomID) return;

        roomIdRef.current = roomID;

        const socket = io("http://localhost:3000", {
            transports: ["websocket"],
        });

        socketRef.current = socket;

        socket.on("connect", () => {
            socket.emit("join-room", { roomID });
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
            strokesRef.current = [];
            redoStackRef.current = [];
            clearCanvas();
        });

        socket.on("undo-action", handleUndoLocal);
        socket.on("redo-action", handleRedoLocal);


        socket.on("text-added", ({ textData, senderId }) => {
            if (socket.id === senderId) return;

            strokesRef.current.push(textData);
            redrawCanvas();
        });

        socket.on("text-updated", ({ textId, newText, senderId }) => {
            if (socket.id === senderId) return;

            const textObj = strokesRef.current.find(
                (item: any) => item.id === textId
            );

            if (textObj) {
                textObj.text = newText;
                redrawCanvas();
            }
        });

        socket.on("text-moved", ({ textId, x, y, senderId }) => {
  if (socket.id === senderId) return;

  const textObj = strokesRef.current.find(
    (item: any) =>
      item.type === "text" &&
      item.id === textId
  );

  if (textObj) {
    textObj.x = x;
    textObj.y = y;
    redrawCanvas();
  }
});



        return () => {
            socket.disconnect();
        };
    }, [roomID]);

    return socketRef;
}
