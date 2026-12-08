"use client";

import { useRef, useState } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Icon } from "@/components/ui/Icons";
import { SmartImage } from "@/components/ui/SmartImage";
import { CAT_VISUAL } from "@/lib/bento-theme";
import { COVER_PHOTO_PRESETS, compressImageFile } from "@/lib/image-upload";
import {
  ACTIVITIES,
  ATMOSPHERES,
  CATEGORIES,
  FACILITIES,
} from "@/lib/constants";
import type {
  Activity,
  Atmosphere,
  Category,
  CrowdLevel,
  Facility,
  MenuItem,
  Place,
} from "@/lib/types";
import { cn, formatRupiah, formatRupiahShort } from "@/lib/utils";
import { useAppStore, useToast, type NewPlaceInput } from "@/store/app-store";

interface NewPlaceSheetProps {
  open: boolean;
  onClose: () => void;
  editingPlace?: Place | null;
}

const AREA_PRESETS = [
  { area: "Tembalang", lat: -7.052, lng: 110.44 },
  { area: "Simpang Lima", lat: -6.9904, lng: 110.4228 },
  { area: "Kota Lama", lat: -6.968, lng: 110.428 },
  { area: "Gajahmungkur", lat: -7.005, lng: 110.418 },
  { area: "Blok M", lat: -6.2443, lng: 106.8004 },
  { area: "Senopati", lat: -6.2335, lng: 106.8125 },
];

