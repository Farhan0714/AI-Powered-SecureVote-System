import React, { useEffect, useRef, useState } from 'react';
import * as faceapi from '@vladmandic/face-api';

const MODEL_URL = 'https://cdn.jsdelivr.net/gh/justadudewhohacks/face-api.js@0.22.2/weights';

const LIVENESS_SAMPLE_MS = 150;

function getDistance(p1, p2) {
  return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
}

function calculateEAR(eye) {
  const d_v1 = getDistance(eye[1], eye[5]);
  const d_v2 = getDistance(eye[2], eye[4]);
  const d_h = getDistance(eye[0], eye[3]);
  if (d_h === 0) return 0;
  return (d_v1 + d_v2) / (2.0 * d_h);
}

function calculateMAR(positions) {
  const p62 = positions[62];
  const p66 = positions[66];
  const p60 = positions[60];
  const p64 = positions[64];
  if (!p62 || !p66 || !p60 || !p64) return 0;
  const height = getDistance(p62, p66);
  const width = getDistance(p60, p64);
  if (width === 0) return 0;
  return height / width;
}

/**
 * Detects whether eyeglasses or sunglasses are worn on the face.
 * Avoids false positives on bare faces by checking for distinct physical frame signatures:
 * 1. An artificial bridge trough (skin -> dark frame bar -> skin) right over the nasal root.
 * 2. An artificial lower-rim trough (cheek skin -> dark rim bar -> cheek skin) under the eyes.
 * 3. Severe dark-tint lens attenuation (sunglasses).
 */
function detectGlassesOnFace(ctx, landmarks) {
  if (!ctx || !landmarks || !landmarks.positions) return false;
  try {
    const pos = landmarks.positions;
    const p27 = pos[27]; // top nose bridge
    const p39 = pos[39]; // left inner eye
    const p42 = pos[42]; // right inner eye
    const p36 = pos[36]; // left outer eye
    const p45 = pos[45]; // right outer eye

    if (!p27 || !p39 || !p42 || !p36 || !p45) return false;

    const w = ctx.canvas.width;
    const h = ctx.canvas.height;

    // Helper to read luminance (0-255) at coordinates
    const getLum = (x, y) => {
      const rx = Math.max(0, Math.min(w - 1, Math.round(x)));
      const ry = Math.max(0, Math.min(h - 1, Math.round(y)));
      const p = ctx.getImageData(rx, ry, 1, 1).data;
      return 0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2];
    };

    // --- Signature 1: Nasal Bridge Bar Trough Check ---
    // A real eyeglass bridge is a narrow horizontal structure between inner eye corners.
    // In a vertical slice down the center of the nasal bridge (midX), there is skin above,
    // a narrow dip where the frame sits, and skin below.
    const midX = Math.round((p39.x + p42.x) / 2);
    const startY = Math.round(p27.y - 12);
    let bridgeTroughCount = 0;

    // Test 3 vertical columns across the central nasal bridge
    for (const offset of [-3, 0, 3]) {
      const colX = midX + offset;
      if (colX < 0 || colX >= w) continue;

      const profile = [];
      for (let y = startY; y <= startY + 24; y += 2) {
        profile.push(getLum(colX, y));
      }

      if (profile.length >= 8) {
        const topSkin = (profile[0] + profile[1] + profile[2]) / 3;
        const botSkin = (profile[profile.length - 1] + profile[profile.length - 2] + profile[profile.length - 3]) / 3;
        const midMin = Math.min(...profile.slice(2, -2));

        // True physical frame bar: skin above AND below are distinctly brighter than the bar trough
        if (topSkin - midMin > 52 && botSkin - midMin > 42) {
          bridgeTroughCount++;
        }
      }
    }
    const hasBridgeBar = bridgeTroughCount >= 2;

    // --- Signature 2: Lower Eye Orbital Frame Trough Check ---
    // Underneath the lower eyelid (about 12-25px down onto the upper cheek),
    // an eyeglass rim creates a narrow horizontal bar with cheek skin above & below.
    let lowerRimCount = 0;
    const checkLowerRim = (pOuter, pInner, pLid) => {
      if (!pOuter || !pInner || !pLid) return false;
      const eyeMidX = Math.round((pOuter.x + pInner.x) / 2);
      const startCheckY = Math.round(pLid.y + 4);
      const profile = [];
      for (let y = startCheckY; y <= startCheckY + 24; y += 2) {
        profile.push(getLum(eyeMidX, y));
      }
      if (profile.length >= 8) {
        const topSkin = (profile[0] + profile[1]) / 2;
        const botSkin = (profile[profile.length - 1] + profile[profile.length - 2]) / 2;
        const midMin = Math.min(...profile.slice(2, -2));
        if (topSkin - midMin > 48 && botSkin - midMin > 38) {
          return true;
        }
      }
      return false;
    };

    if (pos[41] && checkLowerRim(p36, p39, pos[41])) lowerRimCount++;
    if (pos[46] && checkLowerRim(pos[42], p45, pos[46])) lowerRimCount++;
    const hasLowerRims = lowerRimCount >= 2;

    // --- Signature 3: Sunglasses / Dark Tinted Lenses Check ---
    const foreheadY = Math.max(0, Math.round(pos[19].y - 18));
    const foreheadLum = (getLum(midX, foreheadY) + getLum(midX - 10, foreheadY) + getLum(midX + 10, foreheadY)) / 3;
    const leftEyeLum = (getLum(p39.x - 8, p39.y) + getLum((p36.x + p39.x) / 2, p39.y)) / 2;
    const rightEyeLum = (getLum(p42.x + 8, p42.y) + getLum((p42.x + p45.x) / 2, p42.y)) / 2;
    const isSunglasses = (foreheadLum - leftEyeLum > 75) && (foreheadLum - rightEyeLum > 75);

    // Glasses confirmed only when physical structural frame signatures or dark lenses are verified
    return (hasBridgeBar && hasLowerRims) || (bridgeTroughCount >= 3) || isSunglasses;
  } catch (e) {
    return false;
  }
}

