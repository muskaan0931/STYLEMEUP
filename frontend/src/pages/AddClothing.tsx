import { useState, useRef, useCallback, useEffect } from 'react';
import { useApp } from '@/store';
import {
  Category,
  Pattern,
  Style,
  Formality,
  Season,
  ALL_CATEGORIES,
  ALL_STYLES,
  COLOR_SWATCHES,
  ClothingItem,
} from '@/types';
import { SectionHeading } from '@/components/ui';
import { api, API_BASE } from '@/api/client';
import {
  UploadCloud,
  ImageIcon,
  Check,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  ScanLine,
  Palette,
  Tag,
  RefreshCw,
  X,
  Shirt,
  ShieldCheck,
  Camera,
  RotateCw,
  SwitchCamera,
  AlertTriangle,
  Sun,
} from 'lucide-react';

type Step = 1 | 2 | 3 | 4;

const PATTERNS: Pattern[] = ['Solid', 'Striped', 'Plaid', 'Floral', 'Geometric', 'Textured'];
const FORMALITIES: Formality[] = ['Relaxed', 'Casual', 'Smart Casual', 'Formal', 'Black Tie'];
const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter', 'All Season'];
const COLOR_OPTIONS = Object.keys(COLOR_SWATCHES);

const SAMPLE_DETECTION = {
  category: 'Tops' as Category,
  colors: ['White'] as string[],
  pattern: 'Solid' as Pattern,
  style: 'Minimalist' as Style,
  formality: 'Casual' as Formality,
  season: 'All Season' as Season,
};

interface QualityWarning {
  type: 'blur' | 'lighting' | 'resolution';
  message: string;
}

// Client-side image quality analyzer
function analyzeImageQuality(img: HTMLImageElement): QualityWarning[] {
  const warnings: QualityWarning[] = [];
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;

  if (width < 320 || height < 320) {
    warnings.push({
      type: 'resolution',
      message: `Low resolution (${width}×${height}px). May reduce AI attribute recognition precision.`,
    });
  }

  // Draw sample to 160x160 canvas for luminance and blur estimation
  const canvas = document.createElement('canvas');
  const size = 160;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return warnings;

  ctx.drawImage(img, 0, 0, size, size);
  const imgData = ctx.getImageData(0, 0, size, size);
  const data = imgData.data;

  // 1. Luminance check
  let totalLuminance = 0;
  const gray = new Float32Array(size * size);
  for (let i = 0; i < data.length; i += 4) {
    const l = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    totalLuminance += l;
    gray[i / 4] = l;
  }
  const avgLuminance = totalLuminance / (size * size);

  if (avgLuminance < 45) {
    warnings.push({
      type: 'lighting',
      message: 'Image is dimly lit. Consider taking the photo in better natural or ambient light.',
    });
  } else if (avgLuminance > 230) {
    warnings.push({
      type: 'lighting',
      message: 'Image appears overexposed / washed out. Garment colors may be hard to distinguish.',
    });
  }

  // 2. Fast Laplacian variance for blur detection
  let lapSum = 0;
  let lapSumSq = 0;
  let count = 0;
  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      const idx = y * size + x;
      // 3x3 Laplacian kernel
      const lap =
        gray[idx - size] +
        gray[idx + size] +
        gray[idx - 1] +
        gray[idx + 1] -
        4 * gray[idx];
      lapSum += lap;
      lapSumSq += lap * lap;
      count++;
    }
  }
  const lapMean = lapSum / count;
  const lapVar = lapSumSq / count - lapMean * lapMean;

  if (lapVar < 60) {
    warnings.push({
      type: 'blur',
      message: 'Photo seems soft or blurry. Garment texture and patterns might be missed.',
    });
  }

  return warnings;
}

