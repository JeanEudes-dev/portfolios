"use client";

import { useEffect, useRef } from "react";
import { startMotion } from "@/lib/motion";

/** Decorative layers plus the one effect that drives every scroll animation on the page. */
export default function Motion() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => (canvas.current ? startMotion(canvas.current) : undefined), []);

  return (
    <div aria-hidden="true">
      <canvas id="fx" ref={canvas} />
      <div className="grain" />
      <div className="bar" />
      <div className="cursor" />
    </div>
  );
}
