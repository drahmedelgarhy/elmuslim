/* ==========================================================================
   elmuslim.app — Bespoke 3D Companion Noor, Oasis Mosque & Vector Icon Suite
   ========================================================================== */

window.EL_ICONS = {
  logo: `<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M14 2.5L17.4 6.2H21.8V10.6L25.5 14L21.8 17.4V21.8H17.4L14 25.5L10.6 21.8H6.2V17.4L2.5 14L6.2 10.6V6.2H10.6L14 2.5Z"/>
    <path d="M15.4 9.5a4.6 4.6 0 1 0 0 9 3.6 3.6 0 1 1 0-9Z" fill="currentColor" stroke="none"/>
  </svg>`,

  // Bespoke 3D Glossy Companion Character: "Noor" — The Andalusian Luminous Lantern
  noorMascot: `<svg viewBox="0 0 110 120" width="60" height="66" class="lantern-float" aria-label="فانوس نور الرفيق المضيء">
    <defs>
      <radialGradient id="noorAura" cx="50%" cy="54%" r="48%">
        <stop offset="0%" stop-color="#FDE68A" stop-opacity="0.95"/>
        <stop offset="55%" stop-color="#F59E0B" stop-opacity="0.32"/>
        <stop offset="100%" stop-color="#F59E0B" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="noorBrass" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#FDE68A"/>
        <stop offset="45%" stop-color="#E5A229"/>
        <stop offset="100%" stop-color="#9A5B06"/>
      </linearGradient>
      <radialGradient id="noorGlass" cx="42%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#FFFBEB"/>
        <stop offset="52%" stop-color="#FCD34D"/>
        <stop offset="100%" stop-color="#EA8C15"/>
      </radialGradient>
    </defs>
    <!-- Soft outer luminous halo -->
    <circle cx="55" cy="64" r="50" fill="url(#noorAura)"/>
    <!-- Top hanging ring -->
    <circle cx="55" cy="12" r="6" fill="none" stroke="url(#noorBrass)" stroke-width="3.5"/>
    <!-- Dome cap -->
    <path d="M35 34 Q55 12 75 34 Z" fill="url(#noorBrass)"/>
    <rect x="31" y="32" width="48" height="8" rx="4" fill="url(#noorBrass)"/>
    <!-- Glowing 3D lantern glass body -->
    <path d="M34 40 L76 40 L82 78 Q82 90 70 92 L40 92 Q28 90 28 78 Z" fill="url(#noorGlass)" stroke="#B46909" stroke-width="2.5"/>
    <!-- Glossy specular highlight on glass -->
    <path d="M38 46 Q41 64 38 82" fill="none" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" opacity="0.58"/>
    <!-- Gentle joyful serene expression (respectful, friendly, iconic) -->
    <path d="M43 63 Q46.5 59 50 63" fill="none" stroke="#6E3B04" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M60 63 Q63.5 59 67 63" fill="none" stroke="#6E3B04" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M47 73 Q55 81 63 73" fill="none" stroke="#6E3B04" stroke-width="2.8" stroke-linecap="round"/>
    <!-- Rosy warm cheeks -->
    <circle cx="40" cy="70" r="3.6" fill="#F97316" opacity="0.35"/>
    <circle cx="70" cy="70" r="3.6" fill="#F97316" opacity="0.35"/>
    <!-- Brass base -->
    <rect x="32" y="90" width="46" height="9" rx="4.5" fill="url(#noorBrass)"/>
    <path d="M41 99 L69 99 L64 108 Q55 111 46 108 Z" fill="url(#noorBrass)"/>
    <!-- Tiny floating sparkles -->
    <circle cx="16" cy="44" r="2.8" fill="#FEF3C7" class="star-twinkle"/>
    <circle cx="94" cy="50" r="2.4" fill="#FEF3C7" class="star-twinkle" style="animation-delay:0.9s"/>
  </svg>`,

  // Dynamic 3D Oasis Mosque Scene builder (grows with user's Light Points!)
  buildOasisSVG(points) {
    const hasPalms = points >= 20;
    const hasLanterns = points >= 40;
    const hasGoldenDome = points >= 80;
    const hasMinaretGlow = points >= 120;
    return `<svg viewBox="0 0 420 190" style="width:100%;height:auto;display:block;" aria-label="واحة المسلم الثلاثية الأبعاد">
      <defs>
        <linearGradient id="domeGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="${hasGoldenDome ? '#FDE68A' : '#E2F5EE'}"/>
          <stop offset="100%" stop-color="${hasGoldenDome ? '#D98E1B' : '#9FD8C4'}"/>
        </linearGradient>
        <linearGradient id="wallGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="#FFFDF8"/>
          <stop offset="100%" stop-color="#EBDCC0"/>
        </linearGradient>
      </defs>
      <!-- Twinkling stars & crescent -->
      <path d="M52 24a12 12 0 1 0 0 21 9.5 9.5 0 1 1 0-21Z" fill="#FEF08A"/>
      <circle cx="98" cy="24" r="2.2" fill="#FEF08A" class="star-twinkle"/>
      <circle cx="332" cy="26" r="2.5" fill="#FEF08A" class="star-twinkle" style="animation-delay:0.7s"/>
      <circle cx="370" cy="48" r="2" fill="#FEF08A" class="star-twinkle" style="animation-delay:1.3s"/>
      <!-- Soft drifting clouds -->
      <g class="cloud-drift" opacity="0.22" fill="#FFFFFF">
        <ellipse cx="140" cy="42" rx="28" ry="10"/>
        <ellipse cx="158" cy="38" rx="18" ry="9"/>
        <ellipse cx="295" cy="46" rx="26" ry="9"/>
      </g>
      <!-- Rolling desert oasis hills -->
      <path d="M0 154 Q110 124 220 144 T420 138 L420 190 L0 190 Z" fill="#18A47B" opacity="0.5"/>
      <path d="M0 166 Q160 144 310 160 T420 156 L420 190 L0 190 Z" fill="#E8B968"/>

      <!-- Left & Right Oasis Palm Trees (bloom at 20+ points) -->
      <g opacity="${hasPalms ? 1 : 0.28}">
        <path d="M68 164 Q64 134 72 108" fill="none" stroke="#854D1E" stroke-width="7" stroke-linecap="round"/>
        <path d="M72 108 Q50 98 42 114 Q58 108 72 108Z" fill="#16A34A"/>
        <path d="M72 108 Q94 98 102 114 Q86 108 72 108Z" fill="#22C55E"/>
        <path d="M72 108 Q58 88 74 84 Q78 96 72 108Z" fill="#15803D"/>
        <path d="M352 164 Q356 134 348 108" fill="none" stroke="#854D1E" stroke-width="7" stroke-linecap="round"/>
        <path d="M348 108 Q326 98 318 114 Q334 108 348 108Z" fill="#22C55E"/>
        <path d="M348 108 Q370 98 378 114 Q362 108 348 108Z" fill="#16A34A"/>
        <path d="M348 108 Q362 88 346 84 Q342 96 348 108Z" fill="#15803D"/>
      </g>

      <!-- Left & Right Minarets -->
      <rect x="122" y="72" width="18" height="86" rx="4" fill="url(#wallGrad)" stroke="#CBB58E" stroke-width="1.5"/>
      <path d="M120 74 Q131 54 142 74 Z" fill="url(#domeGrad)"/>
      <circle cx="131" cy="52" r="4" fill="${hasMinaretGlow ? '#FCD34D' : '#CBD5E1'}"/>

      <rect x="280" y="72" width="18" height="86" rx="4" fill="url(#wallGrad)" stroke="#CBB58E" stroke-width="1.5"/>
      <path d="M278 74 Q289 54 300 74 Z" fill="url(#domeGrad)"/>
      <circle cx="289" cy="52" r="4" fill="${hasMinaretGlow ? '#FCD34D' : '#CBD5E1'}"/>

      <!-- Main Mosque Sanctuary & 3D Dome -->
      <path d="M164 102 Q210 34 256 102 Z" fill="url(#domeGrad)" stroke="#B77D1D" stroke-width="1.8"/>
      <line x1="210" y1="54" x2="210" y2="41" stroke="#FCD34D" stroke-width="2.5" stroke-linecap="round"/>
      <path d="M210 35a5.5 5.5 0 1 0 0 9 4.2 4.2 0 1 1 0-9Z" fill="#FDE68A"/>
      <rect x="144" y="100" width="132" height="60" rx="10" fill="url(#wallGrad)" stroke="#CBB58E" stroke-width="1.8"/>
      <!-- Warm Glowing Arched Doorway -->
      <path d="M194 160 V128 Q210 112 226 128 V160 Z" fill="#0A4E3C" stroke="#D98E1B" stroke-width="2"/>
      <path d="M160 144 V128 Q169 119 178 128 V144 Z" fill="${hasLanterns ? '#FCD34D' : '#0D5E49'}"/>
      <path d="M242 144 V128 Q251 119 260 128 V144 Z" fill="${hasLanterns ? '#FCD34D' : '#0D5E49'}"/>

      <!-- Glowing Oasis Courtyard Lanterns -->
      ${hasLanterns ? `
        <g class="lantern-float">
          <circle cx="102" cy="144" r="11" fill="#FCD34D" opacity="0.28"/>
          <rect x="97" y="137" width="10" height="14" rx="4" fill="#FDE68A" stroke="#B45309" stroke-width="1.5"/>
          <circle cx="318" cy="144" r="11" fill="#FCD34D" opacity="0.28"/>
          <rect x="313" y="137" width="10" height="14" rx="4" fill="#FDE68A" stroke="#B45309" stroke-width="1.5"/>
        </g>
      ` : ''}
    </svg>`;
  },

  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/><path d="M9.5 21v-6a2.5 2.5 0 0 1 5 0v6"/></svg>`,
  mushaf: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a2 2 0 0 1 2 2v16a2 2 0 0 0-2-2H4.5A2.5 2.5 0 0 1 2 16.5v-11Z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H14a2 2 0 0 0-2 2v16a2 2 0 0 1 2-2h5.5a2.5 2.5 0 0 0 2.5-2.5v-11Z"/></svg>`,
  beads: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5.5" r="2.3"/><circle cx="18" cy="9" r="2.3"/><circle cx="17.5" cy="16" r="2.3"/><circle cx="6.5" cy="16" r="2.3"/><circle cx="6" cy="9" r="2.3"/><path d="M12 18.5V22"/><circle cx="12" cy="17.5" r="2"/></svg>`,
  academy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10 12 5 2 10l10 5 10-5Z"/><path d="M6 12v5c0 1.8 2.7 3 6 3s6-1.2 6-3v-5"/><path d="M22 10v6"/></svg>`,
  library: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/><path d="M9 7h7"/><path d="M9 11h5"/></svg>`,
  reels: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2.5" width="16" height="19" rx="4"/><polygon points="10.2,9 15.8,12 10.2,15" fill="currentColor" stroke="none"/></svg>`,
  compass: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><polygon points="15.8,8.2 13.7,13.7 8.2,15.8 10.3,10.3"/></svg>`,
  adhan: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c-2.5 2.3-5 4.7-5 7.5V20h10v-9.5C17 7.7 14.5 5.3 12 3Z"/><path d="M4 20h16"/><path d="M10 20v-4a2 2 0 0 1 4 0v4"/><path d="M12 3V1.5"/></svg>`,
  palette: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><circle cx="9" cy="9.5" r="1.3" fill="currentColor"/><circle cx="14.5" cy="8.5" r="1.3" fill="currentColor"/><circle cx="16.5" cy="13.5" r="1.3" fill="currentColor"/><circle cx="9" cy="14.5" r="1.3" fill="currentColor"/></svg>`,
  flame: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.6 2.3c.4 3.2-2.2 5-3.4 6.6-1.4 1.8-1.9 3.6-1.2 5.6.5 1.4 1.7 2.5 3.2 2.8-1-.8-1.4-2.1-1-3.4.4-1.3 1.5-2.1 2.2-3.4.8 1.5 2.5 2.7 2.4 4.8-.1 1.7-1.2 3-2.6 3.7 3.7-.3 6.8-3.4 6.8-7.4 0-3.4-2.4-6.9-6.4-9.3Z"/></svg>`,
  heart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20.5s-7.5-4.7-9.2-9.2C1.6 8 4 4.5 7.5 4.5c2 0 3.6 1.1 4.5 2.6.9-1.5 2.5-2.6 4.5-2.6 3.5 0 5.9 3.5 4.7 6.8-1.7 4.5-9.2 9.2-9.2 9.2Z"/></svg>`,
  cloudRain: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M5 14.5A4.5 4.5 0 0 1 7.2 6a5.5 5.5 0 0 1 10.6 1.5A3.8 3.8 0 0 1 18.5 15H6.5"/><path d="M9 18v3M13 17v3M17 18v3"/></svg>`,
  feather: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M20.2 3.8a6 6 0 0 0-8.5 0L5 10.5V19h8.5l6.7-6.7a6 6 0 0 0 0-8.5Z"/><path d="M16 8 4 20"/><path d="M17.5 15H9"/></svg>`,
  users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M3 19.5c0-3 2.7-5 6-5s6 2 6 5"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14.5c2.2 0 4 1.4 4 3.8"/></svg>`,
  zap: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 4 14 11.5 14 10.5 22 20 10 12.5 10 13 2"/></svg>`,
  bookOpen: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H10a2 2 0 0 1 2 2v16a2 2 0 0 0-2-2H4.5A2.5 2.5 0 0 1 2 16.5v-11Z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H14a2 2 0 0 0-2 2v16a2 2 0 0 1 2-2h5.5a2.5 2.5 0 0 0 2.5-2.5v-11Z"/></svg>`,
  moon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a6.8 6.8 0 0 0 11 11Z"/></svg>`,
  sun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>`,
  smartphone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M10.5 18.5h3"/></svg>`,
  play: `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="7,5 19,12 7,19"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>`,
  eye: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.8"/></svg>`,
  eyeOff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 10.6a2.5 2.5 0 0 0 3.5 3.5"/><path d="M6.7 6.7C4.2 8.2 2 12 2 12s3.8 6.5 10 6.5c1.8 0 3.4-.5 4.8-1.2"/><path d="M14.5 5.8A9.8 9.8 0 0 1 22 12s-1.2 2.1-3.3 3.8"/></svg>`,
  repeat: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>`,
  mapPin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-5.7 7-11a7 7 0 1 0-14 0c0 5.3 7 11 7 11Z"/><circle cx="12" cy="10" r="2.4"/></svg>`,
  volume: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.8a9 9 0 0 1 0 12.4"/></svg>`,
  mic: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5 10.5a7 7 0 0 0 14 0"/><path d="M12 17.5V21"/><path d="M8.5 21h7"/></svg>`,
  pen: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4.5 1.5L5 15 16.5 3.5Z"/></svg>`,
  rotateCcw: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`,
  download: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M4 20h16"/></svg>`,
  share: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.3 10.8l7.4-4.5M8.3 13.2l7.4 4.5"/></svg>`,
  arrowLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/></svg>`,
  award: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8.5" r="5.5"/><path d="M8.5 13.5 7 21l5-2.6L17 21l-1.5-7.5"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5 4.5 5.8v5.5c0 4.8 3.2 8.8 7.5 10.2 4.3-1.4 7.5-5.4 7.5-10.2V5.8L12 2.5Z"/><polyline points="9 12 11 14 15.5 9.5"/></svg>`,
  star: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5l2.8 5.7 6.3.9-4.5 4.4 1.1 6.3L12 16.8l-5.7 3 1.1-6.3L2.9 9.1l6.3-.9L12 2.5Z"/></svg>`,
  close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
  sparkles: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3Z"/><path d="M19 15l.7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7L19 15Z"/></svg>`,
  chevronLeft: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>`,
  chevronRight: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>`,
  user: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c0-3.6 3.4-6 7.5-6s7.5 2.4 7.5 6"/></svg>`,
  cloudCheck: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 19h11a4 4 0 0 0 .9-7.9A5.8 5.8 0 0 0 7.1 9.4 4.2 4.2 0 0 0 6.5 19Z"/><polyline points="9.5 13.5 11.4 15.4 15 11.8"/></svg>`,
  mail: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>`,
  phone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v2.6a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 3.8 2 2 0 0 1 4.1 1.6h2.6a2 2 0 0 1 2 1.7c.1.9.3 1.8.7 2.7a2 2 0 0 1-.4 2.1L7.8 9.3a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2.5Z"/></svg>`,
  logout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
  google: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>`
};
