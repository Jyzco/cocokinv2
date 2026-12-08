"use client";

import { useState } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Icon } from "@/components/ui/Icons";
import type { MenuItem, Place } from "@/lib/types";
import { formatRupiah } from "@/lib/utils";
import { useAppStore, useToast } from "@/store/app-store";

interface MenuEditorSheetProps {
  open: boolean;
  onClose: () => void;
  place: Place;
}

export function MenuEditorSheet({ open, onClose, place }: MenuEditorSheetProps) {
  const updateMenu = useAppStore((s) => s.updateMenu);
  const toast = useToast((s) => s.show);

  const [menu, setMenu] = useState<MenuItem[]>(place.menu);
  const [newItemName, setNewItemName] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");
  const [newItemGroup, setNewItemGroup] = useState("Kopi");
  const [saving, setSaving] = useState(false);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim() || !newItemPrice) return;
    const priceNum = Math.max(0, parseInt(newItemPrice.replace(/\D/g, ""), 10) || 0);

    const item: MenuItem = {
      name: newItemName.trim(),
      price: priceNum,
      group: newItemGroup.trim() || "Menu",
    };

    setMenu((prev) => [...prev, item]);
    setNewItemName("");
    setNewItemPrice("");
  };

  const handleRemoveItem = (index: number) => {
    setMenu((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    setSaving(true);
    const ok = await updateMenu(place.id, menu);
    setSaving(false);
    if (ok) {
      toast("Menu & harga berhasil diperbarui ✓", "success");
      onClose();
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Kelola Menu & Harga"
      subtitle={place.name}
      footer={
        <div className="cta !mt-0">
          <button type="button" onClick={onClose} className="btn sec p">
            Batal
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="btn pri p disabled:opacity-50"
          >
            <Icon name="check" />
            <span>{saving ? "Menyimpan..." : "Simpan Perubahan"}</span>
          </button>
        </div>
      }
    >
      <div className="space-y-5 pt-3 pb-4">
        <section className="card space-y-3">
          <div className="micro text-[#FFD154]">Tambah Menu Baru</div>
          <form onSubmit={handleAddItem} className="space-y-2.5">
            <div>
              <label className="micro text-[#9A9AA2] block mb-1">Nama Menu</label>
              <input
                type="text"
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                placeholder="Contoh: Es Kopi Susu Aren"
                className="w-full rounded-[18px] bg-[#2E2E33] px-4 py-2.5 text-sm text-white placeholder:text-[#9A9AA2] focus:outline-none focus:ring-2 focus:ring-[#A8ECFF]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="micro text-[#9A9AA2] block mb-1">Grup</label>
                <input
                  type="text"
                  value={newItemGroup}
                  onChange={(e) => setNewItemGroup(e.target.value)}
                  placeholder="Kopi, Makanan"
                  className="w-full rounded-[18px] bg-[#2E2E33] px-4 py-2.5 text-sm text-white placeholder:text-[#9A9AA2] focus:outline-none focus:ring-2 focus:ring-[#A8ECFF]"
                />
              </div>
              <div>
                <label className="micro text-[#9A9AA2] block mb-1">Harga (Rp)</label>
                <input
                  type="number"
                  value={newItemPrice}
                  onChange={(e) => setNewItemPrice(e.target.value)}
                  placeholder="25000"
                  min="0"
                  step="1000"
                  className="w-full rounded-[18px] bg-[#2E2E33] px-4 py-2.5 text-sm text-white mono placeholder:text-[#9A9AA2] focus:outline-none focus:ring-2 focus:ring-[#A8ECFF]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!newItemName.trim() || !newItemPrice}
              className="btn yel p w-full !h-11 disabled:opacity-40 text-xs"
            >
              <Icon name="plus" size={16} />
              <span>Tambahkan ke Daftar Menu</span>
            </button>
          </form>
        </section>

        <section className="space-y-2.5">
          <div className="row">
            <span className="micro text-[#9A9AA2]">Daftar Menu ({menu.length})</span>
            <span className="text-[11px] text-[#9A9AA2]">Transparan untuk pengunjung</span>
          </div>

          {menu.length === 0 ? (
            <div className="empty card">Belum ada menu yang didaftarkan.</div>
          ) : (
            <div className="space-y-2">
              {menu.map((item, idx) => (
                <div key={`${item.name}-${idx}`} className="card row !py-3 !px-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-white text-sm truncate">{item.name}</p>
                    <p className="text-xs text-[#9A9AA2]">
                      {item.group ?? "Menu"} ·{" "}
                      <span className="mono text-[#A8ECFF]">
                        {item.price === 0 ? "Gratis" : formatRupiah(item.price)}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(idx)}
                    className="orb dark p"
                    style={{ width: 36, height: 36 }}
                    aria-label={`Hapus ${item.name}`}
                  >
                    <Icon name="trash" size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </BottomSheet>
  );
}
