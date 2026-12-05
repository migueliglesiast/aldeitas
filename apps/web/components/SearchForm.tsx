"use client";
import { useState, useEffect, useRef } from "react";
import { useHotel } from "@/lib/hotel-context";
import { useLocale } from "@/lib/i18n/locale-context";
import DateRangePicker from "@/components/DateRangePicker";

function localDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDaysKey(dateKey: string, days: number) {
  const date = new Date(`${dateKey}T12:00:00`);
  date.setDate(date.getDate() + days);
  return localDateKey(date);
}

type SearchFormProps = { lockedLocation?: string };

export default function SearchForm({ lockedLocation }: SearchFormProps = {}) {
  const { searchParams, setSearchParams, setAvailableListingIds } = useHotel();
  const { t, dateLocale } = useLocale();
  const [checkIn, setCheckIn] = useState<string>(() => searchParams?.checkIn || "");
  const [checkOut, setCheckOut] = useState<string>(() => searchParams?.checkOut || "");
  const [guests, setGuests] = useState<number>(() => searchParams?.guests || 1);
  const [pets, setPets] = useState<number>(() => searchParams?.pets || 0);
  const [showGuestPicker, setShowGuestPicker] = useState(false);
  const [showPetPicker, setShowPetPicker] = useState(false);
  const [datePicker, setDatePicker] = useState<"checkIn" | "checkOut" | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const guestPickerRef = useRef<HTMLDivElement>(null);
  const petPickerRef = useRef<HTMLDivElement>(null);
  const datePickerRef = useRef<HTMLDivElement>(null);
  const checkInInputRef = useRef<HTMLInputElement>(null);
  const checkOutInputRef = useRef<HTMLInputElement>(null);

  // Clear search results when both dates are manually cleared
  useEffect(() => {
    if (!checkIn && !checkOut && searchParams) {
      setSearchParams(null);
      setAvailableListingIds(null);
    }
  }, [checkIn, checkOut, searchParams, setSearchParams, setAvailableListingIds]);

  // Close pickers when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (guestPickerRef.current && !guestPickerRef.current.contains(event.target as Node)) {
        setShowGuestPicker(false);
      }
      if (petPickerRef.current && !petPickerRef.current.contains(event.target as Node)) {
        setShowPetPicker(false);
      }
      if (datePickerRef.current && !datePickerRef.current.contains(event.target as Node)) {
        setDatePicker(null);
      }
    };

    if (showGuestPicker || showPetPicker || datePicker) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showGuestPicker, showPetPicker, datePicker]);

  // Local calendar date — avoid UTC `toISOString()` which can skip "today" in MX.
  const minDate = localDateKey();

  const openDatePicker = (type: "checkIn" | "checkOut") => {
    setShowGuestPicker(false);
    setShowPetPicker(false);
    setDatePicker((current) => (current === type ? null : type));
  };

  const handleCalendarSelect = (value: string) => {
    if (datePicker === "checkIn") {
      handleDateChange("checkIn", value);
      setDatePicker("checkOut");
      return;
    }
    handleDateChange("checkOut", value);
    setDatePicker(null);
  };

  const getMinCheckoutDate = () => {
    if (!checkIn) return minDate;
    return addDaysKey(checkIn, 1);
  };

  const formatDateDisplay = (dateString: string) => {
    if (!dateString) return t("addDate");
    const date = new Date(dateString + 'T00:00:00'); // Add time to avoid timezone issues
    return date.toLocaleDateString(dateLocale, { month: 'short', day: 'numeric' });
  };

  const handleDateChange = (type: 'checkIn' | 'checkOut', value: string) => {
    if (type === 'checkIn') {
      setCheckIn(value);
      // Clear check-out if it's before the new check-in
      if (checkOut && value && new Date(checkOut) <= new Date(value)) {
        setCheckOut("");
      }
    } else {
      setCheckOut(value);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!checkIn || !checkOut) {
      return;
    }

    setIsSearching(true);
    setSearchParams({ checkIn, checkOut, guests, pets });

    try {
      const response = await fetch("/api/search/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ checkIn, checkOut }),
      });

      if (!response.ok) {
        throw new Error("Failed to check availability");
      }

      const data = await response.json();
      setAvailableListingIds(Array.isArray(data.listingIds) ? data.listingIds : []);
    } catch (error) {
      console.error("Error searching availability:", error);
      setAvailableListingIds([]);
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <form onSubmit={handleSearch} className="w-full">
      {lockedLocation ? (
        <div className="flex justify-center sm:justify-start sm:pl-10">
          <div
            title={t("searchLocationFixed")}
            className="relative z-10 -mb-px inline-flex cursor-default select-none items-center gap-2 rounded-t-2xl border border-b-0 border-line/80 bg-card px-4 pb-2 pt-2.5"
          >
            <svg aria-hidden className="h-4 w-4 text-aldeitas" viewBox="0 0 24 24" fill="currentColor">
              <path fillRule="evenodd" d="M11.54 22.351l.07.04.028.016a.76.76 0 00.723 0l.028-.015.071-.041a16.975 16.975 0 001.144-.742 19.58 19.58 0 002.683-2.282c1.944-1.99 3.963-4.98 3.963-8.827a8.25 8.25 0 00-16.5 0c0 3.846 2.02 6.837 3.963 8.827a19.58 19.58 0 002.682 2.282 16.975 16.975 0 001.145.742zM12 13.5a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
            </svg>
            <span className="text-sm font-semibold tracking-tight text-heading">{lockedLocation}</span>
            <span className="sr-only">{t("searchLocationFixed")}</span>
            <svg aria-hidden className="h-3 w-3 text-muted/70" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 018 0v4" />
            </svg>
          </div>
        </div>
      ) : null}
      <div
        ref={datePickerRef}
        className="grid grid-cols-2 sm:flex sm:flex-row items-stretch sm:items-center gap-0 bg-card rounded-3xl sm:rounded-full shadow-pill hover:shadow-card transition-shadow border border-line/80 overflow-visible sm:overflow-visible"
      >
        {/* Check-in Date - Airbnb style */}
        <div 
          className="flex-1 relative cursor-pointer group"
          onClick={() => openDatePicker("checkIn")}
        >
          <label className="absolute left-5 top-2.5 text-xs font-semibold text-ink pointer-events-none z-10">
            {t("checkIn")}
          </label>
          <input
            ref={checkInInputRef}
            type="date"
            aria-label={t("checkIn")}
            value={checkIn}
            onChange={(e) => handleDateChange('checkIn', e.target.value)}
            min={minDate}
            className="absolute inset-0 w-full h-full opacity-0 pointer-events-none z-20"
            style={{ fontSize: '16px' }} // Prevents zoom on iOS
          />
          <div className="w-full h-full pt-7 pb-2.5 px-5 pr-10 text-sm font-medium text-ink rounded-tl-3xl sm:rounded-l-full hover:bg-surface transition-colors pointer-events-none">
            <span className={checkIn ? "text-ink" : "text-muted"}>
              {formatDateDisplay(checkIn)}
            </span>
          </div>
          {datePicker === "checkIn" && (
            <DateRangePicker
              mode="checkIn"
              checkIn={checkIn}
              checkOut={checkOut}
              minDate={minDate}
              locale={dateLocale}
              onSelect={handleCalendarSelect}
            />
          )}
        </div>

        {/* Divider */}
        <div className="hidden sm:block w-px bg-line/70 self-stretch my-3" />

        {/* Check-out Date - Airbnb style */}
        <div 
          className={`flex-1 relative group ${!checkIn ? 'opacity-50' : 'cursor-pointer'}`}
          onClick={() => {
            if (checkIn) openDatePicker("checkOut");
          }}
        >
          <label className="absolute left-5 top-2.5 text-xs font-semibold text-ink pointer-events-none z-10">
            {t("checkOut")}
          </label>
          <input
            ref={checkOutInputRef}
            type="date"
            aria-label={t("checkOut")}
            value={checkOut}
            onChange={(e) => handleDateChange('checkOut', e.target.value)}
            min={getMinCheckoutDate()}
            disabled={!checkIn}
            className="absolute inset-0 w-full h-full opacity-0 pointer-events-none z-20"
            style={{ fontSize: '16px' }} // Prevents zoom on iOS
          />
          <div className="w-full h-full pt-7 pb-2.5 px-5 pr-10 text-sm font-medium text-ink hover:bg-surface transition-colors pointer-events-none">
            <span className={checkOut ? "text-ink" : "text-muted"}>
              {formatDateDisplay(checkOut)}
            </span>
          </div>
          {datePicker === "checkOut" && (
            <DateRangePicker
              mode="checkOut"
              checkIn={checkIn}
              checkOut={checkOut}
              minDate={getMinCheckoutDate()}
              locale={dateLocale}
              onSelect={handleCalendarSelect}
            />
          )}
        </div>

        {/* Divider */}
        <div className="hidden sm:block w-px bg-line/70 self-stretch my-3" />

        {/* Guests Picker */}
        <div className="flex-1 relative" ref={guestPickerRef}>
          <button
            type="button"
            onClick={() => {
              setShowGuestPicker(!showGuestPicker);
              setShowPetPicker(false);
            }}
            className="w-full pt-7 pb-2.5 px-5 text-left text-sm font-medium text-ink hover:bg-surface transition-colors focus:outline-none focus:ring-2 focus:ring-brand/20"
          >
            <span className="absolute left-5 top-2.5 text-xs font-semibold text-ink">{t("guests")}</span>
            <span className="block mt-1">
              {guests} {guests === 1 ? t("guest") : t("guestsPlural")}
            </span>
          </button>
          
          {showGuestPicker && (
            <div className="absolute top-full left-0 w-[17rem] max-w-[calc(100vw-2rem)] sm:right-0 sm:w-auto mt-3 bg-card rounded-2xl shadow-pop border border-line/60 p-4 z-50">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="font-semibold text-ink">{t("adults")}</div>
                  <div className="text-xs text-gray-500">{t("ages13Plus")}</div>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setGuests(Math.max(1, guests - 1))}
                    className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:border-gray-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={guests <= 1}
                  >
                    <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                    </svg>
                  </button>
                  <span className="w-8 text-center font-medium">{guests}</span>
                  <button
                    type="button"
                    onClick={() => setGuests(guests + 1)}
                    className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:border-gray-400 transition-colors"
                  >
                    <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuestPicker(false)}
                className="w-full text-left text-sm font-semibold text-ink underline underline-offset-2 hover:text-brand"
              >
                {t("done")}
              </button>
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="hidden sm:block w-px bg-line/70 self-stretch my-3" />

        {/* Pets Picker */}
        <div className="flex-1 relative" ref={petPickerRef}>
          <button
            type="button"
            onClick={() => {
              setShowPetPicker(!showPetPicker);
              setShowGuestPicker(false);
            }}
            className="w-full pt-7 pb-2.5 px-5 text-left text-sm font-medium text-ink hover:bg-surface transition-colors focus:outline-none focus:ring-2 focus:ring-brand/20"
          >
            <span className="absolute left-5 top-2.5 text-xs font-semibold text-ink">{t("pets")}</span>
            <span className="block mt-1">
              {pets === 0 ? t("noPets") : `${pets} ${pets === 1 ? t("pet") : t("petsPlural")}`}
            </span>
          </button>
          
          {showPetPicker && (
            <div className="absolute top-full right-0 w-[17rem] max-w-[calc(100vw-2rem)] sm:left-0 sm:w-auto mt-3 bg-card rounded-2xl shadow-pop border border-line/60 p-4 z-50">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="font-semibold text-ink">{t("pets")}</div>
                  <div className="text-xs text-gray-500">{t("serviceAnimal")}</div>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPets(Math.max(0, pets - 1))}
                    className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:border-gray-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={pets <= 0}
                  >
                    <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                    </svg>
                  </button>
                  <span className="w-8 text-center font-medium">{pets}</span>
                  <button
                    type="button"
                    onClick={() => setPets(pets + 1)}
                    className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center hover:border-gray-400 transition-colors"
                  >
                    <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPetPicker(false)}
                className="w-full text-left text-sm font-semibold text-ink underline underline-offset-2 hover:text-brand"
              >
                {t("done")}
              </button>
            </div>
          )}
        </div>

        {/* Search Button */}
        <div className="col-span-2 p-2">
          <button
            type="submit"
            disabled={isSearching || !checkIn || !checkOut}
            className="w-full sm:w-auto px-5 py-3 bg-brand hover:bg-brand-dark text-white font-semibold rounded-full transition-all duration-200 hover:shadow-card hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-2"
          >
            {isSearching ? (
              <>
                <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span className="hidden sm:inline">{t("searching")}</span>
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <span className="hidden sm:inline">{t("search")}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
