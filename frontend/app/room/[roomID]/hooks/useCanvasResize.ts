import { useEffect } from "react";

export function useCanvasResize(
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  redrawCanvas: () => void
)
 {
  useEffect(() => {
    const resizeCanvas = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight - 80;
      

      redrawCanvas();
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    return () => window.removeEventListener("resize", resizeCanvas);
  }, [canvasRef, redrawCanvas]);
}