export function NewPlaceSheet({ open, onClose, editingPlace }: NewPlaceSheetProps) {
  const submitPlace = useAppStore((s) => s.submitPlace);
  const editPlace = useAppStore((s) => s.editPlace);
  const ownerName = useAppStore((s) => s.ownerName);
  const toast = useToast((s) => s.show);
  const isEditing = Boolean(editingPlace);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(editingPlace?.name ?? "");
  const [category, setCategory] = useState<Category>(editingPlace?.category ?? "cafe");
  const [description, setDescription] = useState(editingPlace?.description ?? "");
  const [area, setArea] = useState(editingPlace?.area ?? AREA_PRESETS[0].area);
  const [address, setAddress] = useState(editingPlace?.address ?? "");
  const [coords, setCoords] = useState(
    editingPlace?.coords ?? { lat: AREA_PRESETS[0].lat, lng: AREA_PRESETS[0].lng }
  );

  const [priceMin, setPriceMin] = useState(editingPlace?.priceMin ?? 25_000);
  const [priceMax, setPriceMax] = useState(editingPlace?.priceMax ?? 65_000);

  const [openTime, setOpenTime] = useState(editingPlace?.openHours.open ?? "09:00");
  const [closeTime, setCloseTime] = useState(editingPlace?.openHours.close ?? "22:00");

  const [atmospheres, setAtmospheres] = useState<Atmosphere[]>(
    editingPlace?.atmospheres ?? ["cozy", "work-friendly"]
  );
  const [facilities, setFacilities] = useState<Facility[]>(
    editingPlace?.facilities ?? ["ac", "wifi", "colokan"]
  );
  const [activities, setActivities] = useState<Activity[]>(
    editingPlace?.activities ?? ["kerja", "nongkrong"]
  );
  const crowdLevel: CrowdLevel = editingPlace?.crowdLevel ?? "low";

  const [imageUrl, setImageUrl] = useState(
    editingPlace?.images[0] ?? COVER_PHOTO_PRESETS[0].url
  );
  const [videoUrl, setVideoUrl] = useState(editingPlace?.videoUrl ?? "");

  const [menuItems, setMenuItems] = useState<MenuItem[]>(
    editingPlace?.menu ?? [
      { name: "Signature Coffee", price: 28_000, group: "Kopi" },
      { name: "Croissant / Pastry", price: 32_000, group: "Camilan" },
    ]
  );

  const [newMenuName, setNewMenuName] = useState("");
  const [newMenuPrice, setNewMenuPrice] = useState("");
  const [newMenuGroup, setNewMenuGroup] = useState("Kopi");

  const toggleIn = <T,>(arr: T[], val: T) =>
    arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];

  const handleSelectArea = (preset: (typeof AREA_PRESETS)[number]) => {
    setArea(preset.area);
    setCoords({ lat: preset.lat, lng: preset.lng });
  };

  const handleAddMenuItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMenuName.trim() || !newMenuPrice) return;
    const priceNum = Math.max(0, parseInt(newMenuPrice.replace(/\D/g, ""), 10) || 0);
    setMenuItems((prev) => [
      ...prev,
      { name: newMenuName.trim(), price: priceNum, group: newMenuGroup.trim() || "Menu" },
    ]);
    setNewMenuName("");
    setNewMenuPrice("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast("Nama tempat wajib diisi", "error");
      return;
    }
    if (!address.trim()) {
      toast("Alamat lengkap wajib diisi", "error");
      return;
    }
    if (priceMin > priceMax) {
      toast("Harga minimum tidak boleh melebihi harga maksimum", "error");
      return;
    }

    setSubmitting(true);
    try {
      if (editingPlace) {
        const ok = await editPlace(editingPlace.id, {
          name: name.trim(),
          category,
          description:
            description.trim() || `${name} adalah tempat yang nyaman di area ${area}.`,
          address: address.trim(),
          area,
          coords,
          priceMin,
          priceMax,
          atmospheres,
          facilities,
          activities,
          openHours: { open: openTime, close: closeTime },
          images: [imageUrl, ...editingPlace.images.filter((u) => u !== imageUrl)].filter(Boolean),
          videoUrl: videoUrl.trim() || undefined,
          resubmit: editingPlace.verification === "rejected",
        });
        if (ok) {
          toast(
            editingPlace.verification === "rejected"
              ? "Perubahan disimpan & diajukan ulang ✓"
              : "Perubahan tempat disimpan ✓",
            "success"
          );
          onClose();
        }
        return;
      }

      const payload: NewPlaceInput = {
        name: name.trim(),
        category,
        description:
          description.trim() || `${name} adalah tempat yang nyaman di area ${area}.`,
        address: address.trim(),
        area,
        coords,
        priceMin,
        priceMax,
        atmospheres,
        facilities,
        activities,
        crowdLevel,
        openHours: { open: openTime, close: closeTime },
        images: [imageUrl],
        videoUrl: videoUrl.trim() || undefined,
        menu: menuItems,
        ownerName: ownerName || "Pemilik Tempat",
      };

      const createdId = await submitPlace(payload);
      if (createdId) {
        toast("Tempat diajukan! Menunggu verifikasi kurator ✓", "success");
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputCls =
    "w-full rounded-[18px] bg-[#2E2E33] px-4 py-2.5 text-sm text-white placeholder:text-[#9A9AA2] focus:outline-none focus:ring-2 focus:ring-[#A8ECFF]";

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={isEditing ? "Edit Tempat" : "Daftarkan Tempat Baru"}
      subtitle={
        editingPlace?.verification === "rejected"
          ? "Perbaiki catatan kurator lalu ajukan ulang"
          : isEditing
          ? editingPlace?.name
          : "Jadikan tempatmu mudah ditemukan pengunjung yang tepat"
      }
      footer={
        <div className="cta !mt-0">
          <button type="button" onClick={onClose} className="btn sec p">
            Batal
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="btn pri p disabled:opacity-50"
          >
            <Icon name="check" />
            <span>
              {submitting
                ? "Menyimpan..."
                : editingPlace?.verification === "rejected"
                ? "Simpan & Ajukan Ulang"
                : isEditing
                ? "Simpan Perubahan"
                : "Ajukan Tempat"}
            </span>
          </button>
        </div>
      }
    >
      <div className="space-y-5 pt-3 pb-4">
        {/* Basic Info */}
        <section className="card space-y-3">
          <div className="micro text-[#FFD154]">Informasi Dasar</div>

          <div>
            <label className="micro text-[#9A9AA2] block mb-1">Nama Tempat *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Kopi Titik Temu"
              className={inputCls}
            />
          </div>

          <div>
            <label className="micro text-[#9A9AA2] block mb-1.5">Kategori</label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setCategory(c.value)}
                  className={cn("chip p", category === c.value && "on c")}
                >
                  {CAT_VISUAL[c.value].label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="micro text-[#9A9AA2] block mb-1">Deskripsi Singkat</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Ceritakan keistimewaan tempat atau menu andalanmu..."
              className={cn(inputCls, "resize-none")}
            />
          </div>
        </section>

        {/* Area & Address */}
        <section className="card space-y-3">
          <div className="micro text-[#A8ECFF]">Area &amp; Lokasi</div>
          <div className="chips">
            {AREA_PRESETS.map((preset) => (
              <button
                key={preset.area}
                type="button"
                onClick={() => handleSelectArea(preset)}
                className={cn("chip p", area === preset.area && "on")}
              >
                {preset.area}
              </button>
            ))}
          </div>

          <div>
            <label className="micro text-[#9A9AA2] block mb-1">Alamat Lengkap *</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Contoh: Jl. Prof. Soedarto No. 12, Tembalang"
              className={inputCls}
            />
          </div>
        </section>

        {/* Price & Hours */}
        <section className="card space-y-3">
          <div className="row">
            <span className="micro text-[#FF6B57]">Harga &amp; Jam Operasional</span>
            <span className="mono text-xs text-[#FFD154]">
              {formatRupiahShort(priceMin)} – {formatRupiahShort(priceMax)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="micro text-[#9A9AA2] block mb-1">Min / Orang</label>
              <input
                type="number"
                value={priceMin}
                step={5000}
                min={0}
                onChange={(e) => setPriceMin(Number(e.target.value))}
                className={cn(inputCls, "mono")}
              />
            </div>
            <div>
              <label className="micro text-[#9A9AA2] block mb-1">Maks / Orang</label>
              <input
                type="number"
                value={priceMax}
                step={5000}
                min={0}
                onChange={(e) => setPriceMax(Number(e.target.value))}
                className={cn(inputCls, "mono")}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="micro text-[#9A9AA2] block mb-1">Jam Buka</label>
              <input
                type="time"
                value={openTime}
                onChange={(e) => setOpenTime(e.target.value)}
                className={cn(inputCls, "mono")}
              />
            </div>
            <div>
              <label className="micro text-[#9A9AA2] block mb-1">Jam Tutup</label>
              <input
                type="time"
                value={closeTime}
                onChange={(e) => setCloseTime(e.target.value)}
                className={cn(inputCls, "mono")}
              />
            </div>
          </div>
        </section>

        {/* Attributes */}
        <section className="card space-y-4">
          <div>
            <div className="micro text-[#9A9AA2] mb-2">Suasana</div>
            <div className="flex flex-wrap gap-2">
              {ATMOSPHERES.map((a) => (
                <button
                  key={a.value}
                  type="button"
                  onClick={() => setAtmospheres((prev) => toggleIn(prev, a.value))}
                  className={cn("chip p", atmospheres.includes(a.value) && "on c")}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="micro text-[#9A9AA2] mb-2">Fasilitas</div>
            <div className="flex flex-wrap gap-2">
              {FACILITIES.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setFacilities((prev) => toggleIn(prev, f.value))}
                  className={cn("chip p", facilities.includes(f.value) && "on c")}
                >
                  {facilities.includes(f.value) && <Icon name="check" size={14} />}
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="micro text-[#9A9AA2] mb-2">Cocok untuk aktivitas</div>
            <div className="flex flex-wrap gap-2">
              {ACTIVITIES.map((a) => (
                <button
                  key={a.value}
                  type="button"
                  onClick={() => setActivities((prev) => toggleIn(prev, a.value))}
                  className={cn("chip p", activities.includes(a.value) && "on c")}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Photo URL & Upload */}
        <section className="card space-y-3">
          <div className="row">
            <span className="micro text-[#FFD154]">Foto Depan Tempat</span>
            <button
              type="button"
              disabled={uploadingPhoto}
              onClick={() => fileRef.current?.click()}
              className="chip p on c text-[11px] !py-1.5"
            >
              <Icon name="image" size={13} />
              <span>{uploadingPhoto ? "Memproses..." : "Upload Foto"}</span>
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file || !file.type.startsWith("image/")) return;
                setUploadingPhoto(true);
                try {
                  const dataUrl = await compressImageFile(file);
                  setImageUrl(dataUrl);
                  toast("Foto depan dipilih ✓", "success");
                } catch {
                  toast("Gagal membaca gambar", "error");
                } finally {
                  setUploadingPhoto(false);
                }
              }}
            />
          </div>

          <div className="h-32 w-full rounded-[20px] overflow-hidden bg-[#2E2E33]">
            <SmartImage
              src={imageUrl}
              alt={name || "Pratinjau foto depan"}
              category={category}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="chips">
            {COVER_PHOTO_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setImageUrl(p.url)}
                className={cn("chip p", imageUrl === p.url && "on")}
              >
                {p.label}
              </button>
            ))}
          </div>
          <input
            type="url"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://... URL gambar"
            className={inputCls}
          />
          <input
            type="url"
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder="https://... URL video vertikal (opsional)"
            className={inputCls}
          />
        </section>

        {/* Initial Menu */}
        {!isEditing && (
          <section className="card space-y-3">
            <div className="micro text-[#FFD154]">Menu Unggulan Awal</div>
            <div className="space-y-2">
              {menuItems.map((m, i) => (
                <div key={i} className="row rounded-[16px] bg-[#2E2E33] px-3.5 py-2.5 text-xs">
                  <span className="font-bold text-white truncate">
                    {m.name} <span className="text-[#9A9AA2]">({m.group})</span>
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="mono text-[#A8ECFF]">{formatRupiah(m.price)}</span>
                    <button
                      type="button"
                      onClick={() => setMenuItems((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-[#9A9AA2] hover:text-[#FF6B57]"
                      aria-label="Hapus menu"
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={newMenuName}
                onChange={(e) => setNewMenuName(e.target.value)}
                placeholder="Nama menu"
                className={cn(inputCls, "col-span-2 text-xs")}
              />
              <input
                type="number"
                value={newMenuPrice}
                onChange={(e) => setNewMenuPrice(e.target.value)}
                placeholder="Harga"
                className={cn(inputCls, "mono text-xs")}
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={newMenuGroup}
                onChange={(e) => setNewMenuGroup(e.target.value)}
                placeholder="Grup (Kopi/Makan)"
                className={cn(inputCls, "text-xs")}
              />
              <button
                type="button"
                onClick={handleAddMenuItem}
                className="btn yel p !h-10 !px-4 text-xs shrink-0"
              >
                <Icon name="plus" size={15} />
                <span>Tambah</span>
              </button>
            </div>
          </section>
        )}
      </div>
    </BottomSheet>
  );
}