/**
 * Checks if face region has adequate, clear illumination.
 */
function analyzeLighting(ctx, box) {
  if (!ctx || !box) return { ok: true, avgLum: 128 };
  try {
    const bx = Math.max(0, Math.round(box.x));
    const by = Math.max(0, Math.round(box.y));
    const bw = Math.min(ctx.canvas.width - bx, Math.round(box.width));
    const bh = Math.min(ctx.canvas.height - by, Math.round(box.height));

    if (bw <= 0 || bh <= 0) return { ok: true, avgLum: 128 };

    const img = ctx.getImageData(bx, by, bw, bh);
    const data = img.data;
    let sum = 0, count = 0;
    const step = 16;
    for (let i = 0; i < data.length; i += step) {
      sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      count++;
    }
    const avgLum = count > 0 ? sum / count : 128;
    const ok = avgLum >= 55 && avgLum <= 225;
    const reason = avgLum < 55 ? 'too_dark' : avgLum > 225 ? 'too_bright' : 'ok';
    return { ok, avgLum, reason };
  } catch (e) {
    return { ok: true, avgLum: 128 };
  }
}

let modelsLoadedPromise = null;
function loadModels() {
  if (!modelsLoadedPromise) {
    modelsLoadedPromise = Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
    ]);
  }
  return modelsLoadedPromise;
}

