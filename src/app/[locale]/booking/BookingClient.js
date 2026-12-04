"use client";

import { useState, useRef, useEffect } from "react";
import Script from "next/script";
import styles from "./page.module.css";
import Link from "next/link";
import { countryCodes } from "@/utils/countryCodes";
import { useTranslations, useLocale } from "next-intl";

export default function BookingClient() {
  const t = useTranslations("Booking");
  const locale = useLocale();
  const [member, setMember] = useState(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [countryCode, setCountryCode] = useState("+66");
  const [countryLabel, setCountryLabel] = useState("TH +66");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [thaiMobile, setThaiMobile] = useState("");
  const [isWhatsapp, setIsWhatsapp] = useState(false);
  const [phoneError, setPhoneError] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoError, setPromoError] = useState("");
  const [promoInfo, setPromoInfo] = useState(null);
  const [isValidatingPromo, setIsValidatingPromo] = useState(false);
  const [formLoadedAt] = useState(() => Date.now());
  const [honeypot, setHoneypot] = useState("");

  const handleApplyPromo = async (codeToApply) => {
    const code = (codeToApply || promoCode).trim().toUpperCase();
    if (!code) {
      setPromoError(locale === "th" ? "กรุณาระบุโค้ดส่วนลด" : locale === "cn" ? "请输入优惠码" : "Please enter a promo code.");
      return;
    }
    setIsValidatingPromo(true);
    setPromoError("");
    try {
      const res = await fetch("/api/promo-codes/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code })
      });
      const data = await res.json();
      if (res.ok && data.valid) {
        setAppliedPromo(data.code);
        setPromoInfo(data);
        setPromoError("");
      } else {
        setAppliedPromo(null);
        setPromoInfo(null);
        setPromoError(data.error || (locale === "th" ? "โค้ดส่วนลดไม่ถูกต้องหรือหมดอายุแล้ว" : locale === "cn" ? "优惠码无效或已过期。" : "Invalid or expired promo code."));
      }
    } catch (err) {
      setAppliedPromo(null);
      setPromoInfo(null);
      setPromoError(locale === "th" ? "ไม่สามารถตรวจสอบโค้ดส่วนลดได้" : locale === "cn" ? "无法验证优惠码。" : "Unable to validate promo code.");
    } finally {
      setIsValidatingPromo(false);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const promoParam = params.get("promo");
      if (promoParam) {
        const cleanPromo = promoParam.trim().toUpperCase();
        setPromoCode(cleanPromo);
        handleApplyPromo(cleanPromo);
      }
    }
  }, []);
  const [isCountryDropdownOpen, setIsCountryDropdownOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsCountryDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    fetch("/api/member/profile")
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setMember(data.member);
          if (data.member.phone) {
            const matched = data.member.phone.match(/^(\+\d+)\s(.*)$/);
            if (matched) {
              const sharedCodeDefaults = {
                "+1": "US +1",
                "+7": "RU +7",
                "+39": "IT +39",
                "+44": "GB +44",
                "+47": "NO +47",
                "+61": "AU +61",
                "+212": "MA +212",
                "+262": "RE +262",
                "+358": "FI +358",
                "+590": "GP +590",
                "+599": "CW +599",
              };
              setCountryCode(matched[1]);
              setCountryLabel(
                sharedCodeDefaults[matched[1]] ||
                countryCodes.find(c => c.code === matched[1])?.label ||
                matched[1]
              );
              setPhoneNumber(matched[2]);
            } else {
              setPhoneNumber(data.member.phone);
            }
          }
        }
      })
      .catch(() => {});
  }, []);

  const stripDiacritics = (str) => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const normalizedSearch = stripDiacritics(countrySearch.trim());
  const compactSearch = normalizedSearch.replace(/\s+/g, "");
  const filteredCountries = countryCodes.filter(c => {
    const normName = c.name ? stripDiacritics(c.name) : "";
    return (
      normName.includes(normalizedSearch) ||
      normName.replace(/\s+/g, "").includes(compactSearch) ||
      c.label.toLowerCase().includes(normalizedSearch) ||
      c.code.includes(normalizedSearch) ||
      c.code.replace("+", "").includes(compactSearch)
    );
  });

  const autocompleteRef = useRef(null);
  const [buildingName, setBuildingName] = useState("");
  const [roomNo, setRoomNo] = useState("");
  const [fullAddress, setFullAddress] = useState("");

  const [isDifferentDeliveryAddress, setIsDifferentDeliveryAddress] = useState(false);
  const deliveryAutocompleteRef = useRef(null);
  const [deliveryBuildingName, setDeliveryBuildingName] = useState("");
  const [deliveryRoomNo, setDeliveryRoomNo] = useState("");
  const [deliveryFullAddress, setDeliveryFullAddress] = useState("");

  const getBangkokState = () => {
    const now = new Date();
    const fmt = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Bangkok",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    });
    const parts = fmt.formatToParts(now);
    const map = {};
    parts.forEach(p => { map[p.type] = p.value; });
    const h = parseInt(map.hour || "0", 10) % 24;
    const m = parseInt(map.minute || "0", 10);

    // Also compute Tomorrow in Bangkok
    const tomorrowDate = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const tParts = fmt.formatToParts(tomorrowDate);
    const tMap = {};
    tParts.forEach(p => { tMap[p.type] = p.value; });

    return {
      day: map.day,
      month: map.month,
      year: map.year,
      hours: h,
      minutes: m,
      totalMinutes: h * 60 + m,
      timeFormatted: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`,
      todayDMY: `${map.day}/${map.month}/${map.year}`,
      todayISO: `${map.year}-${map.month}-${map.day}`,
      tomorrowDMY: `${tMap.day}/${tMap.month}/${tMap.year}`,
      tomorrowISO: `${tMap.year}-${tMap.month}-${tMap.day}`
    };
  };

  const [bangkokNow, setBangkokNow] = useState(getBangkokState);
  const [pickupDate, setPickupDate] = useState(() => {
    const init = getBangkokState();
    // If past 17:15 in Bangkok (45 mins before 18:00), all today's slots have closed -> default to Tomorrow
    return init.totalMinutes >= 17 * 60 + 15 ? init.tomorrowDMY : init.todayDMY;
  });
  const [pickupTime, setPickupTime] = useState("");
  const [pickupMethod, setPickupMethod] = useState("");
  const [expressService, setExpressService] = useState("Standard: Next Day Deliver Any Time Before 19:30 (No Fixed Time)");
  const [expressNotice, setExpressNotice] = useState("");

  useEffect(() => {
    const updateClock = () => {
      setBangkokNow(getBangkokState());
    };
    updateClock();
    const timer = setInterval(updateClock, 30000);
    return () => clearInterval(timer);
  }, []);

  // Check if selected pickupDate is Today or in the Past (Bangkok Time)
  const dateStatus = (() => {
    if (!pickupDate || pickupDate.length < 10) {
      return { isToday: false, isPast: false, isValid: false };
    }
    const [dStr, mStr, yStr] = pickupDate.split("/");
    const d = parseInt(dStr, 10);
    const m = parseInt(mStr, 10);
    const y = parseInt(yStr, 10);
    if (!d || !m || !y || y < 2024) return { isToday: false, isPast: false, isValid: false };

    const selVal = y * 10000 + m * 100 + d;
    const todayVal = parseInt(bangkokNow.year, 10) * 10000 + parseInt(bangkokNow.month, 10) * 100 + parseInt(bangkokNow.day, 10);
    return {
      isToday: selVal === todayVal,
      isPast: selVal < todayVal,
      isValid: true
    };
  })();

  // If date isToday (or not yet filled with a valid future date), enforce Today's real-time cutoffs
  const isEffectiveToday = !dateStatus.isValid || dateStatus.isToday;

  // Time slots with real-time same-day dispatch cutoff (45 mins before slot ends)
  const getTimeSlotOptions = () => {
    const slots = [
      { value: "10:30 - 13:00", cutoffMinutes: 12 * 60 + 15 }, // Book by 12:15 for 10:30-13:00
      { value: "13:30 - 16:00", cutoffMinutes: 15 * 60 + 15 }, // Book by 15:15 for 13:30-16:00
      { value: "16:30 - 18:00", cutoffMinutes: 17 * 60 + 15 }  // Book by 17:15 for 16:30-18:00
    ];
    return slots.map(slot => {
      const disabled = dateStatus.isPast || (isEffectiveToday && bangkokNow.totalMinutes >= slot.cutoffMinutes);
      return { ...slot, disabled };
    });
  };

  // Express option eligibility rules (includes 45-minute rider travel buffer for same-day pickups)
  // Express 50 Same Day: Rider must pick up BEFORE 12:00 -> Online booking cutoff for Today is 11:15 AM, and must use 10:30 - 13:00 slot
  // Express 100 Same Day: Rider must pick up BEFORE 15:00 -> Online booking cutoff for Today is 14:15 (2:15 PM), cannot use 16:30 - 18:00 slot
  // Express 50 Next Day 12:00: Rider must pick up BEFORE 16:00 -> Online booking cutoff for Today is 15:15 (3:15 PM), cannot use 16:30 - 18:00 slot
  const getExpressEligibility = () => {
    const isAfternoonSlot = pickupTime === "13:30 - 16:00";
    const isEveningSlot = pickupTime === "16:30 - 18:00";

    // 1. Express 50 Same Day (Pickup before 12:00 -> Book by 11:15 if Today)
    let exp50SameDayDisabled = false;
    let exp50SameDayReason = "";
    if (isEffectiveToday && bangkokNow.totalMinutes >= 11 * 60 + 15) {
      exp50SameDayDisabled = true;
      exp50SameDayReason = locale === "th"
        ? "ปิดรับสำหรับวันนี้ (ต้องจองก่อน 11:15 น. เพื่อให้ไรเดอร์ถึงโรงแรมก่อน 12:00 น.)"
        : locale === "cn"
        ? "今日已截止（需在 11:15 前预订，以便骑手在 12:00 前到达取件）"
        : "Cutoff passed for today (Must book before 11:15 AM so rider arrives before 12:00)";
    } else if (isAfternoonSlot || isEveningSlot) {
      exp50SameDayDisabled = true;
      exp50SameDayReason = locale === "th"
        ? "ต้องเลือกเวลารับผ้ารอบเช้า 10:30 - 13:00 น. (รับผ้าก่อน 12:00 น.)"
        : locale === "cn"
        ? "仅限 10:30 - 13:00 取件时段（需在 12:00 前取件）"
        : "Requires 10:30 - 13:00 morning slot (Pickup before 12:00)";
    }

    // 2. Express 100 Same Day (Pickup before 15:00 -> Book by 14:15 if Today)
    let exp100SameDayDisabled = false;
    let exp100SameDayReason = "";
    if (isEffectiveToday && bangkokNow.totalMinutes >= 14 * 60 + 15) {
      exp100SameDayDisabled = true;
      exp100SameDayReason = locale === "th"
        ? "ปิดรับสำหรับวันนี้ (ต้องจองก่อน 14:15 น. เพื่อให้ไรเดอร์ถึงโรงแรมก่อน 15:00 น.)"
        : locale === "cn"
        ? "今日已截止（需在 14:15 前预订，以便骑手在 15:00 前到达取件）"
        : "Cutoff passed for today (Must book before 14:15 so rider arrives before 15:00)";
    } else if (isEveningSlot) {
      exp100SameDayDisabled = true;
      exp100SameDayReason = locale === "th"
        ? "ไม่รองรับรอบ 16:30 - 18:00 น. (ต้องรับผ้าก่อน 15:00 น.)"
        : locale === "cn"
        ? "不适用于 16:30 - 18:00 时段（需在 15:00 前取件）"
        : "Unavailable for 16:30 - 18:00 slot (Requires pickup before 15:00)";
    }

    // 3. Express 50 Next Day at 12:00 (Pickup before 16:00 -> Book by 15:15 if Today)
    let exp50NextDayDisabled = false;
    let exp50NextDayReason = "";
    if (isEffectiveToday && bangkokNow.totalMinutes >= 15 * 60 + 15) {
      exp50NextDayDisabled = true;
      exp50NextDayReason = locale === "th"
        ? "ปิดรับสำหรับวันนี้ (ต้องจองก่อน 15:15 น. เพื่อรับผ้าก่อน 16:00 น.)"
        : locale === "cn"
        ? "今日已截止（需在 15:15 前预订以确保 16:00 前取件）"
        : "Cutoff passed for today (Must book before 15:15 so rider arrives before 16:00)";
    } else if (isEveningSlot) {
      exp50NextDayDisabled = true;
      exp50NextDayReason = locale === "th"
        ? "ไม่รองรับรอบ 16:30 - 18:00 น. (ต้องรับผ้าก่อน 16:00 น.)"
        : locale === "cn"
        ? "不适用于 16:30 - 18:00 时段（需在 16:00 前取件）"
        : "Unavailable for 16:30 - 18:00 slot (Requires pickup before 16:00)";
    }

    return {
      exp50SameDay: { disabled: exp50SameDayDisabled, reason: exp50SameDayReason },
      exp100SameDay: { disabled: exp100SameDayDisabled, reason: exp100SameDayReason },
      exp50NextDay: { disabled: exp50NextDayDisabled, reason: exp50NextDayReason }
    };
  };

  const expressEligibility = getExpressEligibility();

  // Auto-correct pickupTime if user switches pickupDate to Today and selected slot is already past cutoff
  useEffect(() => {
    if (!pickupTime) return;
    const slotObj = getTimeSlotOptions().find(s => s.value === pickupTime);
    if (slotObj && slotObj.disabled) {
      const nextValid = getTimeSlotOptions().find(s => !s.disabled);
      setPickupTime(nextValid ? nextValid.value : "");
    }
  }, [pickupDate, bangkokNow.totalMinutes]);

  // Auto-correct expressService if current selection becomes unavailable due to Date, Time Slot, or Real-Time Clock
  useEffect(() => {
    const isExp50Same = expressService.includes("Express 50: Deliver Same Day");
    const isExp100Same = expressService.includes("Express 100:");
    const isExp50Next = expressService.includes("Express 50: Deliver (Next Day)");

    if (isExp50Same && expressEligibility.exp50SameDay.disabled) {
      setExpressService("Standard: Next Day Deliver Any Time Before 19:30 (No Fixed Time)");
      setExpressNotice(
        locale === "th"
          ? `ระบบได้ปรับตัวเลือกเป็น "บริการมาตรฐาน (ส่งวันถัดไป)" เนื่องจาก Express 50 (ส่งวันเดียวกัน) ${expressEligibility.exp50SameDay.reason}`
          : locale === "cn"
          ? `已自动调整为“标准次日送达”，因为加急50（当日送达）：${expressEligibility.exp50SameDay.reason}`
          : `"Express 50: Same Day" was automatically switched to Standard Next Day — ${expressEligibility.exp50SameDay.reason}.`
      );
    } else if (isExp100Same && expressEligibility.exp100SameDay.disabled) {
      setExpressService("Standard: Next Day Deliver Any Time Before 19:30 (No Fixed Time)");
      setExpressNotice(
        locale === "th"
          ? `ระบบได้ปรับตัวเลือกเป็น "บริการมาตรฐาน (ส่งวันถัดไป)" เนื่องจาก Express 100 (ส่งวันเดียวกัน) ${expressEligibility.exp100SameDay.reason}`
          : locale === "cn"
          ? `已自动调整为“标准次日送达”，因为加急100（当日送达）：${expressEligibility.exp100SameDay.reason}`
          : `"Express 100: Same Day" was automatically switched to Standard Next Day — ${expressEligibility.exp100SameDay.reason}.`
      );
    } else if (isExp50Next && expressEligibility.exp50NextDay.disabled) {
      setExpressService("Standard: Next Day Deliver Any Time Before 19:30 (No Fixed Time)");
      setExpressNotice(
        locale === "th"
          ? `ระบบได้ปรับตัวเลือกเป็น "บริการมาตรฐาน (ส่งวันถัดไป)" เนื่องจาก Express 50 (ส่งวันถัดไป 12:00 น.) ${expressEligibility.exp50NextDay.reason}`
          : locale === "cn"
          ? `已自动调整为“标准次日送达”，因为加急50（次日12:00）：${expressEligibility.exp50NextDay.reason}`
          : `"Express 50: Next Day at 12:00" was automatically switched to Standard Next Day — ${expressEligibility.exp50NextDay.reason}.`
      );
    }
  }, [pickupDate, pickupTime, bangkokNow.totalMinutes, expressService, locale]);

  const initAutocomplete = () => {
    if (window.google && window.google.maps && window.google.maps.places) {
      if (autocompleteRef.current) {
        const autocomplete = new window.google.maps.places.Autocomplete(autocompleteRef.current, {
          fields: ["formatted_address", "name"],
        });
        autocomplete.addListener("place_changed", () => {
          const place = autocomplete.getPlace();
          if (place.name) setBuildingName(place.name);
          if (place.formatted_address) setFullAddress(place.formatted_address);
        });
      }
    }
  };

  useEffect(() => {
    if (window.google && window.google.maps && window.google.maps.places) {
      initAutocomplete();
    }
  }, []);

  useEffect(() => {
    if (isDifferentDeliveryAddress && window.google && window.google.maps && window.google.maps.places && deliveryAutocompleteRef.current) {
      const autocomplete = new window.google.maps.places.Autocomplete(deliveryAutocompleteRef.current, {
        fields: ["formatted_address", "name"],
      });
      autocomplete.addListener("place_changed", () => {
        const place = autocomplete.getPlace();
        if (place.name) setDeliveryBuildingName(place.name);
        if (place.formatted_address) setDeliveryFullAddress(place.formatted_address);
      });
    }
  }, [isDifferentDeliveryAddress]);

  const handleDateChange = (e) => {
    let val = e.target.value.replace(/\D/g, "");
    if (val.length > 8) val = val.slice(0, 8);
    if (val.length > 4) val = `${val.slice(0, 2)}/${val.slice(2, 4)}/${val.slice(4, 8)}`;
    else if (val.length > 2) val = `${val.slice(0, 2)}/${val.slice(2, 4)}`;
    setPickupDate(val);
  };

  const handleTimeChange = (e) => {
    let val = e.target.value.replace(/\D/g, "");
    if (val.length > 4) val = val.slice(0, 4);
    if (val.length > 2) val = `${val.slice(0, 2)}:${val.slice(2, 4)}`;
    setPickupTime(val);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setPhoneError("");

    if (isWhatsapp) {
      if (phoneNumber.startsWith("0")) {
        setPhoneError(t("phoneErrorLeadingZero"));
        return;
      }
      if (phoneNumber.length < 8) {
        setPhoneError(t("phoneErrorInvalid"));
        return;
      }
    }

    const formData = new FormData(e.target);
    const services = formData.getAll('service');

    if (services.length === 0) {
      alert(t("errorServiceRequired"));
      return;
    }

    const paymentMethods = formData.getAll('paymentMethod');
    if (paymentMethods.length === 0) {
      alert(t("errorPaymentRequired") || "Please select at least one preferred payment method.");
      return;
    }

    if (dateStatus.isPast) {
      alert(locale === "th" ? "ไม่สามารถเลือกวันที่ผ่านมาแล้วได้ กรุณาเลือกวันนี้หรือวันถัดไป" : locale === "cn" ? "不能选择过去的日期，请选择今天或未来的日期。" : "Cannot book a date in the past. Please select today or a future date.");
      return;
    }

    const currentEligibility = getExpressEligibility();
    if (
      (expressService.includes("Express 50: Deliver Same Day") && currentEligibility.exp50SameDay.disabled) ||
      (expressService.includes("Express 100:") && currentEligibility.exp100SameDay.disabled) ||
      (expressService.includes("Express 50: Deliver (Next Day)") && currentEligibility.exp50NextDay.disabled)
    ) {
      alert(locale === "th" ? "ตัวเลือกบริการด่วนที่คุณเลือกไม่รองรับสำหรับช่วงเวลารับผ้านี้ กรุณาเลือกตัวเลือกบริการอื่น" : locale === "cn" ? "所选加急服务不适用于当前取件时间，请选择其他服务选项。" : "The selected Express Service option is not available for your chosen pickup date/time. Please select a valid option.");
      return;
    }

    setIsSubmitting(true);
    
    try {
      const specialInst = e.target.elements.specialInstructions?.value || '';
      const promoCodeVal = e.target.elements.promoCode?.value || promoCode || '';
      
      const fullServiceDesc = `Services: ${services.join('; ')}
${promoCodeVal ? `Promo Code: ${promoCodeVal.trim().toUpperCase()}\n` : ''}Address: ${buildingName}, Room ${roomNo}, ${fullAddress}
Delivery: ${isDifferentDeliveryAddress ? `${deliveryBuildingName}, Room ${deliveryRoomNo}, ${deliveryFullAddress}` : 'Same as pickup'}
Pickup Method: ${pickupMethod}
Time: ${pickupTime}
Payment Method: ${paymentMethods.join(', ')}
Express Service: ${expressService}
Notes: ${specialInst}`.trim();

      let formattedDate = new Date();
      if (pickupDate && pickupDate.includes('/')) {
        const parts = pickupDate.split('/');
        if (parts.length === 3 && parts[2].length === 4) {
          const year = parseInt(parts[2], 10);
          const monthIndex = parseInt(parts[1], 10) - 1;
          const day = parseInt(parts[0], 10);
          const timeStart = (pickupTime || '12:00').split(' ')[0];
          const [hour, minute] = timeStart.split(':');
          const hrs = parseInt(hour || '12', 10);
          const mins = parseInt(minute || '00', 10);
          
          const parsed = new Date(year, monthIndex, day, hrs, mins);
          if (!isNaN(parsed.getTime())) {
            formattedDate = parsed;
          }
        }
      }

      const websiteHp = e.target.elements.website_hp?.value || honeypot || '';
      const nicknameHp = e.target.elements.user_nickname_hp?.value || '';
      const formDuration = Date.now() - formLoadedAt;

      const bookingData = {
        customerName: e.target.elements.customerName.value,
        email: e.target.elements.email.value,
        phone: `${countryCode} ${phoneNumber} ${isWhatsapp ? '(WhatsApp)' : ''} ${thaiMobile ? `| TH: ${thaiMobile}` : ''}`,
        pickupDate: formattedDate.toISOString(),
        service: fullServiceDesc,
        memberId: member ? member.id : null,
        website_hp: websiteHp,
        user_nickname_hp: nicknameHp,
        formDuration: formDuration
      };

      const res = await fetch('/api/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bookingData)
      });
      
      if (res.ok) {
        const resData = await res.json();
        if (resData.emailPreviewUrl) {
          console.log("%c📧 Automated Email Sent!", "color: #10b981; font-weight: bold; font-size: 14px;");
          console.log("%cPreview the email here: " + resData.emailPreviewUrl, "color: #3b82f6; font-size: 14px;");
        }

        // Trigger Google Tag Manager & Google Ads Conversion Event
        if (typeof window !== 'undefined') {
          window.dataLayer = window.dataLayer || [];
          window.dataLayer.push({
            event: 'booking_success',
            form_id: 'gform_1',
            event_category: 'Booking',
            event_action: 'Submit Success',
            form_name: 'Booking Form',
            conversion_type_id: '6677228879',
            value: 60,
            currency: 'THB'
          });
          window.dataLayer.push({
            event: 'Booking_success',
            form_id: 'gform_1',
            event_category: 'Booking',
            event_action: 'Submit Success',
            form_name: 'Booking Form',
            conversion_type_id: '6677228879',
            value: 60,
            currency: 'THB'
          });
          window.dataLayer.push({
            event: 'form_submission',
            form_id: 'form_1',
            event_category: 'Booking',
            event_action: 'Submit',
            form_name: 'Booking Form',
            conversion_type_id: '6677228879',
            value: 60,
            currency: 'THB'
          });
          if (typeof window.gtag === 'function') {
            window.gtag('event', 'conversion', {
              send_to: 'AW-10923232152/0JfKCMna-e8YEJiXzdgo',
              value: 60.0,
              currency: 'THB'
            });
          }
        }

        setIsSubmitted(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        alert(t("bookingError"));
      }
    } catch (err) {
      console.error(err);
      alert(t("networkError"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Script 
        src={`https://maps.googleapis.com/maps/api/js?key=AIzaSyBLTYPqZKBOhAcHWbsUS6W7R8BA53iRCvE&libraries=places`} 
        strategy="afterInteractive"
        onLoad={initAutocomplete}
      />
      <section className={styles.bookingSection}>
      <div className={`container ${styles.bookingContainer}`}>
        
        {/* Left Info Panel */}
        <div className={styles.infoPanel}>
          <h1 className={styles.infoTitle}>{t("schedulePickup")}</h1>
          <p className={styles.infoSubtitle}>
            {t("subtitle")}
          </p>

          <div style={{ background: "rgba(58, 123, 213, 0.05)", padding: "1.5rem", borderRadius: "var(--radius)", border: "1px solid rgba(58, 123, 213, 0.2)", marginBottom: "1.5rem", fontSize: "0.9rem", color: "var(--text-light)" }}>
            <h4 style={{ color: "var(--primary)", marginBottom: "1rem", fontSize: "1.1rem" }}>
              <i className="fa-solid fa-circle-info" style={{ color: "var(--accent)", marginRight: "8px" }}></i> 
              {t("disclaimerTitle")}
            </h4>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
              <div>
                <h5 style={{ color: "var(--text)", marginBottom: "0.5rem", fontSize: "1rem" }}>{t("disclaimerTurnaround")}</h5>
                <ul style={{ margin: "0", paddingLeft: "1.2rem", lineHeight: "1.6" }}>
                  {[1, 2, 3, 4].map((num) => {
                    const text = t(`disclaimerTurnaroundDesc${num}`);
                    const lastParenIndex = text.lastIndexOf("(");
                    const mainText = lastParenIndex !== -1 ? text.substring(0, lastParenIndex) : text;
                    const subText = lastParenIndex !== -1 ? text.substring(lastParenIndex) : "";
                    const parts = mainText.split(":");
                    return (
                      <li key={num} style={{ marginBottom: "0.8rem" }}>
                        <strong>{parts[0]}:</strong>{parts.slice(1).join(":")}
                        {subText && (
                          <>
                            <br/>
                            <em style={{ fontSize: "0.85rem", opacity: 0.85 }}>{subText}</em>
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <p style={{ marginTop: "0.8rem", fontStyle: "italic", fontSize: "0.85rem", opacity: 0.9 }}>
                  {t("disclaimerExpressNote")}
                </p>
              </div>
              
              <div>
                <h5 style={{ color: "var(--text)", marginBottom: "0.5rem", fontSize: "1rem" }}>{t("disclaimerLogistics")}</h5>
                <p style={{ marginBottom: "0.5rem", lineHeight: "1.6" }}>{t("disclaimerLogisticsDesc")}</p>
                <ul style={{ margin: "0", paddingLeft: "1.2rem", lineHeight: "1.6" }}>
                  <li style={{ marginBottom: "0.5rem" }}>
                    {(() => {
                      const parts = t("disclaimerLogisticsMin").split(":");
                      return <><strong>{parts[0]}:</strong>{parts.slice(1).join(":")}</>;
                    })()}
                  </li>
                  <li style={{ marginBottom: "0.5rem" }}>
                    {(() => {
                      const parts = t("disclaimerLogisticsRate").split(":");
                      return <><strong>{parts[0]}:</strong>{parts.slice(1).join(":")}</>;
                    })()}
                  </li>
                </ul>
                <p style={{ marginTop: "0.8rem", fontStyle: "italic", fontSize: "0.85rem", opacity: 0.9 }}>
                  {t("disclaimerLogisticsExample")}
                </p>
              </div>
            </div>
          </div>

          <div className={styles.contactCards}>
            <div className={styles.contactCard}>
              <div className={styles.cardIcon}>
                <i className="fa-solid fa-clock"></i>
              </div>
              <div className={styles.cardText}>
                <h4>{t("fastTurnaround")}</h4>
                <p>{t("fastTurnaroundDesc")}</p>
              </div>
            </div>

            <div className={styles.contactCard}>
              <div className={styles.cardIcon}>
                <i className="fa-solid fa-truck-fast"></i>
              </div>
              <div className={styles.cardText}>
                <h4>{t("doorToDoor")}</h4>
                <p>{t("doorToDoorDesc")}</p>
              </div>
            </div>

            <div className={styles.contactCard}>
              <div className={styles.cardIcon}>
                <i className="fa-solid fa-headset"></i>
              </div>
              <div className={styles.cardText}>
                <h4>{t("needAssistance")}</h4>
                <p>
                  {t.rich("needAssistanceDesc", {
                    phone: (chunks) => <a href="tel:+66946916668" style={{ color: "var(--accent)" }}>{chunks}</a>
                  })}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className={styles.formWrapper}>
          {isSubmitted ? (
            <div className={styles.successMessage}>
              <div className={styles.successIcon}>
                <i className="fa-solid fa-circle-check"></i>
              </div>
              <h2>{t("bookingReceived")}</h2>
              <p style={{ marginBottom: "1rem" }}>{t("bookingReceivedSuccess")}</p>
              <div style={{ background: "rgba(58, 123, 213, 0.05)", padding: "1.5rem", borderRadius: "var(--radius)", marginBottom: "2rem", border: "1px solid rgba(58, 123, 213, 0.2)", textAlign: "left" }}>
                <h5 style={{ color: "var(--primary)", fontSize: "1.1rem", marginBottom: "1rem" }}>{t("verificationTitle")}</h5>
                <ul style={{ margin: 0, paddingLeft: "1.2rem", display: "flex", flexDirection: "column", gap: "0.8rem", color: "var(--text-light)", lineHeight: "1.6" }}>
                  <li>
                    {(() => {
                      const parts = t("verificationDesc1").split(":");
                      return <><strong>{parts[0]}:</strong>{parts.slice(1).join(":")}</>;
                    })()}
                  </li>
                  <li>
                    {(() => {
                      const parts = t("verificationDesc2").split(":");
                      return <><strong>{parts[0]}:</strong>{parts.slice(1).join(":")}</>;
                    })()}
                  </li>
                  <li>
                    {(() => {
                      const parts = t("verificationDesc3").split(":");
                      return <><strong>{parts[0]}:</strong>{parts.slice(1).join(":")}</>;
                    })()}
                  </li>
                </ul>
              </div>
              <button onClick={() => setIsSubmitted(false)} className="btn btn-outline" style={{ padding: "0.8rem 2rem" }}>
                {t("bookAnother")}
              </button>
            </div>
          ) : (
            <form id="gform_1" onSubmit={handleSubmit} className={styles.formGrid}>
              {/* Anti-Bot Honeypot trap (Hidden from real human users, traps automated scrapers) */}
              <div style={{ opacity: 0, position: 'absolute', top: 0, left: '-9999px', height: 0, width: 0, zIndex: -1, overflow: 'hidden' }} aria-hidden="true" tabIndex={-1}>
                <label htmlFor="user_nickname_hp">Do not fill this field</label>
                <input 
                  type="text" 
                  id="user_nickname_hp" 
                  name="user_nickname_hp" 
                  tabIndex={-1} 
                  autoComplete="off" 
                  defaultValue=""
                />
                <label htmlFor="website_hp">Leave this empty</label>
                <input 
                  type="text" 
                  id="website_hp" 
                  name="website_hp" 
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  tabIndex={-1} 
                  autoComplete="off" 
                />
              </div>
              
              <div className={styles.fullWidth}>
                <h3 style={{ fontSize: "1.5rem", color: "var(--primary)", marginBottom: "1rem", borderBottom: "1px solid rgba(0,0,0,0.05)", paddingBottom: "0.5rem" }}>
                  <i className="fa-solid fa-user" style={{ color: "var(--accent)", marginRight: "10px" }}></i>
                  {t("contactInfo")}
                </h3>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                <div className={styles.inputGroup}>
                  <label>{t("fullName")}</label>
                  <input 
                    key={member ? member.id : "guest-name"}
                    type="text" 
                    name="customerName" 
                    defaultValue={member ? member.name : ""}
                    placeholder={t("fullNamePlaceholder")} 
                    required 
                  />
                </div>

                <div className={styles.inputGroup}>
                  <label>{t("email")}</label>
                  <input 
                    key={member ? member.id : "guest-email"}
                    type="email" 
                    name="email" 
                    defaultValue={member ? member.email : ""}
                    placeholder={t("emailPlaceholder")} 
                    required 
                  />
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
                <div className={styles.inputGroup}>
                  <label>{t("phone")}</label>
                  <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                  <div className={styles.customSelect} ref={dropdownRef}>
                    <div 
                      className={styles.selectTrigger} 
                      onClick={() => setIsCountryDropdownOpen(!isCountryDropdownOpen)}
                    >
                      {countryLabel}
                      <i className="fa-solid fa-chevron-down" style={{ fontSize: "0.8rem", color: "var(--text-light)" }}></i>
                    </div>
                    
                    {isCountryDropdownOpen && (
                      <div className={styles.selectMenu}>
                        <input 
                          type="text" 
                          placeholder={locale === 'th' ? "ค้นหาประเทศ..." : "Search country..."} 
                          value={countrySearch}
                          onChange={(e) => setCountrySearch(e.target.value)}
                          className={styles.searchInput}
                          autoFocus
                        />
                        <div className={styles.optionsList}>
                          {filteredCountries.map((country) => (
                            <div 
                              key={country.label} 
                              className={styles.optionItem}
                              onClick={() => {
                                setCountryCode(country.code);
                                setCountryLabel(country.label);
                                setIsCountryDropdownOpen(false);
                                setCountrySearch("");
                              }}
                            >
                              {country.name ? `${country.name} (${country.label})` : country.label}
                            </div>
                          ))}
                          {filteredCountries.length === 0 && (
                            <div style={{ padding: "0.8rem", color: "var(--text-light)", fontSize: "0.9rem", textAlign: "center" }}>{locale === 'th' ? "ไม่พบผลลัพธ์" : "No results found"}</div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                    <input 
                      type="tel" 
                      placeholder={t("phonePlaceholder")}
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value.replace(/[^0-9 ]/g, ''))}
                      required 
                      style={{ flexGrow: 1, minWidth: "120px" }}
                    />
                    <label className={styles.whatsappCheckbox} title={t("whatsappTooltip")} style={{ display: "flex", alignItems: "center", cursor: "pointer", color: "var(--text-light)", padding: "0.5rem", border: "2px solid rgba(0,0,0,0.08)", borderRadius: "var(--radius)", background: isWhatsapp ? "rgba(37, 211, 102, 0.1)" : "white", transition: "all 0.3s ease" }}>
                      <input 
                        type="checkbox" 
                        checked={isWhatsapp} 
                        onChange={(e) => setIsWhatsapp(e.target.checked)} 
                        style={{ width: "auto", marginRight: "6px", cursor: "pointer" }}
                      />
                      <i className="fa-brands fa-whatsapp" style={{ color: "#25D366", fontSize: "1.3rem" }}></i>
                    </label>
                  </div>
                  {phoneError && <span style={{ color: "var(--vivid-red)", fontSize: "0.85rem", marginTop: "5px" }}>{phoneError}</span>}
                </div>

                <div className={styles.inputGroup}>
                  <label>{t("thaiMobile")}</label>
                  <div style={{ display: "flex", gap: "10px" }}>
                    <div style={{ padding: "1rem 1.2rem", background: "rgba(0,0,0,0.02)", border: "2px solid rgba(0,0,0,0.08)", borderRadius: "var(--radius)", color: "var(--text-light)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      🇹🇭
                    </div>
                    <input 
                      type="tel" 
                      placeholder={t("thaiMobilePlaceholder")}
                      value={thaiMobile}
                      onChange={(e) => setThaiMobile(e.target.value.replace(/[^0-9 ]/g, ''))}
                      style={{ flexGrow: 1 }}
                    />
                  </div>
                </div>
              </div>

              <div className={styles.fullWidth} style={{ marginTop: "1rem" }}>
                <h3 style={{ fontSize: "1.5rem", color: "var(--primary)", marginBottom: "1rem", borderBottom: "1px solid rgba(0,0,0,0.05)", paddingBottom: "0.5rem" }}>
                  <i className="fa-solid fa-location-dot" style={{ color: "var(--accent)", marginRight: "10px" }}></i>
                  {t("pickupDeliveryDetails")}
                </h3>
              </div>

              <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
                <label>{t("buildingLabel")}</label>
                <div style={{ position: "relative" }}>
                  <i className="fa-brands fa-google" style={{ position: "absolute", right: "15px", top: "50%", transform: "translateY(-50%)", color: "#DB4437" }}></i>
                  <input 
                    type="text" 
                    placeholder={t("buildingPlaceholder")}
                    ref={autocompleteRef}
                    value={buildingName}
                    onChange={(e) => setBuildingName(e.target.value)}
                    required 
                    autoComplete="new-password"
                    style={{ paddingRight: "40px" }}
                  />
                </div>
              </div>

              <div className={styles.inputGroup}>
                <label>{t("roomNo")}</label>
                <input 
                  type="text" 
                  placeholder={t("roomNoPlaceholder")}
                  value={roomNo}
                  onChange={(e) => setRoomNo(e.target.value)}
                  required 
                />
              </div>

              <div className={styles.inputGroup}>
                <label>{t("fullAddress")}</label>
                <input 
                  type="text" 
                  placeholder={t("fullAddressPlaceholder")}
                  value={fullAddress}
                  onChange={(e) => setFullAddress(e.target.value)}
                  required 
                />
              </div>

              <div className={styles.inputGroup}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "0.5rem" }}>
                  <label style={{ marginBottom: 0, whiteSpace: "nowrap" }}>{t("date")}</label>
                  <div style={{ display: "flex", gap: "6px", flexShrink: 0 }}>
                    <button
                      type="button"
                      onClick={() => {
                        setPickupDate(bangkokNow.todayDMY);
                        setExpressNotice("");
                      }}
                      disabled={bangkokNow.totalMinutes >= 17 * 60 + 15}
                      style={{
                        padding: "2px 8px",
                        fontSize: "0.75rem",
                        fontWeight: "600",
                        borderRadius: "6px",
                        border: pickupDate === bangkokNow.todayDMY ? "1px solid #222945" : "1px solid #cbd5e1",
                        background: pickupDate === bangkokNow.todayDMY ? "#222945" : "#f8fafc",
                        color: pickupDate === bangkokNow.todayDMY ? "#fff" : "#475569",
                        cursor: bangkokNow.totalMinutes >= 17 * 60 + 15 ? "not-allowed" : "pointer",
                        opacity: bangkokNow.totalMinutes >= 17 * 60 + 15 ? 0.5 : 1
                      }}
                    >
                      {locale === "th" ? "วันนี้" : locale === "cn" ? "今天" : "Today"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPickupDate(bangkokNow.tomorrowDMY);
                        setExpressNotice("");
                      }}
                      style={{
                        padding: "2px 8px",
                        fontSize: "0.75rem",
                        fontWeight: "600",
                        borderRadius: "6px",
                        border: pickupDate === bangkokNow.tomorrowDMY ? "1px solid #222945" : "1px solid #cbd5e1",
                        background: pickupDate === bangkokNow.tomorrowDMY ? "#222945" : "#f8fafc",
                        color: pickupDate === bangkokNow.tomorrowDMY ? "#fff" : "#475569",
                        cursor: "pointer"
                      }}
                    >
                      {locale === "th" ? "พรุ่งนี้" : locale === "cn" ? "明天" : "Tomorrow"}
                    </button>
                  </div>
                </div>
                <div style={{ position: "relative" }}>
                  <input 
                    type="text" 
                    placeholder="dd/mm/yyyy" 
                    value={pickupDate}
                    onChange={handleDateChange}
                    required 
                    maxLength={10}
                  />
                  <input 
                    type="date"
                    min={bangkokNow.todayISO}
                    style={{ position: 'absolute', opacity: 0, right: 0, top: 0, bottom: 0, width: '50px', cursor: 'pointer', zIndex: 10 }}
                    onChange={(e) => {
                      const val = e.target.value; // YYYY-MM-DD
                      if(val) {
                        const [y, m, d] = val.split('-');
                        setPickupDate(`${d}/${m}/${y}`);
                        setExpressNotice("");
                      }
                    }}
                  />
                  <i className="fa-regular fa-calendar" style={{ position: "absolute", right: "15px", top: "50%", transform: "translateY(-50%)", color: "var(--text-light)", pointerEvents: "none", zIndex: 5 }}></i>
                </div>
                {dateStatus.isPast && (
                  <p style={{ fontSize: "0.8rem", color: "#dc2626", marginTop: "4px", fontWeight: "600" }}>
                    <i className="fa-solid fa-triangle-exclamation"></i>{" "}
                    {locale === "th" ? "กรุณาเลือกวันที่วันนี้หรือวันถัดไป" : locale === "cn" ? "请选择今天或未来的日期" : "Please select today or a future date."}
                  </p>
                )}
              </div>

              <div className={styles.inputGroup}>
                <label>{t("time")}</label>
                <div style={{ position: "relative" }}>
                  <select 
                    value={pickupTime}
                    onChange={(e) => {
                      setPickupTime(e.target.value);
                      setExpressNotice("");
                    }}
                    required
                    style={{
                      width: "100%",
                      padding: "1rem",
                      borderRadius: "var(--radius-sm)",
                      border: "1px solid rgba(0,0,0,0.1)",
                      outline: "none",
                      fontSize: "1rem",
                      background: "white",
                      cursor: "pointer",
                      appearance: "none"
                    }}
                  >
                    <option value="" disabled hidden>{t("selectTimeSlot") || "Select a time slot"}</option>
                    {getTimeSlotOptions().map(slot => (
                      <option key={slot.value} value={slot.value} disabled={slot.disabled}>
                        {slot.value}
                        {slot.disabled
                          ? (locale === "th" ? " (ปิดรับสำหรับวันนี้)" : locale === "cn" ? " (今日已截止)" : " (Cutoff passed for today)")
                          : ""}
                      </option>
                    ))}
                  </select>
                   <i className="fa-solid fa-chevron-down" style={{ position: "absolute", right: "15px", top: "50%", transform: "translateY(-50%)", color: "var(--text-light)", pointerEvents: "none", zIndex: 5 }}></i>
                </div>
                <p style={{ fontSize: "0.85rem", color: "var(--text-light)", marginTop: "6px", fontStyle: "italic", lineHeight: "1.4" }}>
                  * {t("timeDisclaimer") || "Timing might be subject to availability and changes without prior notice."}
                </p>
              </div>

              <div className={styles.fullWidth}>
                <label className={styles.checkboxItem}>
                  <input 
                    type="checkbox" 
                    checked={isDifferentDeliveryAddress} 
                    onChange={(e) => setIsDifferentDeliveryAddress(e.target.checked)} 
                  />
                  <span className={styles.checkmark}></span>
                  <span className={styles.labelName}>{t("differentDelivery")}</span>
                </label>
              </div>

              {isDifferentDeliveryAddress && (
                <>
                  <div className={`${styles.inputGroup} ${styles.fullWidth}`} style={{ marginTop: "1rem" }}>
                    <h3 style={{ fontSize: "1.3rem", color: "var(--primary)", marginBottom: "1rem", borderBottom: "1px solid rgba(0,0,0,0.05)", paddingBottom: "0.5rem" }}>
                      <i className="fa-solid fa-truck" style={{ color: "var(--accent)", marginRight: "10px" }}></i>
                      {t("deliveryDetails")}
                    </h3>
                  </div>

                  <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
                    <label>{t("deliveryBuilding")}</label>
                    <div style={{ position: "relative" }}>
                      <i className="fa-brands fa-google" style={{ position: "absolute", right: "15px", top: "50%", transform: "translateY(-50%)", color: "#DB4437" }}></i>
                      <input 
                        type="text" 
                        placeholder={t("buildingPlaceholder")}
                        ref={deliveryAutocompleteRef}
                        value={deliveryBuildingName}
                        onChange={(e) => setDeliveryBuildingName(e.target.value)}
                        required={isDifferentDeliveryAddress}
                        autoComplete="new-password"
                        style={{ paddingRight: "40px" }}
                      />
                    </div>
                  </div>

                  <div className={styles.inputGroup}>
                    <label>{t("deliveryRoom")}</label>
                    <input 
                      type="text" 
                      placeholder={t("roomNoPlaceholder")}
                      value={deliveryRoomNo}
                      onChange={(e) => setDeliveryRoomNo(e.target.value)}
                      required={isDifferentDeliveryAddress} 
                    />
                  </div>

                  <div className={styles.inputGroup}>
                    <label>{t("deliveryAddress")}</label>
                    <input 
                      type="text" 
                      placeholder={t("fullAddressPlaceholder")}
                      value={deliveryFullAddress}
                      onChange={(e) => setDeliveryFullAddress(e.target.value)}
                      required={isDifferentDeliveryAddress}
                    />
                  </div>
                </>
              )}

              <div className={styles.fullWidth} style={{ marginTop: "1rem" }}>
                <label style={{ fontSize: "1.1rem", fontWeight: "600", color: "var(--primary)", marginBottom: "1rem", display: "block" }}>
                  {t("howToPickup")}
                </label>
                <div className={styles.checkboxGrid} style={{ gridTemplateColumns: "1fr 1fr", marginTop: "0" }}>
                  <label className={styles.checkboxItem}>
                    <input 
                      type="radio" 
                      name="pickupMethod" 
                      value="Meet in person" 
                      checked={pickupMethod === "Meet in person"}
                      onChange={(e) => setPickupMethod(e.target.value)}
                      required 
                    />
                    <span className={styles.checkmark} style={{ borderRadius: "50%" }}></span>
                    <span className={styles.labelName}>{t("meetInPerson")}</span>
                  </label>

                  <label className={styles.checkboxItem}>
                    <input 
                      type="radio" 
                      name="pickupMethod" 
                      value="Leave it with the concierge/lobby" 
                      checked={pickupMethod === "Leave it with the concierge/lobby"}
                      onChange={(e) => setPickupMethod(e.target.value)}
                      required 
                    />
                    <span className={styles.checkmark} style={{ borderRadius: "50%" }}></span>
                    <span className={styles.labelName}>{t("leaveConcierge")}</span>
                  </label>
                </div>
              </div>

              <div className={styles.fullWidth} style={{ marginTop: "1.5rem" }}>
                <label style={{ fontSize: "1.1rem", fontWeight: "600", color: "var(--primary)", marginBottom: "1rem", display: "block" }}>
                  {t("paymentMethodLabel")}
                </label>
                <div className={styles.paymentGrid}>
                  <label className={styles.checkboxItem} style={{ flexDirection: "column", gap: "0.5rem", padding: "1rem" }}>
                    <input 
                      type="checkbox" 
                      name="paymentMethod" 
                      value="Cash" 
                    />
                    <img src="/images/logo_cash.svg" alt="Cash" className={styles.paymentLogo} style={{ height: "28px" }} />
                    <span className={styles.labelName} style={{ fontSize: "0.85rem", fontWeight: "600" }}>{t("cash")}</span>
                  </label>

                  <label className={styles.checkboxItem} style={{ flexDirection: "column", gap: "0.5rem", padding: "1rem" }}>
                    <input 
                      type="checkbox" 
                      name="paymentMethod" 
                      value="Card" 
                    />
                    <div style={{ display: "flex", gap: "0.4rem", alignItems: "center" }}>
                      <img src="/images/logo_visa.svg" alt="Visa" className={styles.paymentLogo} style={{ height: "16px" }} />
                      <img src="/images/logo_mastercard.svg" alt="Mastercard" className={styles.paymentLogo} style={{ height: "20px" }} />
                    </div>
                    <span className={styles.labelName} style={{ fontSize: "0.85rem", fontWeight: "600" }}>{t("card")}</span>
                  </label>

                  <label className={styles.checkboxItem} style={{ flexDirection: "column", gap: "0.5rem", padding: "1rem" }}>
                    <input 
                      type="checkbox" 
                      name="paymentMethod" 
                      value="Wise" 
                    />
                    <img src="/images/logo_wise.svg" alt="Wise" className={`${styles.paymentLogo} ${styles.svgLogo}`} style={{ height: "22px" }} />
                    <span className={styles.labelName} style={{ fontSize: "0.85rem", fontWeight: "600" }}>{t("wise")}</span>
                  </label>

                  <label className={styles.checkboxItem} style={{ flexDirection: "column", gap: "0.5rem", padding: "1rem" }}>
                    <input 
                      type="checkbox" 
                      name="paymentMethod" 
                      value="Bank Transfer" 
                    />
                    <img src="/images/logo_bank.svg" alt="Bank Transfer" className={`${styles.paymentLogo} ${styles.svgLogo}`} style={{ height: "24px" }} />
                    <span className={styles.labelName} style={{ fontSize: "0.85rem", fontWeight: "600" }}>{t("bankTransfer")}</span>
                  </label>

                  <label className={styles.checkboxItem} style={{ flexDirection: "column", gap: "0.5rem", padding: "1rem" }}>
                    <input 
                      type="checkbox" 
                      name="paymentMethod" 
                      value="QR" 
                    />
                    <img src="/images/logo_qr.png" alt="PromptPay" className={styles.paymentLogo} style={{ height: "24px" }} />
                    <span className={styles.labelName} style={{ fontSize: "0.85rem", fontWeight: "600" }}>{t("qrCode")}</span>
                  </label>
                </div>
              </div>

              <div className={styles.fullWidth} style={{ marginTop: "1.5rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.75rem" }}>
                  <label style={{ fontSize: "1.1rem", fontWeight: "600", color: "var(--primary)", margin: 0 }}>
                    {t("expressServiceLabel")}
                  </label>
                  <span style={{ fontSize: "0.8rem", color: "#475569", background: "#f1f5f9", padding: "4px 10px", borderRadius: "20px", fontWeight: "500" }}>
                    <i className="fa-regular fa-clock" style={{ marginRight: "5px", color: "var(--accent)" }}></i>
                    {locale === "th"
                      ? `เวลาปัจจุบัน: ${bangkokNow.timeFormatted} น. | วันรับผ้า: ${pickupDate || "-"}`
                      : locale === "cn"
                      ? `泰国当前时间: ${bangkokNow.timeFormatted} | 取件日期: ${pickupDate || "-"}`
                      : `Thailand Time: ${bangkokNow.timeFormatted} | Pickup: ${pickupDate || "-"}`}
                  </span>
                </div>

                {expressNotice && (
                  <div style={{ marginBottom: "1rem", padding: "0.75rem 1rem", borderRadius: "10px", background: "#fffbeb", border: "1px solid #fde68a", color: "#92400e", fontSize: "0.88rem", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <i className="fa-solid fa-circle-info" style={{ color: "#d97706", fontSize: "1rem" }}></i>
                      <span>{expressNotice}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setExpressNotice("")}
                      style={{ background: "none", border: "none", color: "#92400e", cursor: "pointer", fontSize: "1rem", padding: "2px 6px" }}
                    >
                      <i className="fa-solid fa-xmark"></i>
                    </button>
                  </div>
                )}

                {isEffectiveToday && (expressEligibility.exp50SameDay.disabled || expressEligibility.exp100SameDay.disabled) && (
                  <div style={{ marginBottom: "1rem", padding: "0.75rem 1rem", borderRadius: "10px", background: "#f0f9ff", border: "1px solid #bae6fd", color: "#0369a1", fontSize: "0.85rem", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem" }}>
                    <span>
                      <i className="fa-solid fa-motorcycle" style={{ marginRight: "6px" }}></i>
                      {locale === "th"
                        ? "หมายเหตุ: บริการด่วนส่งวันเดียวกันต้องจองล่วงหน้าอย่างน้อย 45 นาทีก่อนเวลารับผ้า เพื่อให้ไรเดอร์เดินทางไปถึงโรงแรมของท่านทันเวลา"
                        : locale === "cn"
                        ? "提示：当日加急服务需提前至少 45 分钟预订，以便骑手按时抵达您的酒店取件。"
                        : "Note: Same-day Express options require booking at least 45 mins before the pickup cutoff so our rider can arrive at your hotel on time."}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPickupDate(bangkokNow.tomorrowDMY);
                        setPickupTime("10:30 - 13:00");
                        setExpressNotice("");
                      }}
                      style={{
                        padding: "5px 12px",
                        borderRadius: "6px",
                        border: "none",
                        background: "#0284c7",
                        color: "white",
                        fontSize: "0.78rem",
                        fontWeight: "600",
                        cursor: "pointer",
                        whiteSpace: "nowrap"
                      }}
                    >
                      {locale === "th" ? "เปลี่ยนเป็นพรุ่งนี้เช้า (ปลดล็อกทุกบริการด่วน)" : locale === "cn" ? "改为明天上午（解锁全部加急服务）" : "Book for Tomorrow Morning (Unlock All Express)"}
                    </button>
                  </div>
                )}

                <div className={styles.expressGrid}>
                  <label className={styles.checkboxItem}>
                    <input 
                      type="radio" 
                      name="expressService" 
                      value="Standard: Next Day Deliver Any Time Before 19:30 (No Fixed Time)" 
                      checked={expressService === "Standard: Next Day Deliver Any Time Before 19:30 (No Fixed Time)" || expressService === "Standard: Next Day Deliver Any Time Before 18:00 (No Fixed Time)" || expressService === "Standard: Next Day Deliver Any Time Before 18:00 (No Fix Time)" || expressService === "Regular: Next Day Deliver Any Time Before 18:00 (No Fix Time)" || expressService === "Regular: Next Day" || expressService === "Standard: Next Day"}
                      onChange={() => {
                        setExpressService("Standard: Next Day Deliver Any Time Before 19:30 (No Fixed Time)");
                        setExpressNotice("");
                      }}
                    />
                    <span className={styles.checkmark}></span>
                    <span className={styles.labelName} style={{ display: "flex", flexDirection: "column", gap: "0.25rem", width: "100%" }}>
                      <span style={{ fontWeight: "600", fontSize: "0.95rem" }}>{t("expressStandardTitle")}</span>
                      {t("expressStandardSub") && (
                        <span style={{ fontSize: "0.75rem", opacity: 0.8, fontStyle: "italic", fontWeight: "normal" }}>{t("expressStandardSub")}</span>
                      )}
                    </span>
                  </label>

                  <label className={`${styles.checkboxItem} ${expressEligibility.exp50SameDay.disabled ? styles.checkboxItemDisabled : ""}`}>
                    <input 
                      type="radio" 
                      name="expressService" 
                      value="Express 50: Deliver Same Day Before 19:30 (Pickup before 12:00)" 
                      disabled={expressEligibility.exp50SameDay.disabled}
                      checked={expressService === "Express 50: Deliver Same Day Before 19:30 (Pickup before 12:00)" || expressService === "Express 50: Same Day before 19:30" || expressService === "Express 50: Deliver Same Day Before 19:00 (Pickup before 12:00)" || expressService === "Express 50: Deliver Same Day Before at 18:00 (Pickup before 12:00)" || expressService === "Express 50: Same Day before 18:00" || expressService === "Express 50: Same Day before 19:00"}
                      onChange={() => {
                        if (expressEligibility.exp50SameDay.disabled) return;
                        setExpressService("Express 50: Deliver Same Day Before 19:30 (Pickup before 12:00)");
                        if (!pickupTime) setPickupTime("10:30 - 13:00");
                        setExpressNotice("");
                      }}
                    />
                    <span className={styles.checkmark}></span>
                    <span className={styles.labelName} style={{ display: "flex", flexDirection: "column", gap: "0.25rem", width: "100%" }}>
                      <span style={{ fontWeight: "600", fontSize: "0.95rem" }}>{t("express50SameDayTitle")}</span>
                      {t("express50SameDaySub") && (
                        <span style={{ fontSize: "0.75rem", opacity: 0.8, fontStyle: "italic", fontWeight: "normal" }}>{t("express50SameDaySub")}</span>
                      )}
                      {expressEligibility.exp50SameDay.disabled && (
                        <span className={styles.unavailableBadge}>
                          <i className="fa-solid fa-lock"></i> {expressEligibility.exp50SameDay.reason}
                        </span>
                      )}
                    </span>
                  </label>

                  <label className={`${styles.checkboxItem} ${expressEligibility.exp50NextDay.disabled ? styles.checkboxItemDisabled : ""}`}>
                    <input 
                      type="radio" 
                      name="expressService" 
                      value="Express 50: Deliver (Next Day) at 12:00" 
                      disabled={expressEligibility.exp50NextDay.disabled}
                      checked={expressService === "Express 50: Deliver (Next Day) at 12:00" || expressService === "Express 50 (Next Day): Next Day at 12:00"}
                      onChange={() => {
                        if (expressEligibility.exp50NextDay.disabled) return;
                        setExpressService("Express 50: Deliver (Next Day) at 12:00");
                        setExpressNotice("");
                      }}
                    />
                    <span className={styles.checkmark}></span>
                    <span className={styles.labelName} style={{ display: "flex", flexDirection: "column", gap: "0.25rem", width: "100%" }}>
                      <span style={{ fontWeight: "600", fontSize: "0.95rem" }}>{t("express50NextDayTitle")}</span>
                      {t("express50NextDaySub") && (
                        <span style={{ fontSize: "0.75rem", opacity: 0.8, fontStyle: "italic", fontWeight: "normal" }}>{t("express50NextDaySub")}</span>
                      )}
                      {expressEligibility.exp50NextDay.disabled && (
                        <span className={styles.unavailableBadge}>
                          <i className="fa-solid fa-lock"></i> {expressEligibility.exp50NextDay.reason}
                        </span>
                      )}
                    </span>
                  </label>

                  <label className={`${styles.checkboxItem} ${expressEligibility.exp100SameDay.disabled ? styles.checkboxItemDisabled : ""}`}>
                    <input 
                      type="radio" 
                      name="expressService" 
                      value="Express 100: Deliver Same Day Before 19:30 (+100% Surcharge Pickup anytime before 15:00-Subject to availability)" 
                      disabled={expressEligibility.exp100SameDay.disabled}
                      checked={expressService === "Express 100: Deliver Same Day Before 19:30 (+100% Surcharge Pickup anytime before 15:00-Subject to availability)" || expressService === "Express 100: Same Day before 19:30" || expressService === "Express 100: Deliver Same Day Before 19:00 (+100% Surcharge Pickup anytime before 15:00-Subject to availability)" || expressService === "Express 100: Same Day before 19:00"}
                      onChange={() => {
                        if (expressEligibility.exp100SameDay.disabled) return;
                        setExpressService("Express 100: Deliver Same Day Before 19:30 (+100% Surcharge Pickup anytime before 15:00-Subject to availability)");
                        setExpressNotice("");
                      }}
                    />
                    <span className={styles.checkmark}></span>
                    <span className={styles.labelName} style={{ display: "flex", flexDirection: "column", gap: "0.25rem", width: "100%" }}>
                      <span style={{ fontWeight: "600", fontSize: "0.95rem" }}>{t("express100SameDay4hTitle")}</span>
                      {t("express100SameDay4hSub") && (
                        <span style={{ fontSize: "0.75rem", opacity: 0.8, fontStyle: "italic", fontWeight: "normal" }}>{t("express100SameDay4hSub")}</span>
                      )}
                      {expressEligibility.exp100SameDay.disabled && (
                        <span className={styles.unavailableBadge}>
                          <i className="fa-solid fa-lock"></i> {expressEligibility.exp100SameDay.reason}
                        </span>
                      )}
                    </span>
                  </label>
                </div>
              </div>

              <div className={styles.fullWidth} style={{ marginTop: "1rem" }}>
                <h3 style={{ fontSize: "1.5rem", color: "var(--primary)", marginBottom: "1rem", borderBottom: "1px solid rgba(0,0,0,0.05)", paddingBottom: "0.5rem" }}>
                  <i className="fa-solid fa-shirt" style={{ color: "var(--accent)", marginRight: "10px" }}></i>
                  {t("typeOfLaundry")}
                </h3>
                
                <div className={styles.checkboxGrid}>
                  <label className={styles.checkboxItem}>
                    <input type="checkbox" name="service" value="Wash & Fold (Weight)" />
                    <span className={styles.checkmark}></span>
                    <span className={styles.labelName}>{t("typeWashFold")}</span>
                  </label>

                  <label className={styles.checkboxItem}>
                    <input type="checkbox" name="service" value="Wash, Iron & Fold (Weight)" />
                    <span className={styles.checkmark}></span>
                    <span className={styles.labelName}>{t("typeWashIronFold")}</span>
                  </label>

                  <label className={styles.checkboxItem}>
                    <input type="checkbox" name="service" value="Wash, Iron & Hang (Weight)" />
                    <span className={styles.checkmark}></span>
                    <span className={styles.labelName}>{t("typeWashIronHang")}</span>
                  </label>

                  <label className={styles.checkboxItem}>
                    <input type="checkbox" name="service" value="Dry cleaning" />
                    <span className={styles.checkmark}></span>
                    <span className={styles.labelName}>{t("typeDryCleaning")}</span>
                  </label>

                  <label className={styles.checkboxItem}>
                    <input type="checkbox" name="service" value="Linens & Beddings" />
                    <span className={styles.checkmark}></span>
                    <span className={styles.labelName}>{t("typeLinensBeddings")}</span>
                  </label>

                  <label className={styles.checkboxItem}>
                    <input type="checkbox" name="service" value="Mixed Service" />
                    <span className={styles.checkmark}></span>
                    <span className={styles.labelName}>{t("typeMixed")}</span>
                  </label>

                  <label className={styles.checkboxItem}>
                    <input type="checkbox" name="service" value="Ironing & Pressing only" />
                    <span className={styles.checkmark}></span>
                    <span className={styles.labelName}>{t("typeIroningPressing")}</span>
                  </label>

                  <label className={styles.checkboxItem}>
                    <input type="checkbox" name="service" value="Others" />
                    <span className={styles.checkmark}></span>
                    <span className={styles.labelName}>{t("typeOthers")}</span>
                  </label>
                </div>
              </div>

              <div className={`${styles.inputGroup} ${styles.fullWidth}`} style={{ marginTop: "1rem" }}>
                <label>{t("specialInstructions")}</label>
                <textarea name="specialInstructions" placeholder={t("specialInstructionsPlaceholder")}></textarea>
              </div>

              <div className={styles.fullWidth}>
                <div style={{ fontSize: "0.9rem", color: "var(--text-light)", textAlign: "left", marginBottom: "1.5rem", lineHeight: "1.6", background: "rgba(0,0,0,0.02)", padding: "1.5rem", borderRadius: "var(--radius)", border: "1px solid rgba(0,0,0,0.05)" }}>
                  <h5 style={{ color: "var(--primary)", fontSize: "1.05rem", marginBottom: "1rem" }}>{t("verificationTitle")}</h5>
                  <ul style={{ margin: 0, paddingLeft: "1.2rem", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                    <li>
                      {(() => {
                        const parts = t("verificationDesc1").split(":");
                        return <><strong>{parts[0]}:</strong>{parts.slice(1).join(":")}</>;
                      })()}
                    </li>
                    <li>
                      {(() => {
                        const parts = t("verificationDesc2").split(":");
                        return <><strong>{parts[0]}:</strong>{parts.slice(1).join(":")}</>;
                      })()}
                    </li>
                    <li>
                      {(() => {
                        const parts = t("verificationDesc3").split(":");
                        return <><strong>{parts[0]}:</strong>{parts.slice(1).join(":")}</>;
                      })()}
                    </li>
                  </ul>
                </div>



                {/* Promo Code Input Field */}
                <div style={{ marginBottom: "1.5rem", background: "#f8fafc", padding: "1.25rem 1.5rem", borderRadius: "16px", border: "1px dashed #cbd5e1" }}>
                  <label style={{ fontSize: "1rem", fontWeight: "700", color: "#222945", display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
                    <i className="fa-solid fa-ticket" style={{ color: "#222945" }}></i>
                    {locale === "th" ? "โค้ดส่วนลด / โปรโมชั่น (ถ้ามี)" : locale === "cn" ? "优惠码 / 折扣券（选填）" : "Promo Code / Discount Coupon (Optional)"}
                  </label>
                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                    <input 
                      type="text" 
                      name="promoCode"
                      placeholder={locale === "th" ? "ใส่โค้ดส่วนลด" : locale === "cn" ? "请输入优惠码" : "Enter promo code"}
                      value={promoCode}
                      onChange={(e) => {
                        setPromoCode(e.target.value.toUpperCase());
                        if (appliedPromo && e.target.value.toUpperCase() !== appliedPromo) {
                          setAppliedPromo(null);
                          setPromoInfo(null);
                        }
                      }}
                      style={{
                        flex: "1 1 200px",
                        padding: "0.85rem 1rem",
                        borderRadius: "10px",
                        border: "1px solid #cbd5e1",
                        fontSize: "1rem",
                        fontWeight: "700",
                        fontFamily: "monospace",
                        color: "#222945",
                        textTransform: "uppercase",
                        background: "#ffffff"
                      }}
                    />
                    <button 
                      type="button"
                      disabled={isValidatingPromo}
                      onClick={() => handleApplyPromo()}
                      style={{
                        padding: "0.85rem 1.5rem",
                        borderRadius: "10px",
                        background: "#222945",
                        color: "#ffffff",
                        border: "none",
                        fontWeight: "700",
                        cursor: "pointer",
                        whiteSpace: "nowrap"
                      }}
                    >
                      {isValidatingPromo ? "..." : (locale === "th" ? "ใช้โค้ด" : locale === "cn" ? "使用" : "Apply")}
                    </button>
                    {appliedPromo && (
                      <button
                        type="button"
                        onClick={() => {
                          setAppliedPromo(null);
                          setPromoInfo(null);
                          setPromoCode("");
                          setPromoError("");
                        }}
                        style={{
                          padding: "0.85rem 1rem",
                          borderRadius: "10px",
                          background: "#fee2e2",
                          color: "#991b1b",
                          border: "1px solid #fecaca",
                          fontWeight: "600",
                          cursor: "pointer",
                          whiteSpace: "nowrap"
                        }}
                        title={locale === "th" ? "ยกเลิกโค้ด" : locale === "cn" ? "清除" : "Remove code"}
                      >
                        <i className="fa-solid fa-xmark" style={{ marginRight: "4px" }}></i>
                        {locale === "th" ? "ยกเลิก" : locale === "cn" ? "清除" : "Remove"}
                      </button>
                    )}
                  </div>

                  {promoError && (
                    <div style={{ marginTop: "0.75rem", color: "#991b1b", background: "#fef2f2", border: "1px solid #fecaca", padding: "0.6rem 1rem", borderRadius: "8px", fontSize: "0.9rem", fontWeight: "600", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <i className="fa-solid fa-circle-exclamation"></i>
                      <span>{promoError}</span>
                    </div>
                  )}

                  {appliedPromo && (
                    <div style={{ marginTop: "0.75rem", color: "#166534", background: "#f0fdf4", border: "1px solid #bbf7d0", padding: "0.6rem 1rem", borderRadius: "8px", fontSize: "0.9rem", fontWeight: "600", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <i className="fa-solid fa-circle-check"></i>
                      <span>
                        {locale === "th" 
                          ? `ใช้โค้ดส่วนลด ${appliedPromo} เรียบร้อยแล้ว ${
                              promoInfo?.discountTarget === "DELIVERY" 
                                ? `(ลดค่าจัดส่ง ${promoInfo.discountType === "PERCENTAGE" ? `${promoInfo.discountValue}%` : `${promoInfo.discountValue} บาท`})`
                                : promoInfo?.discountTarget === "SERVICE"
                                ? `(ลดค่าบริการซัก ${promoInfo.discountType === "PERCENTAGE" ? `${promoInfo.discountValue}%` : `${promoInfo.discountValue} บาท`})`
                                : promoInfo?.discountType === "PERCENTAGE" 
                                ? `(ลด ${promoInfo.discountValue}%)` 
                                : `(ลด ${promoInfo?.discountValue} บาท)`
                            }`
                          : locale === "cn" 
                          ? `已成功应用优惠码 ${appliedPromo} ${
                              promoInfo?.discountTarget === "DELIVERY"
                                ? `(运费立减 ${promoInfo.discountType === "PERCENTAGE" ? `${promoInfo.discountValue}%` : `${promoInfo.discountValue} 泰铢`})`
                                : promoInfo?.discountTarget === "SERVICE"
                                ? `(洗衣服务立减 ${promoInfo.discountType === "PERCENTAGE" ? `${promoInfo.discountValue}%` : `${promoInfo.discountValue} 泰铢`})`
                                : promoInfo?.discountType === "PERCENTAGE"
                                ? `(立减 ${promoInfo.discountValue}%)`
                                : `(立减 ${promoInfo?.discountValue} 泰铢)`
                            }` 
                          : `Promo code ${appliedPromo} applied! (${
                              promoInfo?.discountTarget === "DELIVERY"
                                ? `${promoInfo.discountType === "PERCENTAGE" ? `${promoInfo.discountValue}%` : `${promoInfo.discountValue} THB`} OFF Delivery`
                                : promoInfo?.discountTarget === "SERVICE"
                                ? `${promoInfo.discountType === "PERCENTAGE" ? `${promoInfo.discountValue}%` : `${promoInfo.discountValue} THB`} OFF Laundry`
                                : promoInfo?.discountType === "PERCENTAGE" 
                                ? `${promoInfo.discountValue}% OFF` 
                                : `${promoInfo?.discountValue} THB OFF`
                            })`}
                      </span>
                    </div>
                  )}
                </div>

                <button type="submit" className={styles.submitBtn} disabled={isSubmitting}>
                  {isSubmitting ? t("processing") : t("confirmBooking")}
                </button>
              </div>

            </form>
          )}
        </div>

      </div>
    </section>
    </>
  );
}
