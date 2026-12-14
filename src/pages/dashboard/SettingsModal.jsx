import { User, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "../../context/AuthContext.jsx";

export default function SettingsModal({ onClose }) {
  const { user, updateProfile, changePassword } = useAuth();

  const [name, setName] = useState(user.name);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(user.picture || "");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  // Esc closes the dialog, so it can never trap the screen
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function pickPicture(event) {
    const chosen = event.target.files?.[0];
    if (!chosen) return;
    if (!chosen.type.startsWith("image/")) return setMessage("Please select an image.");
    setFile(chosen);
    setPreview(URL.createObjectURL(chosen));
  }

  async function onSaveProfile(event) {
    event.preventDefault();
    setBusy(true);
    const error = await updateProfile({ name, pictureFile: file });
    setBusy(false);
    if (!error) setFile(null);
    setMessage(error || "Profile updated.");
  }

  async function onChangePassword(event) {
    event.preventDefault();
    if (newPassword !== confirm) return setMessage("New passwords do not match.");
    setBusy(true);
    const error = await changePassword(oldPassword, newPassword);
    setBusy(false);
    if (error) return setMessage(error);
    setOldPassword(""); setNewPassword(""); setConfirm("");
    setMessage("Password changed.");
  }

  return createPortal(
    <div className="overlay" onClick={(event) => event.target === event.currentTarget && onClose()}>
      <section className="settings-card" role="dialog" aria-modal="true" aria-label="Settings">
        <div className="modal-heading">
          <div>
            <span className="eyebrow">ACCOUNT MANAGEMENT</span>
            <h2>Settings</h2>
          </div>
          <button className="close-button" onClick={onClose} aria-label="Close settings"><X size={18} /></button>
        </div>

        <div className="profile-preview">
          {preview ? <img src={preview} alt="Profile" /> : <div className="profile-placeholder"><User size={32} /></div>}
          <div>
            <strong>{name}</strong>
            <span>{user.email}</span>
          </div>
        </div>

        <form className="settings-form" onSubmit={onSaveProfile}>
          <h3>Edit profile</h3>
          <label className="field"><span>Profile picture</span><input type="file" accept="image/*" onChange={pickPicture} /></label>
          <label className="field"><span>Full name</span><input value={name} onChange={(e) => setName(e.target.value)} required /></label>
          <label className="field"><span>Email address</span><input value={user.email} readOnly /></label>
          <button className="primary-button" disabled={busy}>{busy ? "SAVING..." : "SAVE PROFILE"}</button>
        </form>

        {user.provider !== "email" ? (
          <div className="notice">You signed in with {user.provider === "google" ? "Google" : "Facebook"}, so there is no password to change here.</div>
        ) : (
          <form className="settings-form" onSubmit={onChangePassword}>
            <h3>Change password</h3>
            <label className="field"><span>Current password</span><input type="password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} autoComplete="current-password" required /></label>
            <label className="field"><span>New password</span><input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={8} autoComplete="new-password" required /></label>
            <label className="field"><span>Confirm new password</span><input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} minLength={8} autoComplete="new-password" required /></label>
            <button className="primary-button" disabled={busy}>CHANGE PASSWORD</button>
          </form>
        )}

        {message && <div className="notice" role="status">{message}</div>}

        <button className="secondary-button full-width" onClick={onClose}>CLOSE SETTINGS</button>
      </section>
    </div>,
    document.body
  );
}
