import type { ReactNode } from "react";
import type { CategoryLogoName } from "../category-icons";
import { cn } from "@/shared/lib/utils";

const ink = "#24332c";
const cream = "#fbf6ec";
const gold = "#e8b563";
const bronze = "#b9822f";
const green = "#2a9d78";
const blue = "#5a8cc4";
const teal = "#4fb0be";
const red = "#d9606f";
const yellow = "#f2c14e";
const grey = "#a9b8b1";
const brown = "#8a5636";
const pink = "#f0a3ad";
const dark = "#4a5d54";
const sky = "#e4f1f3";

const logos: Record<CategoryLogoName, ReactNode> = {
  home: (
    <>
      <rect x="32" y="9" width="6" height="12" rx="1" fill={bronze} />
      <path d="M10 22h28v19a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2z" fill={cream} />
      <path d="M3 23L24 5l21 18-4 4L24 13 7 27z" fill={red} />
      <path d="M19 43V32a5 5 0 0 1 10 0v11z" fill={green} />
    </>
  ),
  grocery: (
    <>
      <path d="M19 24C9 23 7 14 9 7c9 0 14 8 10 17z" fill={green} />
      <circle cx="31" cy="17" r="9" fill={red} />
      <path d="M31 8V4" fill="none" stroke={ink} strokeWidth="2" />
      <path d="M8 25h32l-3 15a3 3 0 0 1-3 2H14a3 3 0 0 1-3-2z" fill={gold} />
      <rect x="4" y="22" width="40" height="7" rx="3.5" fill="#f3cd8c" />
    </>
  ),
  transport: (
    <>
      <path d="M14 9h19a4 4 0 0 1 3 2l6 12H6l5-12a4 4 0 0 1 3-2z" fill="#7fd0db" />
      <path d="M14 14h9v8H10zM28 14h6l4 8H28z" fill={sky} />
      <rect x="4" y="23" width="40" height="13" rx="4" fill={teal} />
      <circle cx="13" cy="37" r="6" fill={dark} />
      <circle cx="13" cy="37" r="2" fill={cream} stroke="none" />
      <circle cx="35" cy="37" r="6" fill={dark} />
      <circle cx="35" cy="37" r="2" fill={cream} stroke="none" />
      <rect x="36" y="26" width="8" height="5" rx="2.5" fill={yellow} />
    </>
  ),
  dining: (
    <>
      <path d="M25 17L37 3M31 21L44 9" fill="none" stroke={ink} strokeWidth="6" />
      <path d="M25 17L37 3M31 21L44 9" fill="none" stroke={gold} strokeWidth="2.5" />
      <path d="M8 25c0-9 7-14 16-14s16 5 16 14z" fill={cream} />
      <circle cx="20" cy="19" r="5.5" fill={yellow} />
      <path d="M4 24h40c0 10-6 16-13 17v3H17v-3C10 40 4 34 4 24z" fill={blue} />
      <path d="M10 31h28" fill="none" stroke={cream} strokeWidth="3" />
    </>
  ),
  coffee: (
    <>
      <path d="M18 5c-3 3 3 6 0 10M28 5c-3 3 3 6 0 10" fill="none" stroke="#8d9e96" strokeWidth="2.5" />
      <ellipse cx="23" cy="39" rx="19" ry="4.5" fill={gold} />
      <path d="M34 23h3a5 5 0 0 1 0 10h-4" fill="none" stroke={ink} strokeWidth="7" />
      <path d="M34 23h3a5 5 0 0 1 0 10h-4" fill="none" stroke={cream} strokeWidth="3" />
      <path d="M9 20h27v9a9 9 0 0 1-9 9h-9a9 9 0 0 1-9-9z" fill={cream} />
      <ellipse cx="22.5" cy="20" rx="13.5" ry="4" fill={brown} />
      <path d="M10 29h25" fill="none" stroke={green} strokeWidth="3.5" />
    </>
  ),
  health: (
    <>
      <path
        d="M24 36.95C-0.8000000000000007 21.45 10.049999999999999 2.849999999999998 24 15.25C37.95 2.849999999999998 48.8 21.45 24 36.95z"
        fill={red}
      />
      <path d="M7 24h10l4-7 6 14 4-7h10" fill="none" stroke={cream} strokeWidth="3" />
    </>
  ),
  education: (
    <>
      <path d="M12 22v11c6 7 18 7 24 0V22z" fill={blue} />
      <path d="M24 8l22 10-22 10L2 18z" fill={dark} />
      <path d="M39 21v13" fill="none" stroke={gold} strokeWidth="3" />
      <rect x="36" y="32" width="6" height="9" rx="2" fill={gold} />
      <circle cx="24" cy="18" r="2.5" fill={gold} />
    </>
  ),
  travel: (
    <>
      <path
        d="M24 3c3 0 4 3 4 7v8l17 10v6l-17-5v8l5 4v4l-9-2-9 2v-4l5-4v-8L3 34v-6l17-10v-8c0-4 1-7 4-7z"
        fill={sky}
      />
      <path d="M24 9v4" fill="none" stroke={blue} strokeWidth="3.5" />
    </>
  ),
  gift: (
    <>
      <rect x="8" y="22" width="32" height="21" rx="3" fill={red} />
      <rect x="5" y="15" width="38" height="9" rx="3" fill={pink} />
      <rect x="20" y="15" width="8" height="28" rx="0" fill={yellow} />
      <path d="M24 15C12 15 11 5 17 5c5 0 7 6 7 10zM24 15c12 0 13-10 7-10-5 0-7 6-7 10z" fill={yellow} />
    </>
  ),
  salary: (
    <>
      <path d="M18 14V9h12v5" fill="none" stroke={ink} strokeWidth="7" />
      <path d="M18 14V9h12v5" fill="none" stroke={bronze} strokeWidth="3" />
      <rect x="4" y="14" width="40" height="28" rx="5" fill={brown} />
      <path d="M4 22c8 9 32 9 40 0v-3a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5z" fill="#a86e47" />
      <rect x="20" y="25" width="8" height="8" rx="2" fill={gold} />
    </>
  ),
  wallet: (
    <>
      <path d="M10 14l24-8 3 8z" fill={green} />
      <rect x="5" y="13" width="38" height="29" rx="5" fill={brown} />
      <rect x="28" y="21" width="17" height="13" rx="4" fill="#a86e47" />
      <circle cx="35" cy="27.5" r="3" fill={gold} />
    </>
  ),
  card: (
    <>
      <rect x="3" y="10" width="42" height="29" rx="5" fill={blue} />
      <rect x="3" y="16" width="42" height="7" rx="0" fill={dark} />
      <rect x="9" y="28" width="10" height="7" rx="2" fill={gold} />
      <path d="M27 32h11" fill="none" stroke={cream} strokeWidth="3" />
    </>
  ),
  phone: (
    <>
      <rect x="11" y="3" width="26" height="42" rx="6" fill={dark} />
      <rect x="15" y="9" width="18" height="27" rx="2" fill="#9fd8e0" />
      <path d="M21 40.5h6" fill="none" stroke={cream} strokeWidth="2.5" />
      <path d="M19 29l10-12" fill="none" stroke={cream} strokeWidth="3" />
    </>
  ),
  utilities: (
    <>
      <path d="M28 3L9 27h13l-4 18 21-26H26z" fill={yellow} />
    </>
  ),
  clothing: (
    <>
      <path d="M16 6l-13 8 5 11 5-2v19h22V23l5 2 5-11-13-8c-2 7-14 7-16 0z" fill={teal} />
      <path d="M15 33h18" fill="none" stroke={cream} strokeWidth="3.5" />
    </>
  ),
  pets: (
    <>
      <ellipse cx="9" cy="22" rx="5" ry="6.5" fill={brown} />
      <ellipse cx="18" cy="11" rx="5" ry="7" fill={brown} />
      <ellipse cx="30" cy="11" rx="5" ry="7" fill={brown} />
      <ellipse cx="39" cy="22" rx="5" ry="6.5" fill={brown} />
      <path d="M24 22c8 0 14 10 14 15 0 8-8 6-14 4-6 2-14 4-14-4 0-5 6-15 14-15z" fill={gold} />
    </>
  ),
  entertainment: (
    <>
      <path
        d="M14 13h20c8 0 12 14 11 22-1 7-7 7-10 2l-4-5H17l-4 5c-3 5-9 5-10-2-1-8 3-22 11-22z"
        fill={blue}
      />
      <path d="M15 18v10M10 23h10" fill="none" stroke={cream} strokeWidth="3.5" />
      <circle cx="31" cy="20" r="3" fill={yellow} />
      <circle cx="36" cy="26" r="3" fill={red} />
    </>
  ),
  fitness: (
    <>
      <rect x="14" y="21" width="20" height="6" rx="0" fill={grey} />
      <rect x="8" y="11" width="8" height="26" rx="3" fill={teal} />
      <rect x="32" y="11" width="8" height="26" rx="3" fill={teal} />
      <rect x="2" y="17" width="7" height="14" rx="3" fill={grey} />
      <rect x="39" y="17" width="7" height="14" rx="3" fill={grey} />
    </>
  ),
  savings: (
    <>
      <circle cx="25" cy="8" r="5" fill={yellow} />
      <rect x="12" y="35" width="6" height="9" rx="2" fill="#e68a96" />
      <rect x="29" y="35" width="6" height="9" rx="2" fill="#e68a96" />
      <ellipse cx="23" cy="27" rx="18" ry="14" fill={pink} />
      <path d="M12 18l1-9 9 6z" fill={pink} />
      <rect x="35" y="23" width="11" height="11" rx="4" fill="#e68a96" />
      <circle cx="31" cy="21" r="1.8" fill={ink} stroke="none" />
      <path d="M20 17h8" fill="none" stroke={ink} strokeWidth="2" />
    </>
  ),
  maintenance: (
    <>
      <path d="M13 37l18-18" fill="none" stroke={ink} strokeWidth="10" />
      <path d="M13 37l18-18" fill="none" stroke={grey} strokeWidth="6" />
      <path d="M29 5a11 11 0 0 0-3 17l5 4a11 11 0 0 0 13-11l-7 6-8-7 6-8a11 11 0 0 0-6-1z" fill={grey} />
      <circle cx="12" cy="37" r="7" fill={grey} />
      <circle cx="12" cy="37" r="2.5" fill={cream} />
    </>
  ),
  music: (
    <>
      <path d="M17 11l24-6v7l-24 6z" fill={teal} />
      <path d="M18 14v23M40 9v23" fill="none" stroke={ink} strokeWidth="6.5" />
      <path d="M18 14v23M40 9v23" fill="none" stroke={teal} strokeWidth="2.5" />
      <ellipse cx="12" cy="37" rx="7.5" ry="6" fill={teal} />
      <ellipse cx="34" cy="32" rx="7.5" ry="6" fill={teal} />
    </>
  ),
  shopping: (
    <>
      <path d="M9 15h30l3 25a3 3 0 0 1-3 4H9a3 3 0 0 1-3-4z" fill={red} />
      <path d="M17 21v-9a7 7 0 0 1 14 0v9" fill="none" stroke={ink} strokeWidth="6.5" />
      <path d="M17 21v-9a7 7 0 0 1 14 0v9" fill="none" stroke={gold} strokeWidth="2.5" />
      <circle cx="17" cy="22" r="2" fill={cream} stroke="none" />
      <circle cx="31" cy="22" r="2" fill={cream} stroke="none" />
    </>
  ),
  baby: (
    <>
      <rect x="19" y="3" width="10" height="9" rx="5" fill={gold} />
      <rect x="14" y="16" width="20" height="28" rx="7" fill={sky} />
      <path d="M14 27h20v10a7 7 0 0 1-7 7h-6a7 7 0 0 1-7-7z" fill={cream} />
      <rect x="13" y="11" width="22" height="7" rx="3" fill={teal} />
      <path d="M28 25h5M28 33h5" fill="none" stroke={teal} strokeWidth="2.5" />
    </>
  ),
  beauty: (
    <>
      <path d="M17 23V10l14-6v19z" fill={red} />
      <rect x="15" y="21" width="18" height="9" rx="2" fill={gold} />
      <rect x="12" y="29" width="24" height="15" rx="3" fill={dark} />
      <path d="M13 36h22" fill="none" stroke={gold} strokeWidth="2.5" />
    </>
  ),
  insurance: (
    <>
      <path d="M24 3l18 7v13c0 11-8 18-18 22C14 41 6 34 6 23V10z" fill={blue} />
      <path d="M15 23l6 6 12-12" fill="none" stroke={cream} strokeWidth="4.5" />
    </>
  ),
  taxes: (
    <>
      <path d="M9 4h30v40l-5-3-5 3-5-3-5 3-5-3-5 3z" fill={cream} />
      <path d="M15 13h18" fill="none" stroke={grey} strokeWidth="3" />
      <path d="M17 33l14-13" fill="none" stroke={red} strokeWidth="3.5" />
      <circle cx="18" cy="22" r="3" fill={red} />
      <circle cx="30" cy="31" r="3" fill={red} />
    </>
  ),
  investments: (
    <>
      <rect x="5" y="30" width="9" height="13" rx="2" fill={teal} />
      <rect x="19.5" y="23" width="9" height="20" rx="2" fill={green} />
      <rect x="34" y="16" width="9" height="27" rx="2" fill={gold} />
      <path d="M6 20l12-9 8 4 13-9" fill="none" stroke={ink} strokeWidth="7" />
      <path d="M6 20l12-9 8 4 13-9" fill="none" stroke={green} strokeWidth="3" />
      <path d="M32 4h12v11z" fill={green} />
    </>
  ),
  bank: (
    <>
      <path d="M24 4l21 12H3z" fill={gold} />
      <rect x="8" y="19" width="7" height="18" rx="1" fill={cream} />
      <rect x="20.5" y="19" width="7" height="18" rx="1" fill={cream} />
      <rect x="33" y="19" width="7" height="18" rx="1" fill={cream} />
      <rect x="3" y="36" width="42" height="8" rx="2" fill={gold} />
    </>
  ),
  cash: (
    <>
      <rect x="8" y="8" width="37" height="23" rx="4" fill="#6cc3a2" />
      <rect x="3" y="17" width="37" height="24" rx="4" fill={green} />
      <circle cx="21.5" cy="29" r="7" fill={cream} />
      <circle cx="9.5" cy="29" r="1.8" fill={cream} stroke="none" />
      <circle cx="33.5" cy="29" r="1.8" fill={cream} stroke="none" />
    </>
  ),
  subscriptions: (
    <>
      <path d="M8 23a16 14 0 0 1 28-10" fill="none" stroke={ink} strokeWidth="8" />
      <path d="M8 23a16 14 0 0 1 28-10" fill="none" stroke={teal} strokeWidth="4" />
      <path d="M40 25a16 14 0 0 1-28 10" fill="none" stroke={ink} strokeWidth="8" />
      <path d="M40 25a16 14 0 0 1-28 10" fill="none" stroke={teal} strokeWidth="4" />
      <path d="M41 5v16H26z" fill={teal} />
      <path d="M7 43V27h15z" fill={teal} />
    </>
  ),
  internet: (
    <>
      <path d="M6 18a26 26 0 0 1 36 0" fill="none" stroke={ink} strokeWidth="8" />
      <path d="M6 18a26 26 0 0 1 36 0" fill="none" stroke={blue} strokeWidth="4" />
      <path d="M14 28a15 15 0 0 1 20 0" fill="none" stroke={ink} strokeWidth="8" />
      <path d="M14 28a15 15 0 0 1 20 0" fill="none" stroke={blue} strokeWidth="4" />
      <circle cx="24" cy="38" r="5.5" fill={blue} />
    </>
  ),
  water: (
    <>
      <path d="M24 3c7 10 16 18 16 27a16 15 0 0 1-32 0C8 21 17 13 24 3z" fill="#6fb7e8" />
      <path d="M15 30a9 9 0 0 0 7 9" fill="none" stroke={cream} strokeWidth="3.5" />
    </>
  ),
  fuel: (
    <>
      <path d="M31 18h5a3 3 0 0 1 3 3v14a3 3 0 0 0 6 0V16l-6-7" fill="none" stroke={ink} strokeWidth="7" />
      <path d="M31 18h5a3 3 0 0 1 3 3v14a3 3 0 0 0 6 0V16l-6-7" fill="none" stroke={grey} strokeWidth="3" />
      <rect x="6" y="5" width="26" height="37" rx="4" fill={red} />
      <rect x="11" y="11" width="16" height="11" rx="2" fill={sky} />
      <rect x="3" y="40" width="32" height="5" rx="2" fill={dark} />
    </>
  ),
  parking: (
    <>
      <rect x="5" y="5" width="38" height="38" rx="10" fill={blue} />
      <path
        d="M16 37V11h11a8.5 8.5 0 0 1 0 17h-4v9zM23 17v5h4a2.5 2.5 0 0 0 0-5z"
        fill={cream}
        fillRule="evenodd"
      />
    </>
  ),
  bicycle: (
    <>
      <circle cx="11" cy="33" r="9" fill={sky} />
      <circle cx="37" cy="33" r="9" fill={sky} />
      <path d="M11 33l8-15h13l5 15M19 18l6 15h-14M32 18l-7 15" fill="none" stroke={ink} strokeWidth="6.5" />
      <path d="M11 33l8-15h13l5 15M19 18l6 15h-14M32 18l-7 15" fill="none" stroke={red} strokeWidth="2.5" />
      <path d="M15 12h8M28 11h6l-2 7" fill="none" stroke={ink} strokeWidth="6" />
      <path d="M15 12h8M28 11h6l-2 7" fill="none" stroke={grey} strokeWidth="2" />
    </>
  ),
  bus: (
    <>
      <rect x="9" y="35" width="8" height="9" rx="3" fill={dark} />
      <rect x="31" y="35" width="8" height="9" rx="3" fill={dark} />
      <rect x="5" y="4" width="38" height="35" rx="7" fill={yellow} />
      <rect x="10" y="11" width="28" height="14" rx="3" fill={sky} />
      <path d="M24 11v14" fill="none" stroke={ink} strokeWidth="2" />
      <circle cx="13" cy="32" r="3" fill={cream} />
      <circle cx="35" cy="32" r="3" fill={cream} />
    </>
  ),
  train: (
    <>
      <path d="M16 37l-6 8M32 37l6 8" fill="none" stroke={ink} strokeWidth="6.5" />
      <path d="M16 37l-6 8M32 37l6 8" fill="none" stroke={grey} strokeWidth="2.5" />
      <rect x="8" y="3" width="32" height="35" rx="11" fill={teal} />
      <rect x="13" y="10" width="22" height="13" rx="4" fill={sky} />
      <circle cx="16" cy="30" r="3" fill={yellow} />
      <circle cx="32" cy="30" r="3" fill={yellow} />
    </>
  ),
  books: (
    <>
      <rect x="5" y="9" width="11" height="34" rx="2" fill={red} />
      <rect x="16" y="5" width="11" height="38" rx="2" fill={green} />
      <path d="M28 13l10-3 8 31-10 3z" fill={blue} />
      <path d="M5 17h11M16 14h11" fill="none" stroke={cream} strokeWidth="2.5" />
    </>
  ),
  movies: (
    <>
      <path d="M4 12l37-8 2 9-37 8z" fill={cream} />
      <path d="M13 10l6 8-8 2-6-8zM28 7l6 8-8 1-6-7z" fill={dark} stroke="none" />
      <rect x="5" y="20" width="38" height="23" rx="4" fill={dark} />
      <path d="M20 25v13l11-6.500z" fill={yellow} />
    </>
  ),
  photography: (
    <>
      <rect x="14" y="6" width="18" height="11" rx="3" fill={grey} />
      <rect x="3" y="12" width="42" height="30" rx="6" fill={dark} />
      <circle cx="24" cy="27" r="11" fill={sky} />
      <circle cx="24" cy="27" r="5.5" fill={blue} />
      <circle cx="38" cy="19" r="2.5" fill={yellow} />
    </>
  ),
  computer: (
    <>
      <rect x="8" y="7" width="32" height="26" rx="4" fill={dark} />
      <rect x="12" y="11" width="24" height="18" rx="1" fill="#9fd8e0" />
      <path d="M3 34h42l-2 5a4 4 0 0 1-3 2H8a4 4 0 0 1-3-2z" fill={grey} />
    </>
  ),
  charity: (
    <>
      <path
        d="M24 23.549999999999997C8.8 14.05 15.450000000000001 2.6500000000000004 24 10.25C32.55 2.6500000000000004 39.2 14.05 24 23.549999999999997z"
        fill={red}
      />
      <path
        d="M4 31h8c4-3 9-2 13 1h6c4 0 4 5 0 5h-8l10 1 9-6c3-2 7 2 3 5l-10 8c-3 2-6 2-9 1l-14-3H4z"
        fill={gold}
      />
    </>
  ),
  garden: (
    <>
      <path d="M24 26v13" fill="none" stroke={ink} strokeWidth="7" />
      <path d="M24 26v13" fill="none" stroke={green} strokeWidth="3" />
      <path d="M24 38c-2-8-9-9-14-8 1 7 7 9 14 8zM24 36c2-7 8-8 13-7-1 6-6 8-13 7z" fill={green} />
      <circle cx="24" cy="8" r="6.5" fill={pink} />
      <circle cx="33" cy="15" r="6.5" fill={pink} />
      <circle cx="30" cy="25" r="6.5" fill={pink} />
      <circle cx="18" cy="25" r="6.5" fill={pink} />
      <circle cx="15" cy="15" r="6.5" fill={pink} />
      <circle cx="24" cy="17" r="7" fill={yellow} />
      <rect x="13" y="39" width="22" height="6" rx="2" fill={bronze} />
    </>
  ),
  laundry: (
    <>
      <rect x="7" y="3" width="34" height="42" rx="5" fill={cream} />
      <circle cx="24" cy="29" r="12" fill={grey} />
      <circle cx="24" cy="29" r="8" fill="#9fd8e0" />
      <path d="M17 29c4-4 9 4 14 0" fill="none" stroke={cream} strokeWidth="3" />
      <circle cx="14" cy="10" r="2.5" fill={teal} />
      <path d="M26 10h9" fill="none" stroke={ink} strokeWidth="3" />
    </>
  ),
  snacks: (
    <>
      <path d="M22 4a20 20 0 1 0 22 22c-6 1-10-2-9-8-6 1-10-3-8-8-4 0-6-2-5-6z" fill={gold} />
      <circle cx="15" cy="19" r="3.2" fill={brown} stroke="none" />
      <circle cx="26" cy="27" r="3.2" fill={brown} stroke="none" />
      <circle cx="15" cy="32" r="3.2" fill={brown} stroke="none" />
      <circle cx="30" cy="37" r="2.8" fill={brown} stroke="none" />
    </>
  ),
  general: (
    <>
      <path d="M5 7v16l20 20 18-18L23 5H7a2 2 0 0 0-2 2z" fill={teal} />
      <circle cx="14" cy="14" r="3.5" fill={cream} />
    </>
  ),
};

// Nudges for drawings whose shapes are not centred on the 48-unit canvas.
const offsets: Partial<Record<CategoryLogoName, [x: number, y: number]>> = {
  transport: [0, -2],
  dining: [-1, 1.5],
  entertainment: [0, -2.8],
  internet: [0, -1.6],
  bicycle: [0, -1.5],
  savings: [-1.5, 0.5],
  wallet: [-1, 0],
  fuel: [-1, -1],
  train: [0, -1],
  books: [-1.3, -0.5],
  grocery: [0, 1],
  charity: [-1.4, -3.2],
};

export function CategoryLogo({ name, className }: { name: CategoryLogoName; className?: string }) {
  const [x, y] = offsets[name] ?? [0, 0];
  return (
    <svg
      viewBox={`${-2 - x} ${-2 - y} 52 52`}
      className={cn("size-full", className)}
      data-logo={name}
      aria-hidden
    >
      <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
        {logos[name]}
      </g>
    </svg>
  );
}