export default function FaceCapture({ onCapture, label = 'Face Verification' }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const livenessIntervalRef = useRef(null);
  const eyesOpenRef = useRef(true);
  const baselineEarRef = useRef(0.28);
  const earHistoryRef = useRef([]);

  const [status, setStatus] = useState('off');
  const [error, setError] = useState('');
  const [captured, setCaptured] = useState(null);
  const [livenessVerified, setLivenessVerified] = useState(false);
  const [livenessProgress, setLivenessProgress] = useState(0);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isFaceDetected, setIsFaceDetected] = useState(false);
  const [glassesDetected, setGlassesDetected] = useState(false);
  const [lightingWarning, setLightingWarning] = useState('');

  const turnLeftRef = useRef(false);
  const turnRightRef = useRef(false);
  const consecutiveGlassesRef = useRef(0);
  const consecutiveCleanRef = useRef(0);
  const glassesDetectedRef = useRef(false);
  const [currentRatio, setCurrentRatio] = useState(1.0);
  const [guidanceText, setGuidanceText] = useState('Position your face inside the oval.');
  const trackingActiveRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    async function start() {
      if (!isCameraActive) {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(t => t.stop());
          streamRef.current = null;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = null;
        }
        if (livenessIntervalRef.current) {
          clearInterval(livenessIntervalRef.current);
        }
        setStatus('off');
        setIsFaceDetected(false);
        return;
      }

      try {
        setStatus('loading');
        setError('');
        await loadModels();

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 320 }, height: { ideal: 240 } }
        });
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setStatus('ready');
        startLivenessTracking();
      } catch (err) {
        console.error('Camera or face-api model load error:', err);
        setError(`Could not access camera or load face models (${err.message || err.name || 'Unknown error'}). Please check camera permissions, connections, and secure HTTPS/localhost context.`);
        setStatus('error');
      }
    }
    start();

    return () => {
      cancelled = true;
      trackingActiveRef.current = false;
      streamRef.current?.getTracks().forEach(t => t.stop());
      if (livenessIntervalRef.current) clearInterval(livenessIntervalRef.current);
    };

  }, [isCameraActive]);

  function startLivenessTracking() {
    setLivenessProgress(0);
    setIsFaceDetected(false);
    setGuidanceText('👤 Position face inside the oval. Turn head LEFT.');
    turnLeftRef.current = false;
    turnRightRef.current = false;
    trackingActiveRef.current = true;

    async function scanFrame() {
      if (!trackingActiveRef.current || livenessVerified || !videoRef.current) return;

      try {
        const detection = await faceapi
          .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 }))
          .withFaceLandmarks();

        if (!detection) {
          setIsFaceDetected(false);
          setGuidanceText('👤 Position your face inside the oval.');
          if (trackingActiveRef.current) setTimeout(scanFrame, 120);
          return;
        }

        setIsFaceDetected(true);

        let isFrameGlasses = false;
        // Analyze glasses and lighting on the current frame
        try {
          const canvas = canvasRef.current;
          if (canvas && videoRef.current) {
            canvas.width = videoRef.current.videoWidth || 320;
            canvas.height = videoRef.current.videoHeight || 240;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);

            isFrameGlasses = detectGlassesOnFace(ctx, detection.landmarks);
            const lightInfo = analyzeLighting(ctx, detection.detection.box);

            if (isFrameGlasses) {
              consecutiveGlassesRef.current++;
              consecutiveCleanRef.current = 0;
              if (consecutiveGlassesRef.current >= 3) {
                glassesDetectedRef.current = true;
                setGlassesDetected(true);
              }
            } else {
              consecutiveCleanRef.current++;
              if (consecutiveCleanRef.current >= 2) {
                consecutiveGlassesRef.current = 0;
                glassesDetectedRef.current = false;
                setGlassesDetected(false);
              }
            }

            if (!lightInfo.ok) {
              setLightingWarning(lightInfo.reason === 'too_dark' ? 'Face area is too dark' : 'Too much glare/overexposure');
            } else {
              setLightingWarning('');
            }
          }
        } catch (scanErr) {
          // ignore transient canvas reading errors
        }

        // STRICT LOCK: If glasses are detected, halt all tracking, reset liveness, and block proceeding!
        if (glassesDetectedRef.current) {
          turnLeftRef.current = false;
          turnRightRef.current = false;
          setLivenessProgress(0);
          setLivenessVerified(false);
          setGuidanceText('👓 Glasses detected on eyes! Please remove your glasses first to proceed.');
          onCapture(null);
          if (trackingActiveRef.current) {
            setTimeout(scanFrame, 120);
          }
          return;
        }

        const nose = detection.landmarks.getNose();
        const leftEye = detection.landmarks.getLeftEye();
        const rightEye = detection.landmarks.getRightEye();

        if (nose && nose.length > 3 && leftEye && leftEye.length > 0 && rightEye && rightEye.length > 3) {
          const noseTip = nose[3];
          const leftEyeCorner = leftEye[0];
          const rightEyeCorner = rightEye[3];

          const distL = getDistance(noseTip, leftEyeCorner);
          const distR = getDistance(noseTip, rightEyeCorner);

          if (distL > 0 && distR > 0) {
            const ratioL = distL / distR;
            const ratioR = distR / distL;

            if (!turnLeftRef.current && ratioL > 1.45) {
              turnLeftRef.current = true;
              setLivenessProgress(prev => prev + 0.5);
              console.log('Head turn LEFT detected!');
            }
            if (!turnRightRef.current && ratioR > 1.45) {
              turnRightRef.current = true;
              setLivenessProgress(prev => prev + 0.5);
              console.log('Head turn RIGHT detected!');
            }

            setCurrentRatio(ratioL > ratioR ? ratioL : ratioR);

            if (turnLeftRef.current && turnRightRef.current) {
              setLivenessVerified(true);
              setLivenessProgress(1.0);
              setGuidanceText('✅ Head turns verified! Liveness confirmed.');
              trackingActiveRef.current = false;
              return;
            } else if (turnLeftRef.current) {
              setGuidanceText('🔄 Left turn detected! Now turn head RIGHT.');
            } else if (turnRightRef.current) {
              setGuidanceText('🔄 Right turn detected! Now turn head LEFT.');
            } else {
              setGuidanceText('👤 Turn your head LEFT first, then RIGHT.');
            }
          }
        }
      } catch (err) {
        console.error('Frame scan error:', err);
      }

      if (trackingActiveRef.current && !livenessVerified) {
        setTimeout(scanFrame, 80);
      }
    }

    scanFrame();
  }

  const capture = async () => {
    if (!videoRef.current) return;
    setStatus('scanning');
    setError('');
    try {
      const detection = await faceapi
        .detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 }))
        .withFaceLandmarks()
        .withFaceDescriptor();

      if (!detection) {
        setError('No face detected. Please center your face in the frame and try again.');
        setStatus('ready');
        return;
      }

      const canvas = canvasRef.current;
      canvas.width = videoRef.current.videoWidth || 320;
      canvas.height = videoRef.current.videoHeight || 240;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);

      const hasGlasses = detectGlassesOnFace(ctx, detection.landmarks);
      const lightInfo = analyzeLighting(ctx, detection.detection.box);

      if (hasGlasses && glassesDetectedRef.current) {
        setGlassesDetected(true);
        setError('👓 Glasses detected on face! You cannot proceed until glasses have been removed.');
        setStatus('ready');
        onCapture(null);
        return;
      }

      if (!lightInfo.ok) {
        setLightingWarning(lightInfo.reason === 'too_dark' ? 'Face area is too dark' : 'Too much glare/overexposure');
        setError('💡 Poor lighting detected! Please ensure you are in a well-lit area where your face is clearly visible.');
        setStatus('ready');
        return;
      }

      // Crop strictly to facial region (above eyebrows to chin, cheek to cheek) with 20% margin
      // This ensures clothing/collars/shirts are NOT part of the facial image
      const box = detection.detection.box;
      const padX = box.width * 0.18;
      const padY = box.height * 0.22;
      const cropX = Math.max(0, box.x - padX);
      const cropY = Math.max(0, box.y - padY);
      const cropW = Math.min(canvas.width - cropX, box.width + 2 * padX);
      const cropH = Math.min(canvas.height - cropY, box.height + 2 * padY);

      const faceCropCanvas = document.createElement('canvas');
      faceCropCanvas.width = 280;
      faceCropCanvas.height = 280;
      const faceCtx = faceCropCanvas.getContext('2d');
      faceCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, 280, 280);

      const image = faceCropCanvas.toDataURL('image/jpeg', 0.92);
      const descriptor = Array.from(detection.descriptor);

      setCaptured(image);
      setStatus('captured');
      onCapture({ descriptor, image, livenessVerified });
    } catch (err) {
      setError('Face capture failed. Please try again.');
      setStatus('ready');
    }
  };

  const retake = () => {
    setCaptured(null);
    setStatus('ready');
    setLivenessVerified(false);
    setLivenessProgress(0);
    turnLeftRef.current = false;
    turnRightRef.current = false;
    consecutiveGlassesRef.current = 0;
    consecutiveCleanRef.current = 0;
    glassesDetectedRef.current = false;
    setGlassesDetected(false);
    onCapture(null);

    // Keep camera active and immediately play feed without black screen
    if (videoRef.current) {
      if (streamRef.current && videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
      }
      videoRef.current.play().catch(() => {});
    }
    startLivenessTracking();
  };

  return (
    <div className="face-capture">
      <p className="form-label">{label}</p>
      {error && <div className="alert alert-error"><div className="alert-icon">❌</div><div>{error}</div></div>}

      {/* Captured Preview View */}
      {captured && (
        <div className="face-capture-preview" style={{ textAlign: 'center', padding: 'var(--space-4)', background: 'var(--gray-50)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--gray-200)', marginBottom: 'var(--space-3)' }}>
          <img
            src={captured}
            alt="Captured face biometric"
            style={{ width: '180px', height: '180px', objectFit: 'cover', borderRadius: 'var(--radius-md)', margin: '0 auto', display: 'block', border: '2.5px solid var(--success)', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}
          />
          <p className="liveness-status" style={{ color: 'var(--success)', fontWeight: 600, margin: 'var(--space-3) 0 var(--space-2)' }}>
            ✅ Face Biometrics Captured & Liveness Verified
          </p>
          <button type="button" className="btn btn-secondary btn-sm" onClick={retake} style={{ marginTop: 'var(--space-1)' }}>
            🔄 Retake Face Scan
          </button>
        </div>
      )}

      {/* Live Video Camera View - Kept mounted in DOM so retake never shows black screen */}
      <div style={{ display: captured ? 'none' : 'block' }}>
        {!isCameraActive ? (
          <div className="camera-placeholder" style={{
            height: '200px',
            background: 'var(--gray-50)',
            borderRadius: 'var(--radius-lg)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1.5px dashed var(--gray-300)',
            padding: 'var(--space-4)',
            textAlign: 'center',
            margin: 'var(--space-2) 0'
          }}>
            <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem', marginBottom: 'var(--space-3)' }}>
              Camera is currently turned off. Turn it on to capture your face.
            </p>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setIsCameraActive(true)}>
              📷 Turn Camera On
            </button>
          </div>
        ) : (
          <div className="face-capture-live">
            <div className="face-video-container" style={{ position: 'relative', display: 'inline-block', maxWidth: '320px', width: '100%', margin: '0 auto', borderRadius: 'var(--radius-lg)', overflow: 'hidden' }}>
              <video ref={videoRef} muted playsInline className="face-video" style={{ display: 'block' }} />
              <div
                className={`face-overlay-oval ${glassesDetected ? 'glasses-warning' : livenessVerified ? 'verified' : isFaceDetected ? 'detected' : ''}`}
                style={glassesDetected ? { borderColor: 'var(--error)', borderWidth: '3px', boxShadow: '0 0 0 9999px rgba(239, 68, 68, 0.35)' } : {}}
              />
            </div>

            {glassesDetected && (
              <div className="alert alert-error" style={{ margin: 'var(--space-2) 0', textAlign: 'left', fontSize: '0.85rem' }}>
                <span className="alert-icon">👓</span>
                <div>
                  <strong>Glasses Detected on Face:</strong> You cannot proceed with face verification until your glasses have been removed. Please remove your glasses and face the camera in good lighting.
                </div>
              </div>
            )}

            {lightingWarning && (
              <div className="alert alert-warning" style={{ margin: 'var(--space-2) 0', textAlign: 'left', fontSize: '0.85rem' }}>
                <span className="alert-icon">💡</span>
                <div>
                  <strong>Poor Lighting ({lightingWarning}):</strong> Please ensure you are in a well-lit area where your face is clearly visible.
                </div>
              </div>
            )}

            {status === 'ready' && (
              <div className="liveness-hint" style={{ marginTop: 'var(--space-3)', textAlign: 'center' }}>
                {!livenessVerified ? (
                  <>
                    <p style={{ fontWeight: 700, color: glassesDetected ? 'var(--error)' : isFaceDetected ? 'var(--primary-600)' : 'var(--gray-500)', margin: 'var(--space-1) 0', minHeight: '24px' }}>
                      {guidanceText}
                    </p>
                    <div className="liveness-bar" style={{ height: '8px', background: 'var(--gray-200)', borderRadius: 'var(--radius-full)', overflow: 'hidden', margin: 'var(--space-2) 0' }}>
                      <div
                        className="liveness-bar-fill"
                        style={{
                          height: '100%',
                          transition: 'all 0.1s ease',
                          width: `${livenessProgress * 100}%`,
                          backgroundColor: glassesDetected ? 'var(--error)' : livenessProgress >= 1.0 ? 'var(--success)' : 'var(--primary-500)'
                        }}
                      />
                    </div>
                    {isFaceDetected && !glassesDetected && (
                      <span style={{ fontSize: '0.75rem', color: 'var(--gray-400)', display: 'block', marginTop: 'var(--space-1)' }}>
                        Turn status: {turnLeftRef.current ? '✅ Left turn' : '❌ Left turn'} &middot; {turnRightRef.current ? '✅ Right turn' : '❌ Right turn'} (Max ratio: {currentRatio.toFixed(2)} / Need 1.45)
                      </span>
                    )}
                    {glassesDetected && (
                      <span style={{ fontSize: '0.75rem', color: 'var(--error)', fontWeight: 600, display: 'block', marginTop: 'var(--space-1)' }}>
                        🔒 Camera locked until glasses are removed
                      </span>
                    )}
                  </>
                ) : (
                  <p className="liveness-status" style={{ color: 'var(--success)', fontWeight: 600, margin: 'var(--space-1) 0' }}>
                    ✅ Liveness verified! You can now capture.
                  </p>
                )}
              </div>
            )}

            <div style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-3)', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={capture}
                disabled={status === 'loading' || status === 'scanning' || status === 'error' || !livenessVerified || glassesDetected || !!lightingWarning}
              >
                {status === 'loading' && '⏳ Loading camera...'}
                {glassesDetected && '👓 Remove glasses to proceed'}
                {!glassesDetected && lightingWarning && '💡 Adjust lighting to capture'}
                {!glassesDetected && !lightingWarning && status === 'ready' && !livenessVerified && '🔄 Turn head to unlock'}
                {!glassesDetected && !lightingWarning && status === 'ready' && livenessVerified && '📸 Capture Face'}
                {status === 'scanning' && '🔍 Scanning...'}
                {status === 'error' && '⚠️ Camera Error'}
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setIsCameraActive(false)}>
                🔌 Turn Camera Off
              </button>
            </div>
          </div>
        )}
      </div>
      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </div>
  );
}
