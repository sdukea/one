"use client";

import { Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setMotion, useMotion, useSystemStill } from "@/lib/client/motion";

/** Stops every moving picture, here and on later visits. */
export function MotionToggle({ className }: { className?: string }) {
  const moving = useMotion();
  if (useSystemStill()) return null;
  return (
    <Button variant="secondary" size="sm" className={className} onClick={() => setMotion(!moving)}>
      {moving ? <Pause aria-hidden /> : <Play aria-hidden />}{moving ? "Pause motion" : "Play motion"}
    </Button>
  );
}
