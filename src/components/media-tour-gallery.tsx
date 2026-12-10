"use client";

import { useState } from "react";
import { Camera, ChevronLeft, ChevronRight, Play, ShieldCheck, Video } from "lucide-react";
import type { Listing } from "@/lib/types";

export function MediaTourGallery({ listing }: { listing: Listing }) {
  const [mode, setMode] = useState<"photos" | "video">(
    listing.verified.hasVideoTour ? "photos" : "photos"
  );
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [activeChapterIndex, setActiveChapterIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

  const photos = listing.media.photos;
  const chapters = listing.media.videoChapters;
  const currentChapter = chapters[activeChapterIndex] ?? null;

  const prevPhoto = () =>
    setActivePhotoIndex((i) => (i === 0 ? photos.length - 1 : i - 1));
  const nextPhoto = () =>
    setActivePhotoIndex((i) => (i === photos.length - 1 ? 0 : i + 1));

  return (
    <section aria-label="Property media">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-lg border border-[#E5E0D8] bg-white p-1">
          <button
            type="button"
            aria-pressed={mode === "photos"}
            onClick={() => setMode("photos")}
            className={`btn-tactile inline-flex h-9 items-center gap-2 rounded-md px-3 text-xs font-semibold ${
              mode === "photos"
                ? "bg-[#14191F] text-white"
                : "text-[#4A525D] hover:text-[#14191F]"
            }`}
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>Photos ({photos.length})</span>
          </button>
          {listing.verified.hasVideoTour && chapters.length > 0 && (
            <button
              type="button"
              aria-pressed={mode === "video"}
              onClick={() => setMode("video")}
              className={`btn-tactile inline-flex h-9 items-center gap-2 rounded-md px-3 text-xs font-semibold ${
                mode === "video"
                  ? "bg-[#0F5C5C] text-white"
                  : "text-[#4A525D] hover:text-[#14191F]"
              }`}
            >
              <Video className="h-4 w-4" aria-hidden="true" />
              <span>Video Tour ({chapters.length} chapters)</span>
            </button>
          )}
        </div>

        <p className="flex items-center gap-2 text-xs text-[#374151]">
          <ShieldCheck className="h-4 w-4 text-[#0B5D5D]" aria-hidden="true" />
          <span>
            Inspected {listing.verified.inspectedAt} by {listing.verified.inspectorName}
          </span>
        </p>
      </div>

      {mode === "photos" ? (
        <>
          {/* Mobile Carousel */}
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[14px] border border-[#E5E0D8] bg-[#EAE4DB] md:hidden">
            {!failedImages[activePhotoIndex] ? (
              <img
                src={photos[activePhotoIndex]}
                alt={`${listing.title} photo ${activePhotoIndex + 1}`}
                width={900}
                height={675}
                onError={() =>
                  setFailedImages((prev) => ({ ...prev, [activePhotoIndex]: true }))
                }
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm text-[#4A525D]">
                {listing.neighborhood}
              </div>
            )}
            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous photo"
                  onClick={prevPhoto}
                  className="btn-tactile absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#14191F] shadow-flat-card"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Next photo"
                  onClick={nextPhoto}
                  className="btn-tactile absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#14191F] shadow-flat-card"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </>
            )}
            <span className="tabular-nums absolute bottom-3 right-3 rounded-full bg-[#111827]/85 px-3 py-1 font-mono text-xs text-white">
              {activePhotoIndex + 1} / {photos.length}
            </span>
          </div>

          {/* Desktop Mosaic */}
          <div className="hidden md:grid grid-cols-12 gap-3 md:h-[400px] lg:h-[440px]">
            <div className="col-span-8 h-full min-h-0 overflow-hidden rounded-2xl border border-[#E6E4DF] bg-[#F2F1EE]">
              {!failedImages[0] ? (
                <img
                  src={photos[0]}
                  alt={`${listing.title} main view`}
                  width={1000}
                  height={625}
                  className="h-full w-full object-cover"
                  onError={() => setFailedImages((prev) => ({ ...prev, 0: true }))}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-sm text-[#4B5563]">
                  {listing.neighborhood}
                </div>
              )}
            </div>
            <div className="col-span-4 grid h-full min-h-0 grid-rows-2 gap-3">
              {[1, 2].map((idx) => {
                const src = photos[idx] ?? photos[0];
                return (
                  <div
                    key={idx}
                    className="h-full min-h-0 overflow-hidden rounded-2xl border border-[#E6E4DF] bg-[#F2F1EE]"
                  >
                    {!failedImages[idx] ? (
                      <img
                        src={src}
                        alt={`${listing.title} detail ${idx + 1}`}
                        width={600}
                        height={380}
                        className="h-full w-full object-cover"
                        onError={() => setFailedImages((prev) => ({ ...prev, [idx]: true }))}
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-[#4B5563]">
                        {listing.housingType}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        <div className="overflow-hidden rounded-[14px] border border-[#E5E0D8] bg-white">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="relative aspect-[16/10] bg-[#14191F] lg:col-span-8">
              <img
                src={photos[activeChapterIndex % photos.length]}
                alt={currentChapter?.title ?? listing.title}
                width={1000}
                height={625}
                className="h-full w-full object-cover opacity-80"
              />
              <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-[#14191F]/80 via-transparent to-[#14191F]/30 p-4 text-white">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-2 rounded-full bg-[#0B5D5D] px-3 py-1 font-semibold">
                    <Play className="h-3 w-3 fill-white" aria-hidden="true" />
                    Verified Walkthrough
                  </span>
                  <span className="tabular-nums font-mono">
                    {currentChapter?.timestamp ?? "00:00"}
                  </span>
                </div>
                <div>
                  <p className="text-base font-semibold">{currentChapter?.title}</p>
                  <p className="mt-1 text-xs text-white/90">{currentChapter?.summary}</p>
                </div>
              </div>
            </div>

            <div className="border-t border-[#E5E0D8] p-4 lg:col-span-4 lg:border-l lg:border-t-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#6E7781]">
                Walkthrough Chapters
              </p>
              <div className="mt-3 space-y-2">
                {chapters.map((chapter, idx) => {
                  const active = idx === activeChapterIndex;
                  return (
                    <button
                      key={chapter.title}
                      type="button"
                      onClick={() => setActiveChapterIndex(idx)}
                      className={`btn-tactile flex w-full items-start gap-3 rounded-lg border p-3 text-left ${
                        active
                          ? "border-[#0F5C5C] bg-[#FAF8F5]"
                          : "border-[#E5E0D8] bg-white hover:bg-[#FAF8F5]"
                      }`}
                    >
                      <span className="tabular-nums shrink-0 rounded bg-[#EFECE6] px-2 py-1 font-mono text-[11px] font-semibold text-[#111827]">
                        {chapter.timestamp}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#111827]">{chapter.title}</p>
                        <p className="mt-1 text-xs text-[#374151]">{chapter.summary}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
