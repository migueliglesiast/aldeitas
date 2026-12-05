"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { formatMoney } from "@/lib/currency";
import { useLocale } from "@/lib/i18n/locale-context";
import { describeCancelReason } from "@/lib/booking-cancel-reasons";

type BookingStatusResponse = {
  id: string;
  status: "PENDING" | "CONFIRMED" | "CANCELED";
  guestEmail: string;
  startDate: string;
  endDate: string;
  totalPriceCents: number;
  currency: string;
  authorizedAt: string | null;
  confirmedAt: string | null;
  pendingExpiresAt: string | null;
  cancelReason: string | null;
  isAwaitingPayment: boolean;
  isProcessing: boolean;
  paymentCaptured: boolean;
  message: string;
  reconcileMessage: string | null;
  listing: { id: string; title: string };
};

function formatDate(value: string, locale: string) {
  return new Date(value).toLocaleDateString(locale === "en" ? "en-US" : "es-MX", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function statusLabel(booking: BookingStatusResponse, L: (es: string, en: string) => string) {
  if (booking.isAwaitingPayment) return L("Esperando pago", "Awaiting payment");
  if (booking.isProcessing) return L("Procesando", "Processing");
  if (booking.status === "CONFIRMED") return L("Confirmada", "Confirmed");
  if (booking.status === "CANCELED") return L("Cancelada", "Canceled");
  return booking.status;
}

const GUEST_MESSAGES_ES: Record<string, string> = {
  "One last step — add your card to hold these dates. You’ll only be charged if we confirm availability.":
    "Un último paso: agrega tu tarjeta para apartar estas fechas. Solo se cobra si confirmamos la disponibilidad.",
  "Thanks! Your card is on hold while we confirm the dates. You won’t be charged unless everything checks out.":
    "¡Gracias! Tu tarjeta está retenida mientras confirmamos las fechas. No se cobra nada si algo no cuadra.",
  "You’re all set — your stay is confirmed and payment has been processed.":
    "Todo listo: tu estancia está confirmada y el pago se procesó.",
  "This booking couldn’t be completed. No charge was made.":
    "No se pudo completar esta reserva. No se hizo ningún cargo.",
  "Checkout was not completed in time.": "El pago no se completó a tiempo.",
};

export default function BookingStatusClient({ bookingId }: { bookingId: string }) {
  const { locale } = useLocale();
  const L = (es: string, en: string) => (locale === "en" ? en : es);
  const msg = (text: string) =>
    locale === "en" ? text : GUEST_MESSAGES_ES[text] ?? describeCancelReason(text).es;
  const searchParams = useSearchParams();
  const provider = searchParams.get("provider");
  const orderId = searchParams.get("order_id");
  const [booking, setBooking] = useState<BookingStatusResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const statusUrl = useMemo(() => {
    const query = new URLSearchParams();
    if (provider) query.set("provider", provider);
    if (orderId) query.set("order_id", orderId);
    const suffix = query.toString();
    const search = suffix ? "?" + suffix : "";
    return `/api/bookings/${bookingId}${search}`;
  }, [bookingId, provider, orderId]);

  useEffect(() => {
    let active = true;

    async function loadStatus() {
      try {
        const response = await fetch(statusUrl, { cache: "no-store" });
        let data: any = {};
        try {
          data = await response.json();
        } catch {
          const text = await response.text();
          throw new Error(text || "Invalid response from server");
        }
        if (!response.ok) {
          throw new Error(data.error || "Unable to load booking status");
        }
        if (active) {
          setBooking(data);
          setError(null);
        }
      } catch (err: any) {
        if (active) {
          setError(err.message || "Unable to load booking status");
        }
      }
    }

    loadStatus();
    const interval = setInterval(loadStatus, 30000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [statusUrl]);

  if (error) {
    return (
      <div className="mx-auto max-w-2xl rounded border border-red-200 bg-red-50 p-6 text-red-700">
        {error}
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="mx-auto max-w-2xl rounded border p-6 text-gray-600">
        {L("Cargando tu reserva...", "Loading booking status...")}
      </div>
    );
  }

  const badgeClass =
    booking.status === "CONFIRMED"
      ? "bg-green-100 text-green-800"
      : booking.status === "CANCELED"
        ? "bg-red-100 text-red-800"
        : "bg-amber-100 text-amber-900";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded border p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold">{L("Tu reserva", "Your booking")}</h1>
          <span className={`rounded-full px-3 py-1 text-sm font-medium ${badgeClass}`}>
            {statusLabel(booking, L)}
          </span>
        </div>

        <div className="space-y-1">
          <p className="text-gray-800">{msg(booking.message)}</p>
          {booking.reconcileMessage && (
            <p className="text-sm text-gray-500">{booking.reconcileMessage}</p>
          )}
        </div>

        <div className="rounded bg-gray-50 p-4 text-sm space-y-2">
          <div>
            <span className="font-medium">{L("Alojamiento", "Property")}:</span> {booking.listing.title}
          </div>
          <div>
            <span className="font-medium">{L("Fechas", "Dates")}:</span> {formatDate(booking.startDate, locale)} {L("al", "to")}{" "}
            {formatDate(booking.endDate, locale)}
          </div>
          <div>
            <span className="font-medium">{L("Total estimado", "Estimated total")}:</span>{" "}
            {formatMoney(booking.totalPriceCents, booking.currency)}
          </div>
          <div>
            <span className="font-medium">{L("Correo del huésped", "Guest email")}:</span> {booking.guestEmail}
          </div>
          <div>
            <span className="font-medium">{L("Referencia", "Reference")}:</span> {booking.id}
          </div>
        </div>

        {booking.status === "CONFIRMED" && booking.confirmedAt && (
          <div className="rounded border border-green-200 bg-green-50 p-4 text-sm text-green-900">
            {L("Confirmada el", "Confirmed on")} {formatDate(booking.confirmedAt, locale)}.
          </div>
        )}

        {booking.status === "CANCELED" && (
          <div className="rounded border border-red-200 bg-red-50 p-4 text-sm text-red-900">
            {booking.cancelReason
              ? msg(booking.cancelReason)
              : L("No se pudo completar esta reserva. No se hizo ningún cargo.", "This booking could not be completed. No charge was captured.")}
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          {booking.isAwaitingPayment && (
            <Link
              href={`/booking/${bookingId}/pay`}
              className="rounded bg-brand px-4 py-2 text-sm text-white hover:bg-brand-dark"
            >
              {L("Completar pago", "Complete payment")}
            </Link>
          )}
          <Link
            href={`/listing/${booking.listing.id}`}
            className="rounded border px-4 py-2 text-sm hover:bg-gray-50"
          >
            {L("Volver al alojamiento", "Back to listing")}
          </Link>
          {booking.isProcessing && (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded bg-brand px-4 py-2 text-sm text-white hover:bg-brand-dark"
            >
              {L("Actualizar", "Refresh status")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
