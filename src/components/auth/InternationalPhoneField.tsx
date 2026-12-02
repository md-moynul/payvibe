"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  buildCountryData,
  FlagImage,
  defaultCountries,
  parseCountry,
  usePhoneInput,
} from "react-international-phone";
import "react-international-phone/style.css";
import { ChevronDown, Search } from "lucide-react";

interface InternationalPhoneFieldProps {
  value: string;
  onChange: (phoneE164: string, countryIso2: string) => void;
  disabled?: boolean;
}

const PHONE_COUNTRIES = defaultCountries.map((countryData) => {
  const parsedCountry = parseCountry(countryData);
  return parsedCountry.iso2 === "fr"
    ? buildCountryData({ ...parsedCountry, format: ".. .. .. .. .." })
    : countryData;
});
const PARSED_COUNTRIES = PHONE_COUNTRIES.map(parseCountry);

function toFrenchNationalInput(phone: string): string {
  return phone.replace(/^\+33([1-9]\d{0,8})$/, "+330$1");
}

function toFrenchE164(phone: string): string {
  return phone.replace(/^\+330([1-9]\d{0,8})$/, "+33$1");
}

export default function InternationalPhoneField({
  value,
  onChange,
  disabled = false,
}: InternationalPhoneFieldProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [countryQuery, setCountryQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const countryButtonRef = useRef<HTMLButtonElement>(null);

  const { inputValue, handlePhoneValueChange, inputRef, country, setCountry } =
    usePhoneInput({
      defaultCountry: "bd",
      value: toFrenchNationalInput(value),
      countries: PHONE_COUNTRIES,
      disableDialCodeAndPrefix: true,
      onChange: ({ phone, country: selectedCountry }) => {
        onChange(
          selectedCountry.iso2 === "fr" ? toFrenchE164(phone) : phone,
          selectedCountry.iso2,
        );
      },
    });

  const filteredCountries = useMemo(() => {
    const q = countryQuery.trim().toLowerCase();
    if (!q) return PARSED_COUNTRIES;
    const normalizedQuery = q.replace(/^\+/, "");
    return PARSED_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.iso2.toLowerCase().includes(q) ||
        c.dialCode.includes(normalizedQuery),
    );
  }, [countryQuery]);

  const closeDropdown = () => {
    setDropdownOpen(false);
    setCountryQuery("");
  };

  useEffect(() => {
    if (!dropdownOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        closeDropdown();
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeDropdown();
        countryButtonRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [dropdownOpen]);

  useEffect(() => {
    if (dropdownOpen) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
  }, [dropdownOpen]);

  return (
    <div ref={containerRef} className="relative flex flex-col gap-1.5 w-full">
      <label
        htmlFor="phone"
        className="text-xs font-semibold text-(--text-secondary)"
      >
        Mobile Number
      </label>

      <div className="flex items-center w-full h-10.5 rounded-xl border border-(--border) bg-(--surface) focus-within:border-[#635BFF]! focus-within:ring-2 focus-within:ring-[#635BFF]/20 transition-all">
        <button
          ref={countryButtonRef}
          type="button"
          disabled={disabled}
          onClick={() => {
            if (dropdownOpen) {
              closeDropdown();
            } else {
              setDropdownOpen(true);
            }
          }}
          aria-haspopup="dialog"
          aria-expanded={dropdownOpen}
          aria-controls="phone-country-dialog"
          aria-label={`Selected country: ${country.name} (+${country.dialCode})`}
          className="flex items-center gap-1.5 h-full px-3 rounded-l-xl border-r border-(--border) bg-(--surface-secondary)/60 hover:bg-(--surface-secondary) text-xs font-semibold text-(--text-primary) shrink-0 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]/40 disabled:opacity-50"
        >
          <FlagImage
            iso2={country.iso2}
            size="18px"
            className="rounded-[2px] shrink-0"
          />
          <span className="font-mono text-(--text-primary)">
            +{country.dialCode}
          </span>
          <ChevronDown
            className={`h-3.5 w-3.5 text-(--text-muted) transition-transform duration-150 ${
              dropdownOpen ? "rotate-180" : ""
            }`}
            aria-hidden="true"
          />
        </button>

        <input
          ref={inputRef}
          id="phone"
          name="phone"
          type="tel"
          autoComplete="tel-national"
          required
          disabled={disabled}
          value={inputValue}
          onChange={handlePhoneValueChange}
          placeholder="Enter mobile number"
          className="flex-1 min-w-0 h-full px-3.5 rounded-r-xl bg-transparent text-sm text-(--text-primary) placeholder:text-(--text-muted) focus:outline-none disabled:opacity-50"
        />
      </div>

      {dropdownOpen && (
        <div
          id="phone-country-dialog"
          role="dialog"
          aria-label="Select country code"
          className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 rounded-xl border border-(--border) bg-(--surface-elevated) shadow-2xl overflow-hidden"
        >
          <div className="p-2 border-b border-(--border) bg-(--surface-secondary)/50">
            <div className="relative flex items-center">
              <Search
                className="h-3.5 w-3.5 text-(--text-muted) absolute left-2.5 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={countryQuery}
                onChange={(e) => setCountryQuery(e.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") event.preventDefault();
                }}
                placeholder="Search country or code..."
                aria-label="Search country or dial code"
                className="w-full h-8.5 pl-8 pr-2.5 rounded-lg border border-(--border) bg-(--surface) text-xs text-(--text-primary) placeholder:text-(--text-muted) focus:outline-none focus:border-[#635BFF] focus:ring-2 focus:ring-[#635BFF]/15 transition-all"
              />
            </div>
          </div>

          <ul
            aria-label="Countries"
            className="max-h-52 overflow-y-auto py-1 divide-y divide-(--border)/40"
          >
            {filteredCountries.length === 0 ? (
              <li className="px-3 py-4 text-center text-xs text-(--text-muted)">
                No matching countries found.
              </li>
            ) : (
              filteredCountries.map((c) => {
                const isSelected = c.iso2 === country.iso2;
                return (
                  <li key={c.iso2}>
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        setCountry(c.iso2, { focusOnInput: true });
                        closeDropdown();
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-[#635BFF]/12 text-[#635BFF] dark:text-[#8B83FF] font-semibold"
                          : "text-(--text-primary) hover:bg-(--surface-secondary)"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <FlagImage
                          iso2={c.iso2}
                          size="18px"
                          className="rounded-[2px] shrink-0"
                        />
                        <span className="truncate">{c.name}</span>
                      </span>
                      <span className="font-mono text-(--text-muted) shrink-0">
                        +{c.dialCode}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