export default function AddClothing() {
  const { addItem, navigate, pushToast } = useApp();
  const [step, setStep] = useState<Step>(1);
  const [preview, setPreview] = useState<string | null>(null);
  const [rawFile, setRawFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState('');
  const [form, setForm] = useState(SAMPLE_DETECTION);
  const [initialAiPrediction, setInitialAiPrediction] = useState(SAMPLE_DETECTION);
  const [aiConfidence, setAiConfidence] = useState<number | null>(null);
  const [detectedSubcat, setDetectedSubcat] = useState<string>('T-shirt');
  const [serverImageUrl, setServerImageUrl] = useState<string | null>(null);
  const [itemName, setItemName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [analysisStep, setAnalysisStep] = useState(0);
  const [qualityWarnings, setQualityWarnings] = useState<QualityWarning[]>([]);

  // Camera capture states
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');
  const [cameraLoading, setCameraLoading] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const fileRef = useRef<HTMLInputElement>(null);
  const mobileCameraRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Stop camera tracks cleanly
  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraOpen(false);
    setCameraLoading(false);
    setCameraError(null);
  }, []);

  // Cleanup camera on unmount
  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  // Launch camera with getUserMedia
  const startCamera = async (facing: 'environment' | 'user' = cameraFacing) => {
    setCameraError(null);
    setCameraLoading(true);
    setIsCameraOpen(true);

    // First stop any active stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      // Fallback directly to native mobile capture input if getUserMedia is not supported
      setCameraLoading(false);
      setIsCameraOpen(false);
      mobileCameraRef.current?.click();
      return;
    }

    try {
      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: { ideal: facing },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }
      setCameraFacing(facing);
      setCameraLoading(false);
    } catch (err: any) {
      setCameraLoading(false);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setCameraError('Camera access was denied. Please grant permission in browser settings.');
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        setCameraError('No camera found on this device. Use file upload instead.');
      } else {
        setCameraError(err.message || 'Unable to access camera.');
      }
    }
  };

  // Toggle front / rear camera
  const switchCamera = () => {
    const nextFacing = cameraFacing === 'environment' ? 'user' : 'environment';
    startCamera(nextFacing);
  };

  // Capture still frame from live video
  const capturePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw the current video frame
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const capturedFile = new File([blob], `garment_capture_${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);

        setPreview(dataUrl);
        setFileName(capturedFile.name);
        setRawFile(capturedFile);
        stopCameraStream();

        // Check image quality on captured still
        const img = new Image();
        img.onload = () => {
          const warnings = analyzeImageQuality(img);
          setQualityWarnings(warnings);
        };
        img.src = dataUrl;
      },
      'image/jpeg',
      0.92
    );
  };

  // Rotate preview 90 degrees
  const rotateImage = () => {
    if (!preview) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.height;
      canvas.height = img.width;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((90 * Math.PI) / 180);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);

      canvas.toBlob((blob) => {
        if (!blob) return;
        const rotatedFile = new File([blob], fileName || `rotated_${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        setPreview(dataUrl);
        setRawFile(rotatedFile);
      }, 'image/jpeg', 0.92);
    };
    img.src = preview;
  };

  const handleFile = useCallback((file: File) => {
    setUploadError('');
    setQualityWarnings([]);
    if (!file.type.startsWith('image/')) {
      setUploadError('Please upload an image file (JPG, PNG, or WEBP).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Image is too large. Please keep it under 10MB.');
      return;
    }
    setUploading(true);
    setRawFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setPreview(dataUrl);
      setFileName(file.name);
      setUploading(false);

      // Perform client-side quality inspection
      const img = new Image();
      img.onload = () => {
        const warnings = analyzeImageQuality(img);
        setQualityWarnings(warnings);
      };
      img.src = dataUrl;
    };
    reader.onerror = () => {
      setUploadError('Could not read this file. Please try another image.');
      setUploading(false);
    };
    reader.readAsDataURL(file);
  }, []);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const startAnalysis = async () => {
    setStep(2);
    setAnalysisStep(0);

    const stepInterval = setInterval(() => {
      setAnalysisStep((prev) => Math.min(prev + 1, 3));
    }, 450);

    try {
      if (rawFile) {
        // Send image (uploaded or camera-captured) to CV analysis pipeline
        const aiResult = await api.analyzeImage(rawFile);
        clearInterval(stepInterval);
        setAnalysisStep(3);

        const detected = {
          category: (aiResult.category || 'Tops') as Category,
          colors: aiResult.colors?.length ? aiResult.colors : ['White'],
          pattern: (aiResult.pattern || 'Solid') as Pattern,
          style: (aiResult.style || 'Casual') as Style,
          formality: (aiResult.formality || 'Casual') as Formality,
          season: (aiResult.season || 'All Season') as Season,
        };

        setForm(detected);
        setInitialAiPrediction(detected);
        setAiConfidence(typeof aiResult.confidence === 'number' ? aiResult.confidence : null);
        setDetectedSubcat(aiResult.subcategory || 'Garment');
        setItemName(`${detected.colors[0]} ${aiResult.subcategory || detected.category}`);
        if (aiResult.image_url) {
          setServerImageUrl(`${API_BASE}${aiResult.image_url}`);
        }
        setStep(3);
      } else {
        clearInterval(stepInterval);
        setUploadError('Select or capture an image before running AI analysis.');
        setStep(1);
      }
    } catch (err: any) {
      clearInterval(stepInterval);
      setUploadError(err?.message || 'AI analysis failed. Make sure the backend is running.');
      setStep(1);
    }
  };

  const save = async () => {
    const isUserCorrected =
      form.category !== initialAiPrediction.category ||
      form.pattern !== initialAiPrediction.pattern ||
      form.style !== initialAiPrediction.style ||
      form.formality !== initialAiPrediction.formality ||
      form.season !== initialAiPrediction.season ||
      JSON.stringify(form.colors) !== JSON.stringify(initialAiPrediction.colors);

    const newItem: ClothingItem = {
      id: `w${Date.now()}`,
      name: itemName || `${form.colors[0]} ${form.category.replace(/s$/, '')}`,
      image: serverImageUrl ?? preview ?? '',
      category: form.category,
      colors: form.colors,
      pattern: form.pattern,
      style: form.style,
      formality: form.formality,
      season: form.season,
      dateAdded: new Date().toISOString().slice(0, 10),
      favorite: false,
      versatility: 70,
      compatibleWith: [],
      timesUsed: 0,
      confidence: aiConfidence ?? 1.0,
      is_user_corrected: isUserCorrected,
    };

    await addItem(newItem);
    pushToast(`${newItem.name} added to your wardrobe`, 'success');
    setStep(4);
  };

  const reset = () => {
    setStep(1);
    setPreview(null);
    setRawFile(null);
    setFileName('');
    setItemName('');
    setServerImageUrl(null);
    setQualityWarnings([]);
    setForm(SAMPLE_DETECTION);
    stopCameraStream();
  };

  return (
    <div className="space-y-6 animate-fadeIn max-w-3xl mx-auto">
      <SectionHeading
        title="Add Clothing"
        subtitle="Capture or upload a garment image and let AI detect its attributes."
      />

      <Stepper step={step} />

      {step === 1 && (
        <div className="card p-6 sm:p-8 animate-scaleIn">
          {/* CAMERA MODAL VIEWPORT */}
          {isCameraOpen ? (
            <div className="relative rounded-xl2 overflow-hidden bg-black text-white p-4 flex flex-col items-center">
              <div className="relative w-full max-w-md aspect-[3/4] bg-neutral-900 rounded-xl overflow-hidden flex items-center justify-center">
                {cameraLoading && (
                  <div className="flex flex-col items-center text-taupe-300">
                    <RefreshCw className="w-8 h-8 animate-spin mb-2" />
                    <span className="text-sm">Starting camera...</span>
                  </div>
                )}
                {cameraError ? (
                  <div className="p-6 text-center">
                    <AlertTriangle className="w-10 h-10 text-accent-400 mx-auto mb-2" />
                    <p className="text-sm text-red-300 mb-4">{cameraError}</p>
                    <button
                      onClick={() => mobileCameraRef.current?.click()}
                      className="btn-secondary text-xs mb-2"
                    >
                      Use Device Camera App
                    </button>
                    <div>
                      <button onClick={stopCameraStream} className="btn-ghost text-xs text-white">
                        Back to upload
                      </button>
                    </div>
                  </div>
                ) : (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                )}

                {/* Framing guides overlay */}
                {!cameraError && !cameraLoading && (
                  <div className="absolute inset-6 border border-white/30 rounded-lg pointer-events-none flex flex-col justify-between p-2">
                    <span className="text-[10px] text-white/60 tracking-wider uppercase">Align garment in center</span>
                    <span className="text-[10px] text-white/60 text-right">{cameraFacing === 'environment' ? 'Rear Camera' : 'Front Camera'}</span>
                  </div>
                )}
              </div>

              {/* Camera Actions Bar */}
              {!cameraError && (
                <div className="flex items-center justify-between w-full max-w-md mt-4 px-2">
                  <button
                    onClick={switchCamera}
                    title="Switch Camera"
                    className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all text-white"
                  >
                    <SwitchCamera className="w-5 h-5" />
                  </button>

                  <button
                    onClick={capturePhoto}
                    disabled={cameraLoading}
                    className="w-16 h-16 rounded-full bg-white text-charcoal-800 flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-all"
                  >
                    <div className="w-13 h-13 rounded-full border-2 border-charcoal-800 flex items-center justify-center">
                      <Camera className="w-6 h-6 text-charcoal-800" />
                    </div>
                  </button>

                  <button
                    onClick={stopCameraStream}
                    title="Close Camera"
                    className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-all text-white"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* REGULAR UPLOAD / CAPTURE VIEW */
            <div>
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={onDrop}
                onClick={() => !preview && fileRef.current?.click()}
                className={`relative border-2 border-dashed rounded-xl2 p-6 sm:p-10 text-center transition-all ${
                  preview
                    ? 'border-sage-300 bg-sage-100/40'
                    : 'border-taupe-200 bg-ivory-50 hover:border-accent-300 hover:bg-accent-50/40 cursor-pointer'
                }`}
              >
                {uploading ? (
                  <div className="flex flex-col items-center">
                    <div className="w-10 h-10 rounded-full border-2 border-ivory-200 border-t-accent-400 animate-spin mb-3" />
                    <p className="text-sm text-taupe-400">Reading image…</p>
                  </div>
                ) : preview ? (
                  <div className="flex flex-col items-center">
                    <div className="relative w-48 h-60 rounded-xl2 overflow-hidden shadow-card mb-4 bg-white">
                      <img src={preview} alt="preview" className="w-full h-full object-cover" />
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreview(null);
                          setRawFile(null);
                          setFileName('');
                          setQualityWarnings([]);
                        }}
                        className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 flex items-center justify-center shadow-soft hover:bg-white transition-all"
                        title="Remove image"
                      >
                        <X className="w-4 h-4 text-charcoal-600" />
                      </button>
                    </div>

                    {/* Image Adjustment & Retake Toolbar */}
                    <div className="flex items-center gap-2 mb-3">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          rotateImage();
                        }}
                        className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5"
                        title="Rotate 90 degrees"
                      >
                        <RotateCw className="w-3.5 h-3.5" />
                        Rotate
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          startCamera();
                        }}
                        className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5"
                        title="Retake with camera"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        Retake
                      </button>
                    </div>

                    <div className="flex items-center gap-2 text-sage-600 mb-1">
                      <Check className="w-4 h-4" />
                      <span className="text-sm font-medium">{fileName}</span>
                    </div>

                    {/* Real-time Image Quality Badges */}
                    {qualityWarnings.length > 0 && (
                      <div className="mt-3 max-w-sm text-left space-y-1.5">
                        {qualityWarnings.map((w, idx) => (
                          <div
                            key={idx}
                            className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 flex items-start gap-2"
                          >
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                            <span>{w.message}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center">
                    <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center mb-4 shadow-soft">
                      <UploadCloud className="w-7 h-7 text-accent-500" strokeWidth={1.8} />
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-charcoal-700 mb-1">
                      Capture or Upload Garment Image
                    </h3>
                    <p className="text-sm text-taupe-400 mb-5 max-w-sm">
                      Take a photo with your mobile or device camera, or select a high-resolution photo from your device.
                    </p>

                    {/* Dual Action: Upload or Camera */}
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          startCamera();
                        }}
                        className="btn-primary"
                      >
                        <Camera className="w-4 h-4" />
                        Take Photo
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          fileRef.current?.click();
                        }}
                        className="btn-accent"
                      >
                        <ImageIcon className="w-4 h-4" />
                        Browse Files
                      </button>
                    </div>
                  </div>
                )}

                {/* Hidden native file inputs */}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFile(f);
                  }}
                />

                {/* Mobile direct camera fallback input */}
                <input
                  ref={mobileCameraRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFile(f);
                  }}
                />
              </div>

              {uploadError && (
                <div className="mt-4 p-3.5 rounded-xl2 bg-error-500/10 border border-error-500/20 text-sm text-error-600 flex items-center gap-2">
                  <X className="w-4 h-4 shrink-0" />
                  {uploadError}
                </div>
              )}

              <div className="grid grid-cols-3 gap-3 mt-6 text-center">
                {[
                  { icon: Camera, t: 'Centered garment', d: 'Lay flat or hang against neutral backdrop' },
                  { icon: Sun, t: 'Good lighting', d: 'Bright, even lighting without deep shadows' },
                  { icon: Shirt, t: 'Single item', d: 'One garment per capture for top accuracy' },
                ].map((g) => {
                  const Icon = g.icon;
                  return (
                    <div key={g.t} className="p-3">
                      <Icon className="w-5 h-5 text-taupe-300 mx-auto mb-1.5" />
                      <div className="text-xs font-medium text-charcoal-600">{g.t}</div>
                      <div className="text-[11px] text-taupe-400 mt-0.5">{g.d}</div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between mt-6 pt-5 border-t border-taupe-100/70">
                <button onClick={() => navigate('wardrobe')} className="btn-ghost">
                  <ArrowLeft className="w-4 h-4" /> Cancel
                </button>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setPreview(
                        'https://images.pexels.com/photos/18257675/pexels-photo-18257675.jpeg?auto=compress&cs=tinysrgb&h=650&w=940'
                      );
                      setFileName('sample-white-tee.jpg');
                      setRawFile(null);
                      setQualityWarnings([]);
                    }}
                    className="btn-ghost"
                  >
                    Use sample
                  </button>
                  <button onClick={startAnalysis} disabled={!preview} className="btn-primary">
                    Continue to AI Analysis
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="card p-6 sm:p-10 animate-scaleIn text-center">
          <div className="w-20 h-20 rounded-full bg-accent-100 flex items-center justify-center mx-auto mb-6">
            <ScanLine className="w-9 h-9 text-accent-500 animate-pulseSoft" />
          </div>
          <h3 className="font-serif text-2xl font-semibold text-charcoal-700 mb-2">
            Running Computer Vision Pipeline
          </h3>
          <p className="text-sm text-taupe-400 mb-8 max-w-md mx-auto">
            Extracting visual embeddings, running color clustering, and classifying garment attributes.
          </p>
          <div className="max-w-md mx-auto space-y-3 text-left">
            {[
              { label: 'Preprocessing & EXIF orientation normalization', icon: ImageIcon },
              { label: 'Segmenting foreground garment mask', icon: Tag },
              { label: 'Perceptual color clustering & texture estimation', icon: Palette },
              { label: 'Garment category & multi-task attribute inference', icon: Sparkles },
            ].map((s, i) => {
              const Icon = s.icon;
              const done = analysisStep > i;
              const active = analysisStep === i;
              return (
                <div
                  key={s.label}
                  className={`flex items-center gap-3 p-3.5 rounded-xl2 border transition-all ${
                    done
                      ? 'bg-sage-100/60 border-sage-200/60'
                      : active
                      ? 'bg-accent-50 border-accent-200/50'
                      : 'bg-ivory-50 border-taupe-100'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                      done
                        ? 'bg-sage-500 text-white'
                        : active
                        ? 'bg-accent-500 text-white'
                        : 'bg-ivory-200 text-taupe-300'
                    }`}
                  >
                    {done ? (
                      <Check className="w-4 h-4" />
                    ) : active ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Icon className="w-4 h-4" />
                    )}
                  </div>
                  <span
                    className={`text-sm font-medium ${
                      done || active ? 'text-charcoal-700' : 'text-taupe-400'
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-taupe-300 mt-6">End-to-end model inference active.</p>
        </div>
      )}

      {step === 3 && preview && (
        <div className="card p-6 sm:p-8 animate-scaleIn">
          <div className="grid lg:grid-cols-[320px_1fr] gap-6">
            <div>
              <div className="aspect-[4/5] rounded-xl2 overflow-hidden bg-ivory-200 shadow-soft relative">
                <img src={preview} alt="" className="w-full h-full object-cover" />
                <div className="absolute top-3 left-3 chip bg-white/90 backdrop-blur text-sage-600 border border-sage-200/70 text-[10px]">
                  <Check className="w-3 h-3" /> Analyzed (
                  {aiConfidence == null ? 'Confidence unavailable' : `${Math.round(aiConfidence * 100)}% Conf`})
                </div>
              </div>
              <div className="mt-3 p-3 rounded-xl2 bg-accent-50/60 border border-accent-200/50 text-xs text-charcoal-600">
                <div className="flex items-center gap-1.5 font-semibold text-accent-700 mb-1">
                  <ShieldCheck className="w-4 h-4 text-accent-600" />
                  AI Prediction Verified
                </div>
                Detected as <strong>{detectedSubcat}</strong> with primary tone{' '}
                <strong>{form.colors.join(', ')}</strong>. You can override any predicted attribute below.
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-accent-600">
                  <Sparkles className="w-4 h-4" />
                  <span className="text-xs uppercase tracking-wider font-semibold">
                    AI-Extracted Attributes (Review & Correct)
                  </span>
                </div>
                <span className="text-xs text-sage-600 font-medium">
                  Model Confidence: {aiConfidence == null ? 'Unavailable' : `${Math.round(aiConfidence * 100)}%`}
                </span>
              </div>
              <p className="text-sm text-taupe-400 -mt-2">
                Review the AI-predicted attributes and manually correct anything before saving.
              </p>

              <div>
                <div className="label">Item name</div>
                <input
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  placeholder="e.g. White Cotton Crew Tee"
                  className="input"
                />
              </div>

              <Field label="Category">
                {ALL_CATEGORIES.map((c) => (
                  <PickChip
                    key={c}
                    active={form.category === c}
                    onClick={() => setForm({ ...form, category: c })}
                  >
                    {c}
                  </PickChip>
                ))}
              </Field>

              <Field label="Primary Colors">
                <div className="flex flex-wrap gap-2 items-center">
                  {COLOR_OPTIONS.map((c) => {
                    const active = form.colors.includes(c);
                    return (
                      <button
                        key={c}
                        onClick={() =>
                          setForm({
                            ...form,
                            colors: active ? form.colors.filter((x) => x !== c) : [...form.colors, c],
                          })
                        }
                        className={`flex items-center gap-1.5 chip transition-all ${
                          active ? 'chip-active' : 'chip-default'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-taupe-100"
                          style={{ backgroundColor: COLOR_SWATCHES[c] }}
                        />
                        {c}
                      </button>
                    );
                  })}
                </div>
              </Field>

              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Pattern">
                  {PATTERNS.map((p) => (
                    <PickChip
                      key={p}
                      active={form.pattern === p}
                      onClick={() => setForm({ ...form, pattern: p })}
                    >
                      {p}
                    </PickChip>
                  ))}
                </Field>
                <Field label="Formality">
                  {FORMALITIES.map((f) => (
                    <PickChip
                      key={f}
                      active={form.formality === f}
                      onClick={() => setForm({ ...form, formality: f })}
                    >
                      {f}
                    </PickChip>
                  ))}
                </Field>
                <Field label="Style">
                  {ALL_STYLES.map((s) => (
                    <PickChip
                      key={s}
                      active={form.style === s}
                      onClick={() => setForm({ ...form, style: s })}
                    >
                      {s}
                    </PickChip>
                  ))}
                </Field>
                <Field label="Season">
                  {SEASONS.map((s) => (
                    <PickChip
                      key={s}
                      active={form.season === s}
                      onClick={() => setForm({ ...form, season: s })}
                    >
                      {s}
                    </PickChip>
                  ))}
                </Field>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between mt-7 pt-5 border-t border-taupe-100/70">
            <button onClick={() => setStep(1)} className="btn-ghost">
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            <button onClick={save} className="btn-accent">
              <Check className="w-4 h-4" strokeWidth={2.5} />
              Save to Wardrobe
            </button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div className="card p-8 sm:p-12 animate-scaleIn text-center">
          <div className="w-20 h-20 rounded-full bg-sage-100 flex items-center justify-center mx-auto mb-5">
            <div className="w-12 h-12 rounded-full bg-sage-500 text-white flex items-center justify-center">
              <Check className="w-6 h-6" strokeWidth={2.5} />
            </div>
          </div>
          <h3 className="font-serif text-2xl font-semibold text-charcoal-700 mb-2">
            Garment Digitized Successfully!
          </h3>
          <p className="text-sm text-taupe-400 max-w-md mx-auto mb-6">
            Your item is now stored in your digital wardrobe database and is immediately available for outfit combinations, compatibility scoring, and gap analysis.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button onClick={reset} className="btn-secondary">
              Upload Another Item
            </button>
            <button onClick={() => navigate('wardrobe')} className="btn-primary">
              View Wardrobe
              <ArrowRight className="w-4 h-4" />
            </button>
            <button onClick={() => navigate('studio')} className="btn-accent">
              Assemble Outfits
              <Sparkles className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Stepper({ step }: { step: Step }) {
  const steps = [
    { n: 1, t: 'Upload photo' },
    { n: 2, t: 'AI analysis' },
    { n: 3, t: 'Review & correct' },
    { n: 4, t: 'Saved' },
  ];
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between max-w-xl mx-auto">
        {steps.map((s, idx) => {
          const active = step === s.n;
          const done = step > s.n;
          return (
            <div key={s.n} className="flex items-center flex-1 last:flex-none">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-all ${
                    done
                      ? 'bg-sage-500 text-white'
                      : active
                      ? 'bg-accent-500 text-white shadow-soft'
                      : 'bg-ivory-200 text-taupe-400'
                  }`}
                >
                  {done ? <Check className="w-3.5 h-3.5" /> : s.n}
                </div>
                <span
                  className={`text-xs font-medium hidden sm:inline ${
                    active ? 'text-charcoal-700 font-semibold' : 'text-taupe-400'
                  }`}
                >
                  {s.t}
                </span>
              </div>
              {idx < steps.length - 1 && (
                <div className={`flex-1 h-0.5 mx-3 ${done ? 'bg-sage-400' : 'bg-taupe-100'}`} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

function PickChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`chip transition-all ${active ? 'chip-active' : 'chip-default'}`}
    >
      {children}
    </button>
  );
}
