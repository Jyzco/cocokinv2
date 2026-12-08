"use client";

import { useRef, useState } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Icon } from "@/components/ui/Icons";
import { SmartImage } from "@/components/ui/SmartImage";
import { CAT_VISUAL } from "@/lib/bento-theme";
import { COVER_PHOTO_PRESETS, compressImageFile } from "@/lib/image-upload";
import type { Place } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useAppStore, useToast } from "@/store/app-store";

interface CoverPhotoSheetProps {
  open: boolean;
  onClose: () => void;
  place: Place;
}

/**
 * Custom Front Photo (Foto Depan) manager for Place Owners and Admins.
 * Sets `images[0]` which drives the cover photo shown on cards across Beranda,
 * Filter & Cocok, Tersimpan, and Detail Tempat.
 */
export function CoverPhotoSheet({ open, onClose, place }: CoverPhotoSheetProps) {
  const editPlace = useAppStore((s) => s.editPlace);
  const toast = useToast((s) => s.show);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [images, setImages] = useState<string[]>(
    place.images.length > 0 ? place.images : [COVER_PHOTO_PRESETS[0].url]
  );
  const [customUrl, setCustomUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const frontImage = images[0] || "";
  const vis = CAT_VISUAL[place.category];

  const setAsFront = (url: string) => {
    const clean = url.trim();
    if (!clean) return;
    setImages((prev) => [clean, ...prev.filter((u) => u !== clean)]);
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast("Pilih file gambar (JPG/PNG/WebP)", "error");
      return;
    }

    setUploading(true);
    try {
      const dataUrl = await compressImageFile(file);
      setAsFront(dataUrl);
      toast("Foto diunggah & dijadikan foto depan", "success");
    } catch {
      toast("Gagal memproses gambar", "error");
    } finally {
      setUploading(false);
    }
  };

  const handleAddUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const url = customUrl.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url) && !url.startsWith("data:image/")) {
      toast("Masukkan URL gambar valid (https://...)", "error");
      return;
    }
    setAsFront(url);
    setCustomUrl("");
    toast("URL ditambahkan sebagai foto depan", "success");
  };

  const handleRemove = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    if (images.length === 0) {
      toast("Minimal pilih 1 foto depan", "error");
      return;
    }
    setSaving(true);
    const ok = await editPlace(place.id, { images });
    setSaving(false);
    if (ok) {
      toast("Foto depan tempat berhasil disimpan ✓", "success");
      onClose();
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Atur Foto Depan"
      subtitle={place.name}
      footer={
        <div className="cta !mt-0">
          <button type="button" onClick={onClose} className="btn sec p">
            Batal
          </button>
          <button
            type="button"
            disabled={saving || images.length === 0}
            onClick={handleSave}
            className="btn pri p disabled:opacity-50"
          >
            <Icon name="check" />
            <span>{saving ? "Menyimpan..." : "Simpan Foto Depan"}</span>
          </button>
        </div>
      }
    >
      <div className="space-y-4 pt-3 pb-4">
        {/* Live Preview Card */}
        <section className="card space-y-2.5">
          <div className="row">
            <span className="micro text-[#FFD154]">Pratinjau Kartu Depan</span>
            <span
              className="mpill"
              style={{ background: vis.bg, color: vis.fg }}
            >
              {vis.shortLabel}
            </span>
          </div>

          <div className="item !bg-[#2E2E33]">
            <div className="av photo" style={{ background: vis.bg }}>
              <SmartImage
                src={frontImage}
                alt={place.name}
                category={place.category}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="row justify-start gap-2">
                <span className="mpill">95%</span>
                <span className="micro text-[#9A9AA2] truncate">{place.area}</span>
              </div>
              <h4 className="truncate text-white">{place.name}</h4>
              <div className="mt text-[11px] text-[#9A9AA2]">
                Foto ini akan tampil di Beranda &amp; Filter
              </div>
            </div>
          </div>
        </section>

        {/* Upload from device */}
        <section className="card space-y-3">
          <div className="micro text-[#A8ECFF]">Unggah atau Tambah URL</div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleUploadFile}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="btn yel p w-full !h-11 text-xs disabled:opacity-50"
          >
            <Icon name="image" size={16} />
            <span>{uploading ? "Memproses foto..." : "Upload Foto dari Perangkat"}</span>
          </button>

          <form onSubmit={handleAddUrl} className="cin !mt-0 !bg-[#2E2E33]">
            <input
              type="url"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="Tempel URL foto (https://...)"
              aria-label="URL foto custom"
            />
            <button type="submit" className="send p" aria-label="Jadikan foto depan">
              <Icon name="plus" size={16} />
            </button>
          </form>
        </section>

        {/* Current Gallery & Reorder */}
        <section className="card space-y-2.5">
          <div className="row">
            <span className="micro text-[#9A9AA2]">Galeri Tempat ({images.length})</span>
            <span className="text-[11px] text-[#9A9AA2]">Ketuk foto untuk dijadikan depan</span>
          </div>

          {images.length === 0 ? (
            <p className="text-xs text-[#9A9AA2] text-center py-3">
              Belum ada foto. Pilih preset atau unggah foto baru.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {images.map((url, idx) => {
                const isFront = idx === 0;
                return (
                  <div
                    key={`${url.slice(0, 48)}-${idx}`}
                    className={cn(
                      "relative rounded-[20px] overflow-hidden border-2 bg-[#2E2E33]",
                      isFront ? "border-[#FFD154]" : "border-[#2E2E33]"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setAsFront(url)}
                      className="block w-full h-28 text-left"
                      aria-label={isFront ? "Foto depan aktif" : "Jadikan foto depan"}
                    >
                      <SmartImage
                        src={url}
                        alt={`Foto ${idx + 1}`}
                        category={place.category}
                        className="w-full h-full object-cover"
                      />
                    </button>

                    <span
                      className="absolute top-2 left-2 rounded-full px-2 py-0.5 text-[10px] font-bold mono"
                      style={{
                        background: isFront ? "var(--yellow)" : "rgba(20,20,22,0.82)",
                        color: isFront ? "var(--ink)" : "var(--white)",
                      }}
                    >
                      {isFront ? "FOTO DEPAN" : "Pilih"}
                    </span>

                    {images.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemove(idx)}
                        className="orb dark p absolute top-1.5 right-1.5"
                        style={{ width: 28, height: 28 }}
                        aria-label="Hapus foto"
                      >
                        <Icon name="x" size={12} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Quick Presets */}
        <section className="card space-y-2">
          <div className="micro text-[#9A9AA2]">Preset Foto Cepat</div>
          <div className="chips">
            {COVER_PHOTO_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setAsFront(p.url)}
                className={cn("chip p", frontImage === p.url && "on")}
              >
                {p.label}
              </button>
            ))}
          </div>
        </section>
      </div>
    </BottomSheet>
  );
}
