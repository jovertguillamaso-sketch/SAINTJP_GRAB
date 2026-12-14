import { useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import { supabase } from "../../lib/supabase.js";

export default function LogoUploader({ store, say, reload }) {
  const [busy, setBusy] = useState(false);

  async function save(file) {
    setBusy(true);
    try {
      let url = null;
      if (file) {
        if (!file.type.startsWith("image/") || file.size > 2 * 1024 * 1024) throw new Error("Choose an image up to 2 MB.");
        const path = `logos/${store.id}-${Date.now()}.${file.name.split(".").pop()}`;
        const bucket = supabase.storage.from("product-images");
        const { error } = await bucket.upload(path, file);
        if (error) throw error;
        url = bucket.getPublicUrl(path).data.publicUrl;
      }
      const { data, error } = await supabase.from("stores").update({ logo_url: url }).eq("id", store.id).select();
      if (error) throw error;
      if (!data.length) throw new Error("You are not allowed to change this store.");
      await reload();
      say("ok", file ? "Store logo updated." : "Store logo removed.");
    } catch (e) {
      say("error", e.message || "Could not save the logo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="orders-actions">
      <label className="secondary-button">
        <ImagePlus size={16} /> {busy ? "Saving..." : "Upload store logo"}
        <input type="file" accept="image/*" hidden disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) save(f); }} />
      </label>
      {store.logoUrl && <button type="button" className="secondary-button" disabled={busy} onClick={() => save(null)}><Trash2 size={16} /> Remove</button>}
    </div>
  );
}
