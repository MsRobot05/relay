import { useEffect, useRef, useState } from "react";
import { FilesetResolver, PoseLandmarker } from "@mediapipe/tasks-vision";

const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm";
const MODEL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

// angle at point b, in degrees
function angle(a, b, c) {
  const r = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  const d = Math.abs((r * 180) / Math.PI);
  return d > 180 ? 360 - d : d;
}

export default function CameraCounter({ onRep }) {
  const video = useRef(null);
  const repRef = useRef(onRep);
  const [hint, setHint] = useState("Loading AI coach...");
  repRef.current = onRep;

  useEffect(() => {
    let stopped = false, frame, stream, model;
    let lowest = 180, lastTime = -1;

    function loop() {
      if (stopped) return;
      const v = video.current;
      if (v.currentTime !== lastTime) {
        lastTime = v.currentTime;
        const p = model.detectForVideo(v, performance.now()).landmarks[0];
        const seen = (ids) => p && ids.every((i) => p[i].visibility > 0.5);
        const leg = seen([23, 25, 27]) ? [23, 25, 27] : seen([24, 26, 28]) ? [24, 26, 28] : null;
        if (!leg) setHint("Step back so I can see hips to feet");
        else {
          // video pixels, so the angle isn't distorted by the frame shape
          const [a, b, c] = leg.map((i) => ({ x: p[i].x * v.videoWidth, y: p[i].y * v.videoHeight }));
          const knee = angle(a, b, c);
          lowest = Math.min(lowest, knee);
          if (knee > 160) {
            if (lowest < 110) { repRef.current(); setHint("Nice rep!"); }
            else if (lowest < 140) setHint("Try going a little lower");
            lowest = 180;
          } else if (knee < 110) setHint("Good depth, now stand up");
        }
      }
      frame = requestAnimationFrame(loop);
    }

    async function start() {
      try {
        const files = await FilesetResolver.forVisionTasks(WASM);
        model = await PoseLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: MODEL },
          runningMode: "VIDEO",
        });
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
        if (stopped) return cleanup();
        video.current.srcObject = stream;
        await video.current.play();
        setHint("Stand sideways, full body in view");
        loop();
      } catch {
        if (!stopped) setHint("Camera unavailable. Use tap counting below.");
      }
    }

    function cleanup() {
      stream?.getTracks().forEach((t) => t.stop());
      model?.close();
      model = null;
    }

    start();
    return () => { stopped = true; cancelAnimationFrame(frame); cleanup(); };
  }, []);

  return (
    <div className="camera">
      <video ref={video} muted playsInline />
      <p>{hint}</p>
    </div>
  );
}