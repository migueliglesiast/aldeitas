"use client";
import { useState } from "react";
import Link from "next/link";
import { useLocale } from "@/lib/i18n/locale-context";

type UnitInput = {
  name_of_unit: string;
  num_of_guests: number;
  description: string;
  private_ammenities?: string;
  number_of_beds: number;
  number_of_bathrooms: number;
  cost_night: number;
  calendar?: string;
};

export default function SignUpPage() {
  const { locale } = useLocale();
  const L = (es: string, en: string) => (locale === "en" ? en : es);
  const [form, setForm] = useState({
    username: "",
    hotel_name: "",
    email: "",
    password: "",
    phone_number: "",
    instagram_link: "",
    short_description: "",
    public_ammenities: "",
  });
  const [units, setUnits] = useState<UnitInput[]>([]);
  const [numRooms, setNumRooms] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function initializeUnits(count: number) {
    const arr: UnitInput[] = [];
    for (let i = 0; i < count; i++) {
      arr.push({ name_of_unit: "", num_of_guests: 1, description: "", number_of_beds: 1, number_of_bathrooms: 1, cost_night: 100 });
    }
    setUnits(arr);
  }

  function updateUnit(index: number, patch: Partial<UnitInput>) {
    setUnits((arr) => arr.map((u, i) => (i === index ? { ...u, ...patch } : u)));
  }

  function removeUnit(index: number) {
    setUnits((arr) => arr.filter((_, i) => i !== index));
  }

  const slideKeys = [
    "welcome",
    "rooms",
    ...units.map((_, i) => `unit-${i}`),
    "details",
    "finish",
  ];

  /** Mirrors the server schema in /api/auth/sign-up so a step cannot be skipped blank. */
  function validateStep(index: number): string | null {
    const key = slideKeys.at(index);
    if (!key) return null;

    if (key === "welcome") {
      if (form.username.trim().length < 3) return L("El usuario debe tener al menos 3 caracteres.", "Username must be at least 3 characters.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return L("Escribe un correo válido.", "Enter a valid email address.");
      if (form.password.length < 6) return L("La contraseña debe tener al menos 6 caracteres.", "Password must be at least 6 characters.");
      if (!form.hotel_name.trim()) return L("Escribe el nombre de tu hotel.", "Enter the name of your hotel.");
      return null;
    }

    const unitMatch = /^unit-(\d+)$/.exec(key);
    if (unitMatch) {
      const unit = units.at(Number(unitMatch[1]));
      if (!unit) return null;
      if (!unit.name_of_unit.trim()) return L("Ponle nombre a este cuarto.", "Give this room a name.");
      if (!unit.description.trim()) return L("Agrega una descripción corta del cuarto.", "Add a short description for this room.");
    }

    return null;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    for (let i = 0; i < slideKeys.length; i++) {
      const message = validateStep(i);
      if (message) {
        setStep(i);
        setError(message);
        return;
      }
    }
    setLoading(true);
    setError(null);
    const res = await fetch("/api/auth/sign-up", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, units }),
    });
    if (res.ok) {
      window.location.href = "/";
    } else {
      let data: any = {};
      try {
        data = await res.json();
      } catch {
        const txt = await res.text();
        data = { error: txt || L("No se pudo crear la cuenta", "Failed to sign up") };
      }
      setError(typeof data.error === "string" ? data.error : L("No se pudo crear la cuenta", "Failed to sign up"));
    }
    setLoading(false);
  }

  const slides = [
    {
      key: "welcome",
      render: (
        <div className="space-y-3">
          <h1 className="text-2xl font-semibold">{L("¡Bienvenido a la familia Aldeita!", "Welcome to the Aldeita Family!")}</h1>
          <p className="text-gray-600">{L("Empecemos creando tu cuenta.", "Let’s start by creating your account.")}</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input className="rounded border px-3 py-2" placeholder={L("Usuario", "Username")} value={form.username} onChange={(e) => update("username", e.target.value)} />
            <input className="rounded border px-3 py-2" placeholder={L("Correo", "Email")} value={form.email} onChange={(e) => update("email", e.target.value)} />
            <input className="rounded border px-3 py-2" placeholder={L("Contraseña", "Password")} type="password" value={form.password} onChange={(e) => update("password", e.target.value)} />
            <input className="rounded border px-3 py-2" placeholder={L("Nombre del hotel", "Name of hotel")} value={form.hotel_name} onChange={(e) => update("hotel_name", e.target.value)} />
          </div>
        </div>
      ),
    },
    {
      key: "rooms",
      render: (
        <div className="space-y-3">
          <h2 className="text-xl font-medium">{L("¿Cuántos cuartos?", "How many rooms?")}</h2>
          <input className="w-40 rounded border px-3 py-2" type="number" min={0} value={numRooms ?? 0} onChange={(e) => setNumRooms(Number(e.target.value))} />
          <button type="button" className="rounded border px-3 py-2 hover:bg-gray-50" onClick={() => initializeUnits(Math.max(0, numRooms || 0))}>{L("Confirmar", "Set rooms")}</button>
          {units.length > 0 && <div className="text-sm text-gray-600">{L(`Ahora describirás ${units.length} cuarto(s).`, `You will describe ${units.length} room(s) next.`)}</div>}
        </div>
      ),
    },
    ...units.map((u, i) => ({
      key: `unit-${i}`,
      render: (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-medium">{L(`Describe el cuarto ${i + 1} de ${units.length}`, `Describe room ${i + 1} of ${units.length}`)}</h2>
            <div className="text-sm text-gray-500">{L("Usa los botones de abajo para avanzar", "Use the arrows below to navigate")}</div>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input className="rounded border px-3 py-2" placeholder={L("Nombre del cuarto", "Name of unit")} value={u.name_of_unit} onChange={(e) => updateUnit(i, { name_of_unit: e.target.value })} />
            <input className="rounded border px-3 py-2" placeholder={L("Huéspedes", "Guests")} type="number" min={1} value={u.num_of_guests} onChange={(e) => updateUnit(i, { num_of_guests: Number(e.target.value) })} />
            <input className="rounded border px-3 py-2" placeholder={L("Camas", "Beds")} type="number" min={0} value={u.number_of_beds} onChange={(e) => updateUnit(i, { number_of_beds: Number(e.target.value) })} />
            <input className="rounded border px-3 py-2" placeholder={L("Baños", "Bathrooms")} type="number" min={0} step="0.5" value={u.number_of_bathrooms} onChange={(e) => updateUnit(i, { number_of_bathrooms: Number(e.target.value) })} />
            <input className="rounded border px-3 py-2" placeholder={L("Precio por noche (USD)", "Cost per night (USD)")} type="number" min={0} step="0.01" value={u.cost_night} onChange={(e) => updateUnit(i, { cost_night: Number(e.target.value) })} />
            <input className="rounded border px-3 py-2" placeholder={L("Enlace iCal del calendario (opcional)", "Calendar iCal URL (optional)")} value={u.calendar ?? ""} onChange={(e) => updateUnit(i, { calendar: e.target.value })} />
            <input className="sm:col-span-2 rounded border px-3 py-2" placeholder={L("Amenidades privadas (separadas por coma)", "Private amenities (comma separated)")} value={u.private_ammenities ?? ""} onChange={(e) => updateUnit(i, { private_ammenities: e.target.value })} />
            <textarea className="sm:col-span-2 rounded border px-3 py-2" placeholder={L("Descripción del cuarto", "Unit description")} value={u.description} onChange={(e) => updateUnit(i, { description: e.target.value })} />
          </div>
        </div>
      ),
    })),
    {
      key: "details",
      render: (
        <div className="space-y-3">
          <h2 className="text-xl font-medium">{L("Cuéntanos más de ti", "Tell us more about you")}</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input className="rounded border px-3 py-2" placeholder={L("Teléfono", "Phone number")} value={form.phone_number} onChange={(e) => update("phone_number", e.target.value)} />
            <input className="rounded border px-3 py-2" placeholder={L("Enlace de Instagram (https://...)", "Instagram link (https://...)")} value={form.instagram_link} onChange={(e) => update("instagram_link", e.target.value)} />
            <input className="sm:col-span-2 rounded border px-3 py-2" placeholder={L("Amenidades compartidas", "Public amenities")} value={form.public_ammenities} onChange={(e) => update("public_ammenities", e.target.value)} />
            <textarea className="sm:col-span-2 rounded border px-3 py-2" placeholder={L("Descripción corta", "Short description")} value={form.short_description} onChange={(e) => update("short_description", e.target.value)} />
          </div>
        </div>
      ),
    },
    {
      key: "finish",
      render: (
        <div className="space-y-3">
          <h2 className="text-xl font-medium">{L("¡Todo listo!", "You’re all set!")}</h2>
          <p className="text-gray-600">{L("Haz clic en Terminar para crear tu cuenta y publicar tu hotel.", "Click Finish to create your account and publish your hotel.")}</p>
          <button disabled={loading} onClick={onSubmit as any} className="rounded-xl bg-brand px-4 py-2 font-semibold text-white hover:bg-brand-dark disabled:opacity-60">{loading ? L("Enviando...", "Submitting...") : L("Terminar", "Finish")}</button>
          {error && <div className="text-sm text-red-600">{error}</div>}
        </div>
      ),
    },
  ];

  function next() {
    const message = validateStep(step);
    if (message) {
      setError(message);
      return;
    }
    setError(null);
    setStep((s) => Math.min(slides.length - 1, s + 1));
  }
  function prev() {
    setError(null);
    setStep((s) => Math.max(0, s - 1));
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="relative overflow-hidden rounded border p-5">
        {slides[step]?.render}
        {error && slides[step]?.key !== "finish" && (
          <div className="mt-3 text-sm text-red-600">{error}</div>
        )}
        <div className="mt-6 flex items-center justify-between">
          <button type="button" onClick={prev} className="rounded border px-3 py-2 hover:bg-gray-50">{L("Atrás", "Back")}</button>
          <div className="text-sm text-gray-500">{L(`Paso ${step + 1} de ${slides.length}`, `Step ${step + 1} of ${slides.length}`)}</div>
          <button type="button" onClick={next} className="rounded border px-3 py-2 hover:bg-gray-50">{L("Siguiente", "Next")}</button>
        </div>
      </div>
      <p className="mt-3 text-sm text-gray-600">
        {L("¿Ya tienes cuenta?", "Already have an account?")} <Link className="text-black underline" href="/sign-in">{L("Inicia sesión", "Sign in")}</Link>
      </p>
    </div>
  );
}


