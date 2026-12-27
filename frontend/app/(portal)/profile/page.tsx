"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { getInitials, JOB_CATEGORIES } from "@/lib/constants";
import { craftsmanService } from "@/lib/services/craftsmanService";
import {
  verificationService,
  type VerificationDoc,
} from "@/lib/services/verificationService";
import { createClient } from "@/utils/supabase/client";
import {
  ShieldCheckIcon,
  UploadIcon,
} from "../../components/Icons";
import { usePortal } from "../../components/PortalShell";

type ProfileTab = "profile" | "security" | "verification";

export default function ProfilePage() {
  const { userId, profile, refreshProfile } = usePortal();
  const [tab, setTab] = useState<ProfileTab>("profile");
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const kycInputRef = useRef<HTMLInputElement | null>(null);

  const [fullName, setFullName] = useState(profile.full_name);
  const [phone, setPhone] = useState(profile.phone ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");

  const [specializations, setSpecializations] = useState<string[]>([]);
  const [hourlyRate, setHourlyRate] = useState("");
  const [transportRate, setTransportRate] = useState("");
  const [yearsExperience, setYearsExperience] = useState("");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [verificationDoc, setVerificationDoc] =
    useState<VerificationDoc | null>(null);

  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingKyc, setUploadingKyc] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setFullName(profile.full_name);
    setPhone(profile.phone ?? "");
    setBio(profile.bio ?? "");
  }, [profile]);

  useEffect(() => {
    if (profile.role !== "craftsman") return;
    void craftsmanService
      .getCraftsmanById(userId)
      .then((data) => {
        setSpecializations(data.specialization ?? []);
        setHourlyRate(data.hourly_rate?.toString() ?? "");
        setTransportRate(data.transport_rate?.toString() ?? "");
        setYearsExperience(data.years_experience?.toString() ?? "");
      })
      .catch(() => {
        // craftsman_profiles row may not exist yet
      });

    void verificationService
      .getVerificationStatus(userId)
      .then((doc) => setVerificationDoc(doc))
      .catch(() => {});
  }, [profile.role, userId]);

  function toggleSpec(cat: string) {
    setSpecializations((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  }

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setFeedback(null);
    setUploadingAvatar(true);
    try {
      const supabase = createClient();
      const ext = file.name.split(".").pop() || "jpg";
      const filePath = `${userId}/${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, { upsert: true });
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: urlData.publicUrl })
        .eq("id", userId);
      if (updateError) throw updateError;

      await refreshProfile();
      setFeedback("Profilová fotografia bola aktualizovaná.");
    } catch (err) {
      console.error("Avatar upload failed:", err);
      setError("Nepodarilo sa nahrať fotografiu. Skúste menší obrázok.");
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSaving(true);
    try {
      const supabase = createClient();
      const { error: profErr } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim(),
          phone: phone.trim() || null,
          bio: bio.trim() || null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", userId);
      if (profErr) throw profErr;

      if (profile.role === "craftsman") {
        await craftsmanService.updateCraftsmanProfile(userId, {
          specialization: specializations,
          hourly_rate: hourlyRate ? Number(hourlyRate) : null,
          transport_rate: transportRate ? Number(transportRate) : null,
          years_experience: yearsExperience ? Number(yearsExperience) : 0,
        });
      }

      await refreshProfile();
      setFeedback("Zmeny profilu boli uložené.");
    } catch (err) {
      console.error("Save profile failed:", err);
      setError("Nepodarilo sa uložiť zmeny profilu.");
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordUpdate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    if (newPassword.length < 6) {
      setError("Nové heslo musí mať aspoň 6 znakov.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Heslá sa nezhodujú.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { error: pwErr } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (pwErr) throw pwErr;
      setNewPassword("");
      setConfirmPassword("");
      setFeedback("Heslo bolo úspešne zmenené.");
    } catch (err) {
      console.error("Password update error:", err);
      setError("Nepodarilo sa zmeniť heslo.");
    } finally {
      setSaving(false);
    }
  }

  async function handleKycUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setFeedback(null);
    setUploadingKyc(true);
    try {
      const doc = await verificationService.submitVerification(userId, file);
      setVerificationDoc(doc);
      await refreshProfile();
      setFeedback("Dokument bol odoslaný na overenie.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Nepodarilo sa nahrať dokument na overenie.",
      );
    } finally {
      setUploadingKyc(false);
    }
  }

  const tabs: { id: ProfileTab; label: string }[] = [
    { id: "profile", label: "Profil" },
    { id: "security", label: "Bezpečnosť" },
    ...(profile.role === "craftsman"
      ? [{ id: "verification" as const, label: "Overenie" }]
      : []),
  ];

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 lg:px-10 py-6 md:py-8 flex flex-col gap-6">
      <header>
        <h1 className="font-display text-[26px] leading-[32px] md:text-[32px] font-bold text-light-on-surface tracking-[-0.02em]">
          Profil a nastavenia
        </h1>
        <p className="text-[14px] text-light-on-surface-variant">
          {profile.email} ·{" "}
          {profile.role === "craftsman" ? "Účet remeselníka" : "Účet zákazníka"}
        </p>
      </header>

      <div className="flex items-center gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id);
              setError(null);
              setFeedback(null);
            }}
            className={cn(
              "px-4 py-2 rounded-[8px] text-[13px] font-semibold border cursor-pointer transition-colors",
              tab === t.id
                ? "bg-carbon-steel text-light-surface border-carbon-steel"
                : "bg-light-surface text-light-on-surface-variant border-divider hover:text-light-on-surface",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-[10px] bg-red-50 border border-red-200 px-4 py-3 text-[13px] text-light-error"
        >
          {error}
        </p>
      )}
      {feedback && (
        <p
          role="status"
          className="rounded-[10px] bg-emerald-50 border border-emerald-200 px-4 py-3 text-[13px] text-emerald-900"
        >
          {feedback}
        </p>
      )}

      {tab === "profile" && (
        <form
          onSubmit={handleSaveProfile}
          className="rounded-[12px] bg-light-surface border border-divider p-5 sm:p-7 flex flex-col gap-6"
        >
          {/* Avatar */}
          <div className="flex items-center gap-4">
            {profile.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={profile.avatar_url}
                alt={profile.full_name}
                className="w-16 h-16 rounded-full object-cover border border-divider shrink-0"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-carbon-steel text-craft-amber font-display font-bold text-[20px] flex items-center justify-center shrink-0">
                {getInitials(profile.full_name)}
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => avatarInputRef.current?.click()}
                className="inline-flex items-center gap-2 min-h-[38px] px-4 rounded-[8px] border border-divider bg-light-surface-container text-[13px] font-semibold text-light-on-surface hover:border-light-outline-strong cursor-pointer w-fit"
              >
                <UploadIcon className="w-4 h-4 text-craft-amber" />
                <span>
                  {uploadingAvatar ? "Nahrávam…" : "Zmeniť fotografiu"}
                </span>
              </button>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleAvatarChange}
              />
              <span className="text-[12px] text-light-on-surface-variant">
                JPG, PNG alebo WebP
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium text-light-on-surface">
                Meno a priezvisko
              </span>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="min-h-[46px] px-4 rounded-[8px] border border-divider text-[14px] focus:outline-none focus:border-light-outline-strong"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[13px] font-medium text-light-on-surface">
                Telefónne číslo
              </span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+421 900 123 456"
                className="min-h-[46px] px-4 rounded-[8px] border border-divider text-[14px] focus:outline-none focus:border-light-outline-strong"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-light-on-surface">
              O mne / popis skúseností
            </span>
            <textarea
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Krátke predstavenie pre ostatných používateľov Majstruj…"
              className="px-4 py-3 rounded-[8px] border border-divider text-[14px] focus:outline-none focus:border-light-outline-strong resize-y"
            />
          </label>

          {profile.role === "craftsman" && (
            <div className="pt-4 border-t border-divider flex flex-col gap-4">
              <h2 className="font-display text-[16px] font-bold text-light-on-surface">
                Údaje remeselníka
              </h2>

              <div className="flex flex-col gap-2">
                <span className="text-[13px] font-medium text-light-on-surface">
                  Špecializácie
                </span>
                <div className="flex flex-wrap gap-2">
                  {JOB_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleSpec(cat)}
                      className={cn(
                        "px-3 py-1.5 rounded-[8px] text-[12px] font-medium border cursor-pointer transition-colors",
                        specializations.includes(cat)
                          ? "bg-craft-amber text-on-craft-amber border-craft-amber"
                          : "bg-light-surface-container text-light-on-surface border-divider",
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-medium text-light-on-surface">
                    Hodinová sadzba (€/hod)
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={hourlyRate}
                    onChange={(e) => setHourlyRate(e.target.value)}
                    placeholder="25"
                    className="min-h-[46px] px-4 rounded-[8px] border border-divider text-[14px] focus:outline-none focus:border-light-outline-strong"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-medium text-light-on-surface">
                    Výjazd (€)
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={transportRate}
                    onChange={(e) => setTransportRate(e.target.value)}
                    placeholder="15"
                    className="min-h-[46px] px-4 rounded-[8px] border border-divider text-[14px] focus:outline-none focus:border-light-outline-strong"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-medium text-light-on-surface">
                    Roky praxe
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={yearsExperience}
                    onChange={(e) => setYearsExperience(e.target.value)}
                    placeholder="5"
                    className="min-h-[46px] px-4 rounded-[8px] border border-divider text-[14px] focus:outline-none focus:border-light-outline-strong"
                  />
                </label>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-fit min-h-[46px] px-6 rounded-[8px] bg-craft-amber text-on-craft-amber text-[14px] font-semibold hover:opacity-95 cursor-pointer disabled:opacity-60"
          >
            {saving ? "Ukladám…" : "Uložiť zmeny"}
          </button>
        </form>
      )}

      {tab === "security" && (
        <form
          onSubmit={handlePasswordUpdate}
          className="rounded-[12px] bg-light-surface border border-divider p-5 sm:p-7 flex flex-col gap-4 max-w-xl"
        >
          <h2 className="font-display text-[18px] font-bold text-light-on-surface">
            Zmena hesla
          </h2>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-light-on-surface">
              Nové heslo
            </span>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Aspoň 6 znakov"
              className="min-h-[46px] px-4 rounded-[8px] border border-divider text-[14px] focus:outline-none focus:border-light-outline-strong"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] font-medium text-light-on-surface">
              Potvrdenie nového hesla
            </span>
            <input
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Zopakujte nové heslo"
              className="min-h-[46px] px-4 rounded-[8px] border border-divider text-[14px] focus:outline-none focus:border-light-outline-strong"
            />
          </label>
          <button
            type="submit"
            disabled={saving}
            className="w-fit min-h-[46px] px-6 rounded-[8px] bg-craft-amber text-on-craft-amber text-[14px] font-semibold hover:opacity-95 cursor-pointer disabled:opacity-60"
          >
            {saving ? "Mením heslo…" : "Aktualizovať heslo"}
          </button>
        </form>
      )}

      {tab === "verification" && profile.role === "craftsman" && (
        <section className="rounded-[12px] bg-light-surface border border-divider p-5 sm:p-7 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-[8px] bg-light-surface-container border border-divider flex items-center justify-center text-craft-amber">
              <ShieldCheckIcon />
            </div>
            <div>
              <h2 className="font-display text-[18px] font-bold text-light-on-surface">
                Overenie identity remeselníka
              </h2>
              <p className="text-[13px] text-light-on-surface-variant">
                Stav:{" "}
                <strong className="text-light-on-surface">
                  {profile.is_verified ||
                  profile.verification_status === "verified"
                    ? "Overený účet"
                    : profile.verification_status === "pending"
                      ? "Čaká na kontrolu"
                      : profile.verification_status === "rejected"
                        ? "Zamietnuté"
                        : "Neoverený"}
                </strong>
              </p>
            </div>
          </div>

          {verificationDoc?.rejection_reason && (
            <p className="rounded-[8px] bg-red-50 border border-red-200 px-4 py-3 text-[13px] text-red-900">
              Dôvod zamietnutia: {verificationDoc.rejection_reason}
            </p>
          )}

          <p className="text-[14px] text-light-on-surface-variant">
            Nahrajte doklad totožnosti alebo živnostenské oprávnenie (JPG, PNG,
            WebP alebo PDF, max. 5 MB). Overenie zvyšuje dôveryhodnosť vášho
            profilu u klientov.
          </p>

          <div>
            <button
              type="button"
              disabled={uploadingKyc}
              onClick={() => kycInputRef.current?.click()}
              className="inline-flex items-center gap-2 min-h-[46px] px-5 rounded-[8px] bg-craft-amber text-on-craft-amber text-[14px] font-semibold hover:opacity-95 cursor-pointer disabled:opacity-60"
            >
              <UploadIcon className="w-4 h-4" />
              <span>
                {uploadingKyc
                  ? "Nahrávam dokument…"
                  : "Nahrať dokument na overenie"}
              </span>
            </button>
            <input
              ref={kycInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              className="hidden"
              onChange={handleKycUpload}
            />
          </div>
        </section>
      )}
    </div>
  );
}
