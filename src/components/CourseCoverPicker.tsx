import { useRef, useState, type ChangeEvent } from 'react';
import { Check, ImagePlus, Link2, Loader2, Upload } from 'lucide-react';
import { CourseCoverArt } from './CourseCoverArt';

export const COURSE_COVER_PRESETS = [
  {
    label: 'WorldSkills Markazi',
    value: '/src/assets/images/hero_worldskills_training_1797274848156.jpg',
  },
  {
    label: 'Web Technologies',
    value: '/src/assets/images/course_web_tech_1797274849424.jpg',
  },
  {
    label: 'Network Systems',
    value: '/src/assets/images/course_network_sys_1797274847286.jpg',
  },
  {
    label: 'Graphic Design',
    value: '/src/assets/images/course_graphic_design_1797274850246.jpg',
  },
  {
    label: 'Mobile Robotics',
    value: '/src/assets/images/course_mobile_robotics_1797274848678.jpg',
  },
  {
    label: 'CAD Engineering',
    value: '/src/assets/images/course_cad_engineering_1797274848489.jpg',
  },
  {
    label: 'WorldSkills Standart',
    value: 'svg:default',
  },
  {
    label: '3D Game Art',
    value: 'svg:3d-game-art',
  },
  {
    label: 'Cyber Security',
    value: 'svg:cyber-security',
  },
  {
    label: 'Hospitality',
    value: 'svg:hospitality',
  },
];

interface CourseCoverPickerProps {
  value: string;
  courseTitle: string;
  skillCode: string;
  courseKey: string;
  onChange: (nextThumbnail: string) => void;
  onUploadCoverFile: (
    courseKey: string,
    file: File
  ) => Promise<{ url?: string; error?: string }>;
}

export function CourseCoverPicker({
  value,
  courseTitle,
  skillCode,
  courseKey,
  onChange,
  onUploadCoverFile,
}: CourseCoverPickerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setIsUploading(true);
    try {
      const res = await onUploadCoverFile(courseKey, file);
      if (res.error) {
        setUploadError(res.error);
        return;
      }
      if (res.url) {
        setUploadedFileName(file.name);
        onChange(res.url);
      }
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const isPreset = COURSE_COVER_PRESETS.some((p) => p.value === value);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Live 16:9 Preview */}
        <div className="lg:col-span-5 space-y-2">
          <div className="text-xs font-semibold text-slate-700">
            Muqova ko‘rinishi (16:9)
          </div>
          <div className="aspect-video w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
            <CourseCoverArt
              src={value || 'svg:default'}
              alt={courseTitle || 'Kurs muqovasi'}
              skillCode={skillCode || 'WSUZ'}
            />
          </div>
          <p className="text-xs text-slate-500 truncate">
            {uploadedFileName
              ? `Yuklandi: ${uploadedFileName}`
              : COURSE_COVER_PRESETS.find((p) => p.value === value)?.label ??
                'Maxsus rasm havolasi'}
          </p>
        </div>

        {/* Upload or Custom URL */}
        <div className="lg:col-span-7 space-y-4">
          <div>
            <span className="block text-xs font-semibold text-slate-700">
              Kompyuterdan rasm yuklash
            </span>
            <div className="mt-1.5 flex flex-wrap items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
                aria-label="Kurs muqovasi rasmini yuklash"
              />
              <button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] hover:border-[#5856D6] hover:text-[#5856D6] disabled:opacity-60 transition-colors"
              >
                {isUploading ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#5856D6]" aria-hidden="true" />
                ) : (
                  <Upload className="h-4 w-4 text-[#5856D6]" aria-hidden="true" />
                )}
                <span>{isUploading ? 'Yuklanmoqda...' : 'Rasm faylini tanlash'}</span>
              </button>
              <span className="text-xs text-slate-500">JPG, PNG yoki WEBP · max 10 MB</span>
            </div>
          </div>

          {uploadError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {uploadError}
            </div>
          )}

          <div>
            <label
              htmlFor="cover-custom-url"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
            >
              <Link2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span>Yoki rasm havolasi (URL)</span>
            </label>
            <input
              id="cover-custom-url"
              type="text"
              value={isPreset || value.startsWith('data:') ? '' : value}
              onChange={(e) => {
                setUploadError(null);
                setUploadedFileName(null);
                onChange(e.target.value);
              }}
              placeholder="https://example.com/kurs-muqovasi.jpg"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-mono text-[#0F172A] placeholder:font-sans placeholder:text-slate-400 focus:border-[#5856D6] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Visual Preset Gallery */}
      <div className="border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <ImagePlus className="h-3.5 w-3.5 text-[#5856D6]" aria-hidden="true" />
            <span>Tayyor muqovalar galereyasi</span>
          </span>
          <span className="text-xs text-slate-500 tabular-nums">
            {COURSE_COVER_PRESETS.length} ta variant
          </span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {COURSE_COVER_PRESETS.map((preset) => {
            const active = value === preset.value;
            return (
              <button
                key={preset.value}
                type="button"
                onClick={() => {
                  setUploadError(null);
                  setUploadedFileName(null);
                  onChange(preset.value);
                }}
                aria-pressed={active}
                className={`group text-left rounded-xl p-1.5 transition-all ${
                  active
                    ? 'bg-[#5856D6]/5 ring-2 ring-[#5856D6]'
                    : 'border border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-slate-100">
                  <CourseCoverArt
                    src={preset.value}
                    alt={preset.label}
                    skillCode={skillCode || 'WSUZ'}
                  />
                  {active && (
                    <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#5856D6] text-white shadow-sm">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                  )}
                </div>
                <div
                  className={`mt-1.5 truncate px-0.5 text-[11px] font-semibold ${
                    active ? 'text-[#5856D6]' : 'text-slate-700'
                  }`}
                >
                  {preset.label}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
