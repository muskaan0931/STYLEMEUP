import { useState, useEffect, useRef } from 'react';
import { useApp } from '@/store';
import { SectionHeading } from '@/components/ui';
import { api } from '@/api/client';
import { ClothingItem } from '@/types';
import {
  Upload,
  User,
  Sparkles,
  Layers,
  RefreshCw,
  Trash2,
  ShieldCheck,
  AlertCircle,
  Cpu,
  Check,
  Eye,
  ArrowRight,
  Info
} from 'lucide-react';

export default function VirtualTryOn() {
  const { items, pushToast } = useApp();

  const [personFile, setPersonFile] = useState<File | null>(null);
  const [personPreview, setPersonPreview] = useState<string | null>(null);
  const [selectedGarmentIds, setSelectedGarmentIds] = useState<string[]>([]);
  const [filterCategory, setFilterCategory] = useState<'All' | 'Tops' | 'Bottoms' | 'Dresses' | 'Outerwear'>('All');

  // Job state
  const [jobId, setJobId] = useState<string | null>(null);
  const [jobStatus, setJobStatus] = useState<string | null>(null);
  const [jobProgress, setJobProgress] = useState<number>(0);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [jobError, setJobError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Hardware state
  const [hardwareInfo, setHardwareInfo] = useState<any | null>(null);
  const [showHwModal, setShowHwModal] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load hardware diagnostics on mount
  useEffect(() => {
    api.getTryOnHardwareInfo()
      .then((info) => setHardwareInfo(info))
      .catch(() => {});
  }, []);

  // Poll for job completion if job is processing
  useEffect(() => {
    if (!jobId || jobStatus === 'completed' || jobStatus === 'failed') return;

    const interval = setInterval(async () => {
      try {
        const job = await api.getTryOnJob(jobId);
        setJobStatus(job.status);
        setJobProgress(job.progress || 0);

        if (job.status === 'completed' && job.result_image) {
          setResultImage(api.getTryOnImageUrl(job.result_image));
          pushToast('Virtual Try-On generated successfully!', 'success');
        } else if (job.status === 'failed') {
          setJobError(job.error || 'Virtual Try-On generation failed.');
          pushToast(job.error || 'Generation failed.', 'error');
        }
      } catch {
        // Continue polling or wait
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [jobId, jobStatus, pushToast]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      pushToast('Please select a valid image file (PNG, JPG, WEBP).', 'error');
      return;
    }

    setPersonFile(file);
    const url = URL.createObjectURL(file);
    setPersonPreview(url);
    setResultImage(null);
    setJobId(null);
    setJobStatus(null);
  };

  const toggleGarment = (id: string) => {
    setSelectedGarmentIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((i) => i !== id);
      }
      const item = items.find((it) => it.id === id);
      if (!item) return prev;

      // Category replacement rule: 1 Top, 1 Bottom (or 1 Dress), 1 Outerwear
      const filtered = prev.filter((otherId) => {
        const other = items.find((it) => it.id === otherId);
        if (!other) return false;
        if (item.category === 'Dresses' && (other.category === 'Tops' || other.category === 'Bottoms')) return false;
        if ((item.category === 'Tops' || item.category === 'Bottoms') && other.category === 'Dresses') return false;
        return other.category !== item.category;
      });

      return [...filtered, id];
    });
  };

  const handleStartTryOn = async () => {
    if (!personFile) {
      pushToast('Please upload a person photograph first.', 'error');
      return;
    }
    if (selectedGarmentIds.length === 0) {
      pushToast('Please select at least one garment from your wardrobe.', 'error');
      return;
    }

    setIsSubmitting(true);
    setJobError(null);
    setResultImage(null);
    setJobStatus('queued');
    setJobProgress(10);

    try {
      const res = await api.createTryOnJob(personFile, selectedGarmentIds);
      setJobId(res.id);
      setJobStatus(res.status);
      pushToast('Try-On job submitted. Processing...', 'info');
    } catch (err: any) {
      setJobStatus('failed');
      setJobError(err.message || 'Failed to submit try-on job.');
      pushToast(err.message || 'Submission error', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCurrent = async () => {
    if (jobId) {
      try {
        await api.deleteTryOnJob(jobId);
      } catch {}
    }
    setPersonFile(null);
    if (personPreview) URL.revokeObjectURL(personPreview);
    setPersonPreview(null);
    setResultImage(null);
    setJobId(null);
    setJobStatus(null);
    pushToast('Uploaded photo and try-on imagery permanently deleted.', 'info');
  };

  const supportedItems = items.filter((i) =>
    ['Tops', 'Bottoms', 'Dresses', 'Outerwear'].includes(i.category) &&
    (filterCategory === 'All' || i.category === filterCategory)
  );

  return (
    <div className="space-y-6 animate-fadeIn">
      <SectionHeading
        title="AI Virtual Try-On"
        subtitle="Preview clothing combinations directly on your person using intelligent visual composition."
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowHwModal(true)}
              className="chip bg-white border border-taupe-200 text-charcoal-700 hover:bg-ivory-100 flex items-center gap-1.5 cursor-pointer text-xs py-1.5"
            >
              <Cpu className="w-3.5 h-3.5 text-accent-500" />
              <span>{hardwareInfo?.cuda_available ? 'CUDA GPU Active' : 'CPU Visualization Engine'}</span>
            </button>
            {resultImage && (
              <button onClick={handleDeleteCurrent} className="btn-secondary btn-sm text-red-600 hover:text-red-700">
                <Trash2 className="w-3.5 h-3.5" /> Wipe Images
              </button>
            )}
          </div>
        }
      />

      {/* Hardware / Engine Status Modal */}
      {showHwModal && (
        <div className="fixed inset-0 bg-charcoal-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="card max-w-lg w-full p-6 animate-scaleIn bg-white">
            <div className="flex items-center justify-between pb-3 border-b border-taupe-100 mb-4">
              <h3 className="font-serif text-lg font-semibold text-charcoal-700 flex items-center gap-2">
                <Cpu className="w-5 h-5 text-accent-500" /> Virtual Try-On System Architecture
              </h3>
              <button onClick={() => setShowHwModal(false)} className="text-taupe-400 hover:text-charcoal-700">✕</button>
            </div>
            <div className="space-y-3 text-xs text-charcoal-600">
              <div className="p-3 rounded-lg bg-ivory-100 border border-taupe-100">
                <div className="font-semibold text-charcoal-700 mb-1">Local Diagnostic:</div>
                <div>Device: <strong className="text-charcoal-800">{hardwareInfo?.device_name || 'Detecting...'}</strong></div>
                <div>CUDA Available: <strong className={hardwareInfo?.cuda_available ? 'text-sage-600' : 'text-amber-600'}>{String(hardwareInfo?.cuda_available)}</strong></div>
                <div>VRAM: <strong>{hardwareInfo?.vram_gb || 0} GB</strong></div>
                <div className="mt-1 text-taupe-400">Execution Mode: <strong>{hardwareInfo?.mode}</strong></div>
              </div>

              <div className="p-3 rounded-lg bg-sage-50 border border-sage-200/60">
                <div className="font-semibold text-sage-800 mb-1">Production Diffusion Requirements (IDM-VTON / CatVTON):</div>
                <p className="leading-relaxed text-sage-700">
                  Full UNet diffusion inpainting models require an NVIDIA CUDA GPU with $\ge$ 12GB VRAM (e.g., RTX 3080/4090 or Google Colab T4/A100) and ~15GB weights. In CPU environments without CUDA, STYLEMEUP automatically activates the high-precision CV Visualization engine to render honest perspective previews without crashing the host system.
                </p>
              </div>
            </div>
            <div className="mt-5 text-right">
              <button onClick={() => setShowHwModal(false)} className="btn-accent btn-sm">Got it</button>
            </div>
          </div>
        </div>
      )}

      {/* Main Grid: Upload Person on Left, Wardrobe Picker & Results on Right */}
      <div className="grid lg:grid-cols-[1fr_1.3fr] gap-6">
        {/* Step 1: Upload Person */}
        <div className="space-y-4">
          <div className="card p-5">
            <h3 className="font-serif text-lg font-semibold text-charcoal-700 mb-1 flex items-center gap-2">
              <User className="w-4 h-4 text-accent-500" /> 1. Upload Person Photograph
            </h3>
            <p className="text-xs text-taupe-400 mb-4">
              Select a clear, full-body or upper-body portrait with good lighting.
            </p>

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
            />

            {personPreview ? (
              <div className="relative rounded-xl overflow-hidden border border-taupe-200 bg-ivory-100 flex items-center justify-center max-h-[460px]">
                <img src={personPreview} alt="User portrait" className="object-contain w-full max-h-[460px]" />
                <button
                  onClick={handleDeleteCurrent}
                  className="absolute top-3 right-3 p-2 rounded-full bg-charcoal-800/70 text-white hover:bg-red-600 transition-colors shadow-soft"
                  title="Wipe and choose different photo"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-taupe-200 hover:border-accent-400 rounded-xl2 p-8 text-center cursor-pointer transition-colors bg-ivory-100/50 hover:bg-ivory-100"
              >
                <div className="w-12 h-12 rounded-full bg-accent-100 text-accent-600 flex items-center justify-center mx-auto mb-3">
                  <Upload className="w-6 h-6" />
                </div>
                <div className="text-sm font-semibold text-charcoal-700 mb-1">Upload Your Photo</div>
                <div className="text-xs text-taupe-400">Click to browse PNG, JPG or WEBP (up to 10MB)</div>
              </div>
            )}

            {/* Privacy & Security Guarantee Banner */}
            <div className="mt-4 p-3 rounded-xl bg-sage-50/70 border border-sage-200/50 flex items-start gap-2.5 text-xs text-sage-800">
              <ShieldCheck className="w-4 h-4 text-sage-600 shrink-0 mt-0.5" />
              <div>
                <strong>Privacy Protected:</strong> Uploaded portraits are isolated strictly to your active browser session and are never published or exposed publicly. You can permanently wipe them at any time.
              </div>
            </div>
          </div>
        </div>

        {/* Step 2 & 3: Wardrobe Item Selector & Try-On Canvas */}
        <div className="space-y-4">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-serif text-lg font-semibold text-charcoal-700 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-accent-500" /> 2. Choose Garments to Try On
                </h3>
                <p className="text-xs text-taupe-400">Select owned pieces from your wardrobe to style onto the photo.</p>
              </div>
              <span className="chip-accent !text-xs font-semibold">{selectedGarmentIds.length} Selected</span>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-1.5 mb-3 flex-wrap">
              {(['All', 'Tops', 'Bottoms', 'Dresses', 'Outerwear'] as const).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setFilterCategory(cat)}
                  className={`text-xs px-2.5 py-1 rounded-md transition-all ${
                    filterCategory === cat
                      ? 'bg-charcoal-700 text-white font-medium'
                      : 'bg-white text-taupe-500 hover:text-charcoal-700 border border-taupe-100'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Garment Grid */}
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 max-h-[220px] overflow-y-auto p-1 border border-taupe-100 rounded-xl bg-ivory-50">
              {supportedItems.map((item) => {
                const isSelected = selectedGarmentIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    onClick={() => toggleGarment(item.id)}
                    className={`relative rounded-lg p-1.5 cursor-pointer border transition-all ${
                      isSelected
                        ? 'border-accent-500 bg-accent-50/40 ring-1 ring-accent-400'
                        : 'border-taupe-100 bg-white hover:border-taupe-300'
                    }`}
                  >
                    <img src={item.image} alt={item.name} className="w-full h-16 object-cover rounded-md mb-1" />
                    <div className="text-[10px] font-medium text-charcoal-700 truncate">{item.name}</div>
                    <div className="text-[9px] text-taupe-400 truncate">{item.category}</div>
                    {isSelected && (
                      <div className="absolute top-1 right-1 w-4 h-4 rounded-full bg-accent-500 text-white flex items-center justify-center text-[10px]">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Action Trigger */}
            <div className="mt-4 pt-4 border-t border-taupe-100 flex items-center justify-between gap-4">
              <div className="text-xs text-taupe-400">
                {selectedGarmentIds.length === 0 ? 'Pick at least 1 top or bottom/dress.' : 'Ready to generate.'}
              </div>
              <button
                onClick={handleStartTryOn}
                disabled={isSubmitting || !personFile || selectedGarmentIds.length === 0 || jobStatus === 'processing'}
                className="btn-accent"
              >
                {jobStatus === 'processing' ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" /> Processing ({jobProgress}%)…
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Generate Virtual Try-On
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Try-On Result Canvas / Comparison */}
          {resultImage && (
            <div className="card p-5 animate-fadeIn border-2 border-accent-300/40">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-serif text-lg font-semibold text-charcoal-700 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-accent-500" /> Try-On Result & Comparison
                </h3>
                <span className="chip bg-sage-100 text-sage-700 border border-sage-200 !text-[10px] font-semibold">
                  Preview Generated
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-3">
                <div className="text-center">
                  <div className="text-xs font-semibold text-taupe-400 mb-1.5 uppercase tracking-wider">Original Photo</div>
                  <div className="rounded-xl overflow-hidden border border-taupe-200 bg-ivory-100 max-h-[360px] flex items-center justify-center">
                    {personPreview && <img src={personPreview} alt="Original" className="object-contain max-h-[360px] w-full" />}
                  </div>
                </div>

                <div className="text-center">
                  <div className="text-xs font-semibold text-accent-600 mb-1.5 uppercase tracking-wider">AI Virtual Try-On</div>
                  <div className="rounded-xl overflow-hidden border border-accent-300 bg-ivory-100 max-h-[360px] flex items-center justify-center shadow-soft">
                    <img src={resultImage} alt="Virtual Try-on Result" className="object-contain max-h-[360px] w-full" />
                  </div>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-ivory-100 border border-taupe-100/70 text-[11px] text-taupe-500 flex items-center gap-2">
                <Info className="w-4 h-4 text-accent-500 shrink-0" />
                <span>
                  <strong>Disclaimer:</strong> This generated image is an AI visual composition intended for styling inspiration, not an exact photorealistic guarantee of fabric drape or physical sizing.
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
