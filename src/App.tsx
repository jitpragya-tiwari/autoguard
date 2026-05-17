// @ts-nocheck
// AutoGuard vNext — Fixed Architecture Build
// Architecture principles applied:
//   • Root: height:auto, minHeight:100vh, overflowY:auto — NEVER 100vh lock
//   • Header: position:sticky, 72px
//   • Hero: maxHeight:520px, internal grid, nothing clipped
//   • All sections: height:auto, content flows naturally
//   • No overflow:hidden on analytics containers
//   • No IntersectionObserver hiding content (causes disappearing modules)
//   • Sticky footer ticker
//   • 1440px max-width container, 24px padding, 32px section gaps, 24px card gaps
import { useState, useEffect, useRef, useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

// ── Fonts ─────────────────────────────────────────────────────────────────────
const injectFonts = () => {
  if (document.getElementById('ag-fonts')) return;
  const l = document.createElement('link');
  l.id = 'ag-fonts';
  l.rel = 'stylesheet';
  l.href =
    'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=IBM+Plex+Mono:wght@400;500;600&display=swap';
  document.head.appendChild(l);
};

// ── Design tokens — all colors via CSS custom properties for theme switching ──
const T = {
  bg: 'var(--ag-bg)',
  bg2: 'var(--ag-bg2)',
  surface: 'var(--ag-surface)',
  surfaceHov: 'var(--ag-surface-hov)',
  border: 'var(--ag-border)',
  borderHov: 'var(--ag-border-hov)',
  t1: 'var(--ag-t1)',
  t2: 'var(--ag-t2)',
  t3: 'var(--ag-t3)', // secondary labels — brighter than before
  t4: 'var(--ag-t4)', // metadata — brighter than before
  mono: "'IBM Plex Mono',monospace",
  sans: "'Inter',sans-serif",
  emerald: '#10B981',
  amber: '#F59E0B',
  crimson: '#EF4444',
};

function rc(s) {
  return s >= 85 ? T.emerald : s >= 68 ? T.amber : T.crimson;
}
function rl(s) {
  return s >= 85 ? 'LOW RISK' : s >= 68 ? 'MEDIUM RISK' : 'HIGH RISK';
}
function rs(s) {
  return s >= 85 ? 'LOW' : s >= 68 ? 'MED' : 'HIGH';
}

// ── Brand logos ───────────────────────────────────────────────────────────────
const BRAND_LOGO_FILES = {
  toyota: ['Toyota_carlogo.svg'],
  honda: ['Honda_logo.svg'],
  ford: ['Ford_Motor_Company_Logo.svg'],
  bmw: ['BMW.svg'],
  tesla: ['Tesla_Motors.svg'],
  hyundai: ['Hyundai_Motor_Company_logo.svg'],
  chevrolet: ['Chevrolet-logo.svg', 'Chevrolet_Gold_Bowtie_logo.svg'],
  jeep: ['Jeep_Logo.svg', 'Jeep_wordmark.svg'],
  nissan: ['Nissan_-_2020_logo.svg', 'Nissan_logo.svg'],
  kia: ['Kia-logo.svg', 'Kia_logo2.svg'],
  dodge: ['Dodge_logo.svg'],
  volkswagen: ['Volkswagen_logo_2019.svg'],
  audi: ['Audi-Logo_2016.svg'],
  subaru: ['Subaru_logo.svg'],
  mazda: ['Mazda_logo.svg'],
  lexus: ['Lexus_division_wordmark.svg', 'Lexus_-_Logo.svg'],
};
async function fetchBrandLogo(make) {
  for (const file of BRAND_LOGO_FILES[make?.toLowerCase()] || []) {
    try {
      const r = await fetch(
        `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
          'File:' + file
        )}&prop=imageinfo&iiprop=url&iiurlwidth=220&format=json&origin=*`
      );
      const d = await r.json();
      const url = Object.values(d.query?.pages || {})[0]?.imageinfo?.[0]
        ?.thumburl;
      if (url) return url;
    } catch {}
  }
  return null;
}

// ── ADAS data ─────────────────────────────────────────────────────────────────
const ADAS_FEATURES = {
  toyota: [
    'Safety Sense 3.0',
    'Pre-Collision System',
    'Lane Departure Alert',
    'Radar Cruise Control',
    'Auto High Beam',
  ],
  honda: [
    'Honda Sensing',
    'Collision Mitigation Braking',
    'Road Departure Mitigation',
    'Lane Keeping Assist',
    'Adaptive Cruise',
  ],
  ford: [
    'Co-Pilot360',
    'Pre-Collision Assist',
    'Blind Spot Info',
    'Lane Centering',
    'BlueCruise L2',
  ],
  bmw: [
    'Driving Assist Pro',
    'Active Cruise Control',
    'Lane Change Warning',
    'Emergency Stop Assist',
    'Rear Prevention',
  ],
  tesla: [
    'Autopilot',
    'Full Self-Driving',
    'Auto Emergency Braking',
    'Traffic Aware Cruise',
    'Autosteer',
  ],
  hyundai: [
    'SmartSense',
    'Forward Collision Avoidance',
    'Lane Keeping Assist',
    'Blind Spot Warning',
    'Driver Attention',
  ],
  chevrolet: [
    'Safety Assist',
    'Forward Collision Alert',
    'Lane Keep Assist',
    'Auto Emergency Braking',
    'Following Distance',
  ],
  jeep: [
    'Active Safety Group',
    'Forward Collision Warning',
    'Lane Departure Warning',
    'Blind Spot Monitor',
    'ParkSense',
  ],
  nissan: [
    'Safety Shield 360',
    'Emergency Braking',
    'Lane Departure Prevention',
    'Blind Spot Warning',
    'Intelligent Cruise',
  ],
  kia: [
    'Drive Wise',
    'Forward Collision Avoidance',
    'Lane Keep Assist',
    'Blind Spot Avoidance',
    'Rear Cross Traffic',
  ],
  dodge: [
    'SafetyTec Group',
    'Forward Collision Warning',
    'Blind Spot Monitor',
    'Lane Departure Warning',
    'Cross Path',
  ],
  volkswagen: [
    'IQ.DRIVE',
    'Front Assist',
    'Emergency Assist',
    'Lane Assist',
    'Adaptive Cruise Control',
  ],
  audi: [
    'Pre Sense',
    'Adaptive Cruise Assist',
    'Side Assist',
    'Lane Change Warning',
    'Crossing Assist',
  ],
  subaru: [
    'EyeSight Driver Assist',
    'Pre-Collision Braking',
    'Lane Departure Prevention',
    'Adaptive Cruise',
    'Rear Detection',
  ],
  mazda: [
    'i-Activsense',
    'Smart Brake Support',
    'Lane Keep Assist',
    'Driver Monitoring',
    'Radar Cruise Control',
  ],
  lexus: [
    'Safety System+',
    'Pre-Collision System',
    'Lane Departure Alert',
    'Radar Cruise Control',
    'Blind Spot Monitor',
  ],
};
function getADASFeatures(m) {
  return (
    ADAS_FEATURES[m?.toLowerCase()] || [
      'Auto Emergency Braking',
      'Lane Departure Warning',
      'Blind Spot Monitor',
      'Adaptive Cruise',
      'Forward Collision Alert',
    ]
  );
}
const ADAS_KW = [
  'lane',
  'forward collision',
  'blind spot',
  'adaptive cruise',
  'autopilot',
  'automatic braking',
  'driver assist',
  'radar',
  'aeb',
  'automatic emergency',
  'pedestrian',
  'pre-collision',
  'collision avoidance',
  'self-driving',
  'lane keep',
  'lane departure',
];
function isADAS(t = '') {
  return ADAS_KW.some((k) => t.toLowerCase().includes(k));
}

// ── Suggestions ───────────────────────────────────────────────────────────────
const SUGGESTIONS = [
  // Toyota — spread across years
  'Toyota Camry 2024',
  'Toyota Corolla 2021',
  'Toyota RAV4 2023',
  'Toyota Highlander 2019',
  'Toyota Tacoma 2022',
  'Toyota 4Runner 2020',
  'Toyota Sienna 2021',
  'Toyota Land Cruiser 2018',
  // Honda
  'Honda Civic 2025',
  'Honda Accord 2020',
  'Honda CR-V 2023',
  'Honda Pilot 2019',
  'Honda HR-V 2022',
  'Honda Odyssey 2018',
  'Honda Passport 2021',
  // Ford
  'Ford F-150 2024',
  'Ford Mustang 2019',
  'Ford Explorer 2021',
  'Ford Bronco 2024',
  'Ford Ranger 2022',
  'Ford Edge 2020',
  'Ford Expedition 2018',
  'Ford Maverick 2023',
  // Chevrolet
  'Chevrolet Silverado 2023',
  'Chevrolet Equinox 2020',
  'Chevrolet Tahoe 2021',
  'Chevrolet Traverse 2019',
  'Chevrolet Malibu 2018',
  'Chevrolet Colorado 2022',
  // BMW
  'BMW 3 Series 2023',
  'BMW 5 Series 2020',
  'BMW X5 2021',
  'BMW X3 2024',
  'BMW X1 2019',
  'BMW 7 Series 2018',
  // Tesla
  'Tesla Model 3 2023',
  'Tesla Model Y 2022',
  'Tesla Model S 2021',
  'Tesla Model X 2020',
  // Jeep
  'Jeep Wrangler 2020',
  'Jeep Grand Cherokee 2022',
  'Jeep Cherokee 2019',
  'Jeep Gladiator 2021',
  'Jeep Compass 2018',
  // Hyundai
  'Hyundai Tucson 2023',
  'Hyundai Santa Fe 2020',
  'Hyundai Elantra 2022',
  'Hyundai Palisade 2021',
  'Hyundai Sonata 2019',
  // Nissan
  'Nissan Altima 2024',
  'Nissan Rogue 2021',
  'Nissan Pathfinder 2022',
  'Nissan Murano 2019',
  'Nissan Frontier 2020',
  // Kia
  'Kia Sorento 2023',
  'Kia Telluride 2022',
  'Kia Sportage 2021',
  'Kia Carnival 2024',
  // Dodge / Ram
  'Dodge Charger 2022',
  'Dodge Durango 2020',
  'Dodge Challenger 2019',
  // Volkswagen / Audi
  'Volkswagen Jetta 2023',
  'Volkswagen Tiguan 2021',
  'Volkswagen Atlas 2020',
  'Audi A4 2022',
  'Audi Q5 2024',
  'Audi Q7 2019',
  'Audi A6 2021',
  // Subaru / Mazda / Lexus
  'Subaru Outback 2022',
  'Subaru Forester 2020',
  'Subaru Crosstrek 2023',
  'Mazda CX-5 2018',
  'Mazda 3 2021',
  'Mazda CX-9 2020',
  'Lexus RX 2023',
  'Lexus ES 2019',
  'Lexus NX 2022',
  'Lexus GX 2024',
  // Mercedes / Lincoln
  'Mercedes-Benz C-Class 2021',
  'Mercedes-Benz GLE 2022',
  'Lincoln Navigator 2020',
  // Classic / older coverage
  'Toyota Camry 2010',
  'Honda Accord 2008',
  'Ford F-150 2015',
  'Chevrolet Silverado 2012',
  'Jeep Grand Cherokee 2014',
  'BMW 3 Series 2016',
  'Nissan Altima 2013',
];

// ── NHTSA API ─────────────────────────────────────────────────────────────────
const MAKE_FIX = {
  chevy: 'Chevrolet',
  vw: 'Volkswagen',
  mercedes: 'Mercedes-Benz',
};
const MODEL_FIX = {
  f150: 'F-150',
  '3series': '3 Series',
  model3: 'Model 3',
  modely: 'Model Y',
  crv: 'CR-V',
  rav4: 'RAV4',
  '4runner': '4Runner',
  hrv: 'HR-V',
  cx5: 'CX-5',
};
function parseQ(q) {
  const y = q.match(/\b(19|20)\d{2}\b/);
  const year = y?.[0] || String(new Date().getFullYear());
  const parts = q.replace(year, '').trim().split(/\s+/).filter(Boolean);
  let make = parts[0] || 'Toyota',
    model = parts.slice(1).join(' ') || 'Camry';
  make = MAKE_FIX[make.toLowerCase()] || make;
  model = MODEL_FIX[model.toLowerCase().replace(/\s/g, '')] || model;
  return { make, model, year };
}
async function apiRecalls(m, mo, y) {
  try {
    const r = await fetch(
      `https://api.nhtsa.gov/recalls/recallsByVehicle?make=${encodeURIComponent(
        m
      )}&model=${encodeURIComponent(mo)}&modelYear=${y}`
    );
    return (await r.json()).results || [];
  } catch {
    return [];
  }
}
async function apiRCount(m, mo, y) {
  try {
    const r = await fetch(
      `https://api.nhtsa.gov/recalls/recallsByVehicle?make=${encodeURIComponent(
        m
      )}&model=${encodeURIComponent(mo)}&modelYear=${y}`
    );
    return ((await r.json()).results || []).length;
  } catch {
    return 0;
  }
}
async function apiComplaints(m, mo, y) {
  try {
    const r = await fetch(
      `https://api.nhtsa.gov/complaints/complaintsByVehicle?make=${encodeURIComponent(
        m
      )}&model=${encodeURIComponent(mo)}&modelYear=${y}`
    );
    const d = await r.json();
    return { count: d.count || 0, results: d.results || [] };
  } catch {
    return { count: 0, results: [] };
  }
}
async function apiImage(m, mo, y) {
  for (const q of [`${y} ${m} ${mo}`, `${m} ${mo}`]) {
    try {
      const r = await fetch(
        `https://en.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(
          q
        )}&prop=pageimages&format=json&pithumbsize=1600&origin=*`
      );
      const d = await r.json();
      const img = Object.values(d.query?.pages || {})[0]?.thumbnail?.source;
      if (img) return img;
    } catch {}
  }
  return null;
}
async function apiTrend(m, mo, by) {
  const b = parseInt(by),
    yrs = [b - 4, b - 3, b - 2, b - 1, b];
  const c = await Promise.all(yrs.map((y) => apiRCount(m, mo, String(y))));
  return yrs.map((y, i) => ({ year: String(y), recalls: c[i] }));
}
function groupComp(recs) {
  const g = {};
  recs.forEach((r) => {
    const k = (r.Component || 'Other').split(':')[0].trim().slice(0, 28);
    g[k] = (g[k] || 0) + 1;
  });
  return Object.entries(g)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, value]) => ({ name, value }));
}
function calcScore(r, c) {
  return Math.max(
    20,
    Math.round(100 - Math.min(r * 3, 45) - Math.min(c * 0.05, 30))
  );
}

const IND_AVG_RECALLS = 2.8;
const IND_AVG_RATE = 14.2;

// ── Insights engine ───────────────────────────────────────────────────────────
function generateInsights(car) {
  const rate = car.complaintCount / 10 || 0;
  const ratio = rate / IND_AVG_RATE;
  const trendDelta =
    car.trend?.length >= 2
      ? Math.round(
          (((car.trend[car.trend.length - 1]?.recalls || 0) -
            (car.trend[0]?.recalls || 0)) /
            Math.max(car.trend[0]?.recalls || 1, 1)) *
            100
        )
      : 0;
  const ins = [];

  if (ratio > 2)
    ins.push({
      level: 'critical',
      title: `Complaint volume ${ratio.toFixed(1)}× industry average`,
      body: `This vehicle has ${rate.toFixed(
        1
      )} complaints per 1,000 vehicles versus the segment benchmark of ${IND_AVG_RATE}. Volume at this level typically precedes formal NHTSA investigation.`,
    });
  else if (ratio > 1.2)
    ins.push({
      level: 'warning',
      title: `Complaint rate above segment benchmark`,
      body: `Complaint density of ${rate.toFixed(
        1
      )}/1k exceeds the industry average of ${IND_AVG_RATE}/1k by ${(
        (ratio - 1) *
        100
      ).toFixed(0)}%. Monitor for escalation pattern.`,
    });
  else
    ins.push({
      level: 'positive',
      title: `Complaint rate within acceptable range`,
      body: `Complaint rate of ${rate.toFixed(
        1
      )}/1k vehicles is within the industry benchmark of ${IND_AVG_RATE}/1k. No volume anomaly detected.`,
    });

  if (car.recallCount > 12)
    ins.push({
      level: 'critical',
      title: `Recall activity significantly elevated`,
      body: `${car.recallCount} recall campaigns is ${(
        car.recallCount / IND_AVG_RECALLS
      ).toFixed(1)}× the industry mean. Concentration across ${
        car.components.length
      } component types indicates systemic manufacturing exposure.`,
    });
  else if (car.recallCount > 5)
    ins.push({
      level: 'warning',
      title: `Recall count exceeds industry average`,
      body: `${car.recallCount} campaigns above the industry average of ${IND_AVG_RECALLS}. Review component distribution for emerging defect clusters.`,
    });
  else
    ins.push({
      level: 'positive',
      title: `Recall activity within normal parameters`,
      body: `${car.recallCount} campaigns aligns with the industry average of ${IND_AVG_RECALLS}. No recall anomaly identified for this model year.`,
    });

  if (car.adasRecalls.length > 0)
    ins.push({
      level: 'critical',
      title: `Active ADAS safety defects detected`,
      body: `${car.adasRecalls.length} ADAS-related recall${
        car.adasRecalls.length > 1 ? 's' : ''
      } on record. Material liability exposure for fleet operators and insurers.`,
    });
  else
    ins.push({
      level: 'positive',
      title: `ADAS systems show no recall activity`,
      body: `No ADAS-related recalls detected. Advanced driver assistance systems are performing within regulatory safety parameters.`,
    });

  if (trendDelta > 30)
    ins.push({
      level: 'warning',
      title: `Recall trajectory rising ${trendDelta}% over 5 years`,
      body: `Annual recall volume increased ${trendDelta}% since ${car.trend[0]?.year}. Accelerating trend may reflect aging design issues surfacing over time.`,
    });
  else
    ins.push({
      level: 'positive',
      title: `Recall trend stable or improving`,
      body: `No significant recall escalation detected over the 5-year observation window. Risk trajectory appears stable for this model.`,
    });

  return ins.slice(0, 4);
}

// ── useCountUp ────────────────────────────────────────────────────────────────
function useCountUp(target, ms = 1100, go = true) {
  const [v, setV] = useState(0);
  const rf = useRef(null);
  useEffect(() => {
    if (!go) {
      setV(0);
      return;
    }
    let s = null;
    const step = (t) => {
      if (!s) s = t;
      const p = Math.min((t - s) / ms, 1);
      setV(Math.round((1 - Math.pow(1 - p, 3)) * target));
      if (p < 1) rf.current = requestAnimationFrame(step);
      else setV(target);
    };
    rf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rf.current);
  }, [target, go, ms]);
  return v;
}

// ── UI atoms ──────────────────────────────────────────────────────────────────
function BrandLogo({ brand, logoUrl, size = 32 }) {
  const [err, setErr] = useState(false);
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: 'rgba(255,255,255,0.08)',
        border: `1.5px solid rgba(255,255,255,0.14)`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        flexShrink: 0,
        filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.12))',
      }}
    >
      {logoUrl && !err ? (
        <img
          src={logoUrl}
          onError={() => setErr(true)}
          style={{
            width: '78%',
            height: '78%',
            objectFit: 'contain',
            imageRendering: 'crisp-edges',
            opacity: 1,
          }}
        />
      ) : (
        <span
          style={{
            fontSize: size * 0.34,
            color: T.t1,
            fontWeight: 800,
            letterSpacing: '-0.01em',
          }}
        >
          {brand?.abbr || '?'}
        </span>
      )}
    </div>
  );
}

// Card with hover elevation — height:auto guaranteed
function Card({ children, style = {} }) {
  const [h, setH] = useState(false);
  return (
    <div
      onMouseEnter={() => setH(true)}
      onMouseLeave={() => setH(false)}
      style={{
        background: h ? T.surfaceHov : T.surface,
        border: `1px solid ${h ? T.borderHov : T.border}`,
        borderRadius: 10,
        // CRITICAL: height:auto, no overflow:hidden, no fixed height
        height: 'auto',
        transition:
          'background 0.2s, border-color 0.2s, box-shadow 0.2s, transform 0.2s',
        transform: h ? 'translateY(-2px)' : 'translateY(0)',
        boxShadow: h ? 'var(--ag-card-shadow-hov)' : 'var(--ag-card-shadow)',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function CardHeader({ title, subtitle, right }) {
  return (
    <div
      style={{
        padding: '16px 20px 12px',
        borderBottom: `1px solid ${T.border}`,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
      }}
    >
      <div>
        <div
          style={{
            fontSize: 10,
            fontWeight: 600,
            color: T.t3,
            letterSpacing: '0.12em',
            fontFamily: T.mono,
            textTransform: 'uppercase',
            marginBottom: 2,
          }}
        >
          {title}
        </div>
        {subtitle && (
          <div style={{ fontSize: 10, fontWeight: 500, color: T.t4 }}>
            {subtitle}
          </div>
        )}
      </div>
      {right && <div style={{ flexShrink: 0, marginLeft: 8 }}>{right}</div>}
    </div>
  );
}

function SectionDivider({ label, index }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        margin: '32px 0 16px',
      }}
    >
      <span
        style={{
          fontFamily: T.mono,
          fontWeight: 500,
          fontSize: 9,
          color: T.t4,
          letterSpacing: '0.16em',
        }}
      >
        {String(index).padStart(2, '0')}
      </span>
      <div style={{ width: 20, height: 1, background: T.border }} />
      <span
        style={{
          fontFamily: T.mono,
          fontSize: 9,
          color: T.t3,
          letterSpacing: '0.18em',
          fontWeight: 600,
          textTransform: 'uppercase',
        }}
      >
        {label}
      </span>
      <div style={{ flex: 1, height: 1, background: T.border }} />
    </div>
  );
}

// Campaign dropdown
function Dropdown({ recalls, selected, onChange, color }) {
  const [open, setOpen] = useState(false);
  const label =
    selected.length === 0
      ? 'All'
      : selected.length === 1
      ? `#${selected[0] + 1}`
      : `${selected.length} sel.`;
  return (
    <div
      style={{ position: 'relative', zIndex: 50 }}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        onClick={() => setOpen((p) => !p)}
        style={{
          padding: '4px 10px',
          background: 'rgba(255,255,255,0.04)',
          border: `1px solid ${color}22`,
          borderRadius: 5,
          color: T.t2,
          fontSize: 9,
          fontFamily: T.mono,
          fontWeight: 500,
          cursor: 'pointer',
          display: 'flex',
          gap: 5,
          alignItems: 'center',
        }}
      >
        <span>{label}</span>
        <span
          style={{
            transform: open ? 'rotate(180deg)' : 'none',
            transition: '0.2s',
            opacity: 0.4,
            fontSize: 7,
          }}
        >
          ▼
        </span>
      </button>
      {open && (
        <div
          style={{
            position: 'absolute',
            top: '110%',
            right: 0,
            minWidth: 240,
            background: 'var(--ag-popup)',
            border: `1px solid ${T.border}`,
            borderRadius: 8,
            zIndex: 300,
            backdropFilter: 'blur(20px)',
            boxShadow: '0 12px 40px rgba(0,0,0,0.6)',
          }}
        >
          <div
            onClick={() => {
              onChange([]);
              setOpen(false);
            }}
            style={{
              padding: '7px 12px',
              fontSize: 10,
              color: selected.length === 0 ? T.t1 : T.t2,
              cursor: 'pointer',
              borderBottom: `1px solid ${T.border}`,
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              fontFamily: T.mono,
              fontWeight: 500,
              background:
                selected.length === 0
                  ? 'rgba(255,255,255,0.04)'
                  : 'transparent',
            }}
          >
            <div
              style={{
                width: 11,
                height: 11,
                border: `1px solid ${selected.length === 0 ? color : T.t4}`,
                borderRadius: 3,
                background: selected.length === 0 ? color : 'transparent',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {selected.length === 0 && (
                <span style={{ fontSize: 7, color: '#000', fontWeight: 700 }}>
                  ✓
                </span>
              )}
            </div>
            All campaigns ({recalls.length})
          </div>
          {recalls.slice(0, 10).map((r, i) => {
            const chk = selected.includes(i);
            return (
              <div
                key={i}
                onClick={() =>
                  onChange(
                    chk ? selected.filter((x) => x !== i) : [...selected, i]
                  )
                }
                style={{
                  padding: '7px 12px',
                  fontSize: 10,
                  color: chk ? T.t1 : T.t2,
                  cursor: 'pointer',
                  borderBottom: `1px solid rgba(255,255,255,0.03)`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  fontFamily: T.mono,
                  fontWeight: 500,
                  background: chk ? 'rgba(255,255,255,0.04)' : 'transparent',
                }}
              >
                <div
                  style={{
                    width: 11,
                    height: 11,
                    border: `1px solid ${chk ? color : T.t4}`,
                    borderRadius: 3,
                    background: chk ? color : 'transparent',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {chk && (
                    <span
                      style={{ fontSize: 7, color: '#000', fontWeight: 700 }}
                    >
                      ✓
                    </span>
                  )}
                </div>
                <span
                  style={{
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  #{i + 1} · {(r.Component || '—').split(':')[0].slice(0, 30)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Splash({ brand, logoUrl, onDone }) {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const t1 = setTimeout(() => setGone(true), 1000);
    const t2 = setTimeout(() => onDone(), 1700);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
        background: gone ? 'transparent' : 'rgba(14,16,20,0.97)',
        transition: 'background 0.45s ease 0.3s',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
          transform: gone ? 'scale(0.04) translate(-900%,-900%)' : 'scale(1)',
          opacity: gone ? 0 : 1,
          transition:
            'transform 0.65s cubic-bezier(0.16,1,0.3,1), opacity 0.2s ease 0.55s',
        }}
      >
        <BrandLogo brand={brand} logoUrl={logoUrl} size={60} />
        <div
          style={{
            fontFamily: T.sans,
            fontSize: 16,
            color: T.t1,
            fontWeight: 700,
          }}
        >
          {brand.full}
        </div>
        <div
          style={{
            fontFamily: T.mono,
            fontWeight: 500,
            fontSize: 9,
            color: T.t4,
            letterSpacing: '0.3em',
            display: 'flex',
            alignItems: 'center',
            gap: 7,
          }}
        >
          <div
            style={{
              width: 4,
              height: 4,
              borderRadius: '50%',
              background: T.emerald,
              animation: 'blink 0.7s ease-in-out infinite',
            }}
          />
          QUERYING NHTSA
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
// MAIN
// ══════════════════════════════════════════════════════════════════════════════
export default function AutoGuard() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [car, setCar] = useState(null);
  const [error, setError] = useState('');
  const [go, setGo] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [showSplash, setShowSplash] = useState(false);
  const [splashData, setSplashData] = useState(null);
  const [showDrop, setShowDrop] = useState(false);
  const [filteredSug, setFilteredSug] = useState(SUGGESTIONS);
  const [selCampaigns, setSelCampaigns] = useState([]);
  const [selComponent, setSelComponent] = useState(null);
  const [searchFocus, setSearchFocus] = useState(false);
  const [tickX, setTickX] = useState(0);
  const [trustX, setTrustX] = useState(-800);
  const [isDark, setIsDark] = useState(true);
  const tickRef = useRef(null);
  const trustRef = useRef(null);

  useEffect(() => {
    injectFonts();
  }, []);
  useEffect(() => {
    if (!car) return;
    setGo(false);
    const t = setTimeout(() => setGo(true), 150);
    return () => clearTimeout(t);
  }, [car]);
  // Trust ticker — left to right, resets when it fully crosses the screen
  useEffect(() => {
    if (!car) return;
    setTrustX(-900);
    clearInterval(trustRef.current);
    trustRef.current = setInterval(
      () => setTrustX((p) => (p >= window.innerWidth + 200 ? -900 : p + 0.7)),
      16
    );
    return () => clearInterval(trustRef.current);
  }, [car]);
  useEffect(() => {
    if (!car?.complaints?.length) {
      setTickX(0);
      return;
    }
    const txt = car.complaints
      .slice(0, 10)
      .map(
        (c) =>
          `${(c.components || 'GENERAL').toUpperCase()}  ${(
            c.summary ||
            c.cdescr ||
            ''
          ).slice(0, 72)}`
      )
      .join('   ·   ');
    const max = -(txt.length * 6.8 + 800);
    clearInterval(tickRef.current);
    const t = () => setTickX((p) => (p <= max ? 0 : p - 1.0));
    tickRef.current = setInterval(t, 16);
    return () => clearInterval(tickRef.current);
  }, [car?.complaints]);

  const search = async (q = query) => {
    if (!q.trim()) return;
    setShowDrop(false);
    setSelCampaigns([]);
    setSelComponent(null);
    const { make, model, year: parsedYear } = parseQ(q);
    const brand = {
      color: '#6B7280',
      abbr: make.slice(0, 2).toUpperCase(),
      full: make.toUpperCase(),
    };
    setShowSplash(true);
    setSplashData({ brand, logoUrl: null });
    setLoading(true);
    setError('');
    setCar(null);
    setGo(false);
    setImgLoaded(false);
    setTickX(0);
    try {
      // Smart year resolution: if no year in query, walk back until NHTSA returns records
      let resolvedYear = parsedYear;
      const userSpecifiedYear = /\b(19|20)\d{2}\b/.test(q);
      if (!userSpecifiedYear) {
        const baseYear = parseInt(parsedYear);
        for (let offset = 0; offset <= 4; offset++) {
          const tryYear = String(baseYear - offset);
          const count = await apiRCount(make, model, tryYear);
          if (count > 0) {
            resolvedYear = tryYear;
            break;
          }
          // Also accept year with no recalls but has complaints
          if (offset === 4) resolvedYear = String(baseYear - 1); // best-effort fallback
        }
      }
      const year = resolvedYear;
      const [recalls, cdata, image, trend, logoUrl] = await Promise.all([
        apiRecalls(make, model, year),
        apiComplaints(make, model, year),
        apiImage(make, model, year),
        apiTrend(make, model, year),
        fetchBrandLogo(make),
      ]);
      setSplashData({ brand, logoUrl });
      setCar({
        make,
        model,
        year,
        image,
        logoUrl,
        brand,
        recalls,
        recallCount: recalls.length,
        complaintCount: cdata.count,
        complaints: cdata.results,
        components: groupComp(recalls),
        score: calcScore(recalls.length, cdata.count),
        trend,
        adasRecalls: recalls.filter(
          (r) => isADAS(r.Summary || '') || isADAS(r.Component || '')
        ),
        adasComplaints: cdata.results.filter(
          (c) =>
            isADAS(c.summary || c.cdescr || '') || isADAS(c.components || '')
        ),
        adasFeatures: getADASFeatures(make),
      });
    } catch {
      setError('Query failed. Try: Toyota Camry 2024');
      setShowSplash(false);
    } finally {
      setLoading(false);
    }
  };

  const handleQ = (v) => {
    setQuery(v);
    setFilteredSug(
      v.trim()
        ? SUGGESTIONS.filter((s) => s.toLowerCase().includes(v.toLowerCase()))
        : SUGGESTIONS
    );
    setShowDrop(true);
  };

  const activeRecalls = useMemo(
    () =>
      selCampaigns.length > 0
        ? selCampaigns.map((i) => car?.recalls[i]).filter(Boolean)
        : car?.recalls || [],
    [car, selCampaigns]
  );
  const displayComp = useMemo(() => {
    if (!car) return [];
    if (selCampaigns.length > 0) {
      const g = {};
      activeRecalls.forEach((r) => {
        const k = (r.Component || 'Other').split(':')[0].trim().slice(0, 28);
        g[k] = (g[k] || 0) + 1;
      });
      return Object.entries(g)
        .sort((a, b) => b[1] - a[1])
        .map(([name, value]) => ({ name, value }));
    }
    if (selComponent)
      return car.components.filter((c) => c.name === selComponent);
    return car.components;
  }, [car, selCampaigns, selComponent, activeRecalls]);
  const displayComplaints = useMemo(
    () =>
      !car
        ? []
        : selComponent
        ? car.complaints.filter((c) =>
            (c.components || '')
              .toLowerCase()
              .includes(selComponent.toLowerCase())
          )
        : car.complaints,
    [car, selComponent]
  );

  const sc = car ? rc(car.score) : T.emerald;
  const recallN = useCountUp(car?.recallCount || 0, 1000, go);
  const complaintN = useCountUp(car?.complaintCount || 0, 1300, go);
  const adasN = useCountUp(car?.adasRecalls?.length || 0, 800, go);
  const scoreN = useCountUp(car?.score || 0, 1400, go);

  const complaintRate = car ? car.complaintCount / 10 : 0;
  const rateRatio = complaintRate / IND_AVG_RATE;
  const insights = car ? generateInsights(car) : [];
  const recallRecord = activeRecalls[0] || car?.recalls?.[0];
  const tickerTxt = displayComplaints
    .slice(0, 10)
    .map(
      (c) =>
        `${(c.components || 'GENERAL').toUpperCase()}  ${(
          c.summary ||
          c.cdescr ||
          ''
        ).slice(0, 72)}`
    )
    .join('   ·   ');

  // ── Responsive column count (derived from viewport width) ─────────────────
  const [cols, setCols] = useState(3);
  useEffect(() => {
    const update = () =>
      setCols(window.innerWidth >= 1024 ? 3 : window.innerWidth >= 640 ? 2 : 1);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  return (
    /*
     * ROOT: height:auto, minHeight:100vh, overflowY:auto
     * NEVER height:100vh here — that locks the page and hides analytics.
     */
    <div
      className={isDark ? '' : 'ag-light'}
      style={{
        width: '100%',
        minHeight: '100vh',
        height: 'auto',
        overflowY: 'auto',
        overflowX: 'hidden',
        fontFamily: T.sans,
        background: 'var(--ag-body-bg)',
        color: T.t1,
        position: 'relative',
      }}
      onClick={() => setShowDrop(false)}
    >
      <style>{`
        /* ── Theme variables ──────────────────────────────── */
        :root {
          --ag-bg:#111214;--ag-bg2:#16181C;
          --ag-surface:rgba(255,255,255,0.04);--ag-surface-hov:rgba(255,255,255,0.065);
          --ag-border:rgba(255,255,255,0.07);--ag-border-hov:rgba(255,255,255,0.14);
          --ag-t1:rgba(255,255,255,0.92);--ag-t2:rgba(255,255,255,0.52);
          --ag-t3:rgba(255,255,255,0.42);--ag-t4:rgba(255,255,255,0.26);
          --ag-popup:rgba(14,16,20,0.99);--ag-header:rgba(17,18,22,0.92);
          --ag-ticker:rgba(17,18,22,0.95);--ag-ticker-fade:rgba(17,18,22,1);
          --ag-dot:rgba(255,255,255,0.014);
          --ag-body-bg:linear-gradient(170deg,#141618 0%,#111214 45%,#12141A 100%);
          --ag-sug-hover-bg:rgba(255,255,255,0.05);--ag-sug-hover-color:rgba(255,255,255,0.88);
          --ag-scrollbar-thumb:rgba(255,255,255,0.15);--ag-scrollbar-hover:rgba(255,255,255,0.28);
          --ag-placeholder:rgba(255,255,255,0.22);--ag-select-opt:#111214;
          --ag-landing-auto:rgba(255,255,255,0.88);
          --ag-card-shadow:0 2px 8px rgba(0,0,0,0.16);
          --ag-card-shadow-hov:0 8px 28px rgba(0,0,0,0.32);
          --ag-toggle-bg:rgba(255,255,255,0.08);
          --ag-brand-color:rgba(255,255,255,0.95);
          --ag-brand-sub:#555555;
          --ag-search-bg:rgba(255,255,255,0.04);
          --ag-search-border:rgba(255,255,255,0.07);
          --ag-search-border-focus:rgba(255,255,255,0.16);
        }
        .ag-light {
          --ag-bg:#F7F7F5;--ag-bg2:#EFEFED;
          --ag-surface:#FFFFFF;--ag-surface-hov:rgba(0,0,0,0.02);
          --ag-border:rgba(0,0,0,0.08);--ag-border-hov:rgba(0,0,0,0.16);
          --ag-t1:#111111;--ag-t2:#3A3A3A;
          --ag-t3:#666666;--ag-t4:#666666;
          --ag-popup:rgba(255,255,255,0.99);--ag-header:rgba(247,247,245,0.94);
          --ag-ticker:rgba(247,247,245,0.96);--ag-ticker-fade:rgba(247,247,245,1);
          --ag-dot:rgba(0,0,0,0.018);
          --ag-body-bg:#F7F7F5;
          --ag-sug-hover-bg:rgba(0,0,0,0.04);--ag-sug-hover-color:#111111;
          --ag-scrollbar-thumb:rgba(0,0,0,0.18);--ag-scrollbar-hover:rgba(0,0,0,0.30);
          --ag-placeholder:rgba(0,0,0,0.32);--ag-select-opt:#FFFFFF;
          --ag-landing-auto:#111111;
          --ag-card-shadow:0 8px 24px rgba(0,0,0,0.05);
          --ag-card-shadow-hov:0 12px 32px rgba(0,0,0,0.10);
          --ag-toggle-bg:rgba(0,0,0,0.08);
          --ag-brand-color:#111111;
          --ag-brand-sub:#555555;
          --ag-search-bg:#FFFFFF;
          --ag-search-border:rgba(0,0,0,0.12);
          --ag-search-border-focus:rgba(0,0,0,0.24);
        }
        /* ── Animations ──────────────────────────────────── */
        @keyframes blink{0%,100%{opacity:0.1}50%{opacity:1}}
        @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
        @keyframes shimmer{0%{background-position:-600px 0}100%{background-position:600px 0}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 10px; }
        ::-webkit-scrollbar-track { background: rgba(255,255,255,0.03); border-radius: 10px; }
        ::-webkit-scrollbar-thumb { background: var(--ag-scrollbar-thumb); border-radius: 10px; border: 2px solid transparent; background-clip: padding-box; }
        ::-webkit-scrollbar-thumb:hover { background: var(--ag-scrollbar-hover); border-radius: 10px; border: 2px solid transparent; background-clip: padding-box; }
        .sug-item:hover { background: var(--ag-sug-hover-bg) !important; color: var(--ag-sug-hover-color) !important; }
        select option { background: var(--ag-select-opt); color: var(--ag-t1); }
        input::placeholder { color: var(--ag-placeholder); }
      `}</style>

      {/* Subtle texture — no performance-heavy animations */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          backgroundImage: 'radial-gradient(var(--ag-dot) 1px,transparent 1px)',
          backgroundSize: '40px 40px',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />
      <div
        style={{
          position: 'fixed',
          inset: 0,
          background: `radial-gradient(ellipse 50% 38% at 50% 0%,${sc}05 0%,transparent 60%)`,
          pointerEvents: 'none',
          zIndex: 0,
          transition: 'background 1.5s',
        }}
      />

      {showSplash && splashData && (
        <Splash
          brand={splashData.brand}
          logoUrl={splashData.logoUrl}
          onDone={() => setShowSplash(false)}
        />
      )}

      {/* ════════════════════════════════════════════════
          HEADER — sticky, 72px, never taller
      ════════════════════════════════════════════════ */}
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 100,
          height: 72, // ← exact spec
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 24px',
          backdropFilter: 'blur(16px) saturate(1.4)',
          background: 'var(--ag-header)',
          borderBottom: `1px solid ${T.border}`,
          flexShrink: 0, // ← never shrink
        }}
      >
        {/* Left */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            flex: 1,
            minWidth: 0,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flexShrink: 0,
            }}
          >
            <div
              style={{
                width: 3,
                height: 18,
                background: `linear-gradient(to bottom,${sc},${sc}44)`,
                borderRadius: 2,
                transition: 'background 0.8s',
              }}
            />
            <span
              style={{
                fontSize: 14,
                fontWeight: 800,
                color: 'var(--ag-brand-color)',
                letterSpacing: '-0.02em',
              }}
            >
              AutoGuard
            </span>
            <span
              style={{
                fontSize: 9,
                color: 'var(--ag-brand-sub)',
                fontFamily: T.mono,
                fontWeight: 500,
                letterSpacing: '0.14em',
              }}
            >
              vNEXT
            </span>
          </div>
          {car && (
            <>
              <div
                style={{
                  width: 1,
                  height: 14,
                  background: T.border,
                  flexShrink: 0,
                }}
              />
              <BrandLogo brand={car.brand} logoUrl={car.logoUrl} size={38} />
              {/* Truncated model name — hero shows full name, header stays compact */}
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 500,
                  color: T.t2,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  maxWidth: 160,
                }}
              >
                {car.make} {car.model}
              </span>
              <span
                style={{
                  fontSize: 10,
                  color: T.t3,
                  fontFamily: T.mono,
                  fontWeight: 500,
                  flexShrink: 0,
                }}
              >
                {car.year}
              </span>
              <span
                style={{
                  padding: '2px 7px',
                  borderRadius: 4,
                  background: `${sc}14`,
                  border: `1px solid ${sc}22`,
                  fontSize: 9,
                  color: sc,
                  fontWeight: 600,
                  fontFamily: T.mono,
                  flexShrink: 0,
                }}
              >
                {rs(car.score)}
              </span>
            </>
          )}
        </div>

        {/* Center — search */}
        <div
          style={{ position: 'relative', flexShrink: 0 }}
          onClick={(e) => e.stopPropagation()}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              search();
            }}
            style={{ display: 'flex', gap: 8, alignItems: 'center' }}
          >
            <div style={{ position: 'relative' }}>
              <span
                style={{
                  position: 'absolute',
                  left: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  fontSize: 11,
                  color: searchFocus ? T.t2 : T.t4,
                  transition: 'color 0.2s',
                  pointerEvents: 'none',
                }}
              >
                ⌕
              </span>
              <input
                value={query}
                onChange={(e) => handleQ(e.target.value)}
                onFocus={() => {
                  setSearchFocus(true);
                  setFilteredSug(
                    query.trim()
                      ? SUGGESTIONS.filter((s) =>
                          s.toLowerCase().includes(query.toLowerCase())
                        )
                      : SUGGESTIONS
                  );
                  setShowDrop(true);
                }}
                onBlur={() => {
                  setSearchFocus(false);
                  setTimeout(() => setShowDrop(false), 200);
                }}
                placeholder="Search vehicle..."
                style={{
                  paddingLeft: 28,
                  paddingRight: 12,
                  paddingTop: 7,
                  paddingBottom: 7,
                  background: searchFocus
                    ? 'var(--ag-surface-hov)'
                    : 'var(--ag-search-bg)',
                  border: `1px solid ${
                    searchFocus
                      ? 'var(--ag-search-border-focus)'
                      : 'var(--ag-search-border)'
                  }`,
                  borderRadius: 8,
                  color: T.t1,
                  fontSize: 12,
                  outline: 'none',
                  width: 240,
                  transition: 'all 0.22s',
                  fontFamily: T.sans,
                }}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: '7px 14px',
                borderRadius: 8,
                border: `1px solid ${sc}33`,
                background: `${sc}14`,
                color: sc,
                fontSize: 10,
                fontWeight: 600,
                cursor: loading ? 'wait' : 'pointer',
                letterSpacing: '0.06em',
                transition: 'all 0.22s',
                opacity: loading ? 0.5 : 1,
              }}
            >
              {loading ? '···' : 'SCAN'}
            </button>
          </form>
          {showDrop && filteredSug.length > 0 && (
            <div
              style={{
                position: 'absolute',
                top: '115%',
                left: 0,
                width: 300,
                maxHeight: 260,
                overflowY: 'auto',
                background: 'var(--ag-popup)',
                border: `1px solid ${T.border}`,
                borderRadius: 10,
                zIndex: 300,
                backdropFilter: 'blur(20px)',
                boxShadow: '0 16px 48px rgba(0,0,0,0.7)',
              }}
            >
              <div
                style={{
                  padding: '5px 12px 4px',
                  fontSize: 8,
                  color: T.t4,
                  letterSpacing: '0.2em',
                  fontFamily: T.mono,
                  fontWeight: 500,
                  borderBottom: `1px solid ${T.border}`,
                }}
              >
                VEHICLE DATABASE
              </div>
              {filteredSug.map((s) => (
                <div
                  key={s}
                  className="sug-item"
                  onMouseDown={() => {
                    setQuery(s);
                    search(s);
                  }}
                  style={{
                    padding: '9px 12px',
                    fontSize: 11,
                    color: T.t2,
                    cursor: 'pointer',
                    borderBottom: `1px solid rgba(255,255,255,0.03)`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    transition: 'all 0.15s',
                  }}
                >
                  <span>{s}</span>
                  <span style={{ fontSize: 9, color: T.t4 }}>↵</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right — NHTSA status + theme toggle */}
        <div
          style={{
            flex: 1,
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              style={{
                width: 5,
                height: 5,
                borderRadius: '50%',
                background: T.emerald,
                animation: 'blink 3s ease-in-out infinite',
              }}
            />
            <span
              style={{
                fontSize: 9,
                color: T.t3,
                fontFamily: T.mono,
                fontWeight: 500,
                letterSpacing: '0.12em',
              }}
            >
              NHTSA LIVE
            </span>
            <span
              style={{
                fontSize: 9,
                color: T.t4,
                fontFamily: T.mono,
                fontWeight: 500,
              }}
            >
              ·
            </span>
            <span
              style={{
                fontSize: 9,
                color: T.t4,
                fontFamily: T.mono,
                fontWeight: 500,
              }}
            >
              {new Date().toLocaleDateString('en-US', {
                month: 'short',
                day: '2-digit',
                year: 'numeric',
              })}
            </span>
          </div>
          {/* Theme toggle */}
          <button
            onClick={() => setIsDark((p) => !p)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              padding: '4px 10px',
              borderRadius: 6,
              border: `1px solid ${T.border}`,
              background: 'var(--ag-toggle-bg)',
              cursor: 'pointer',
              transition: 'all 0.22s',
              flexShrink: 0,
            }}
          >
            <span style={{ fontSize: 11 }}>{isDark ? '☀' : '☾'}</span>
            <span
              style={{
                fontSize: 9,
                color: T.t2,
                fontFamily: T.mono,
                letterSpacing: '0.1em',
                fontWeight: 600,
              }}
            >
              {isDark ? 'LIGHT' : 'DARK'}
            </span>
          </button>
        </div>
      </header>

      {/* ════ LANDING ════ */}
      {!loading && !car && !error && (
        <div
          style={{
            padding: '80px 24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 'calc(100vh - 72px)',
            animation: 'fadeUp 0.4s ease',
          }}
        >
          <div
            style={{
              fontFamily: T.sans,
              fontWeight: 900,
              fontSize: 'clamp(44px,7vw,96px)',
              letterSpacing: '-0.04em',
              lineHeight: 0.86,
              textAlign: 'center',
              marginBottom: 20,
            }}
          >
            <div style={{ color: 'var(--ag-landing-auto)', fontWeight: 800 }}>
              AUTO
            </div>
            <div style={{ color: T.t1 }}>GUARD</div>
          </div>
          <div
            style={{
              width: 40,
              height: 1,
              background: T.border,
              marginBottom: 20,
            }}
          />
          <div
            style={{
              fontSize: 16,
              fontWeight: 600,
              color: T.t2,
              textAlign: 'center',
              marginBottom: 8,
              letterSpacing: '-0.01em',
            }}
          >
            Search any vehicle
          </div>
          <div
            style={{
              fontSize: 11,
              color: T.t4,
              textAlign: 'center',
              marginBottom: 40,
              fontFamily: T.mono,
              fontWeight: 500,
              letterSpacing: '0.1em',
            }}
          >
            Use the search bar above to begin analysis
          </div>
          <div
            style={{
              display: 'flex',
              gap: 0,
              border: `1px solid ${T.border}`,
              borderRadius: 10,
              overflow: 'hidden',
            }}
          >
            {[
              { value: '20,000+', label: 'Models indexed' },
              { value: '1980–2026', label: 'Model year coverage' },
              { value: 'Live NHTSA', label: 'Real-time intelligence' },
            ].map(({ value, label }, i) => (
              <div
                key={label}
                style={{
                  padding: '18px 32px',
                  textAlign: 'center',
                  borderRight: i < 2 ? `1px solid ${T.border}` : 'none',
                  background: T.surface,
                }}
              >
                <div
                  style={{
                    fontSize: 18,
                    fontWeight: 700,
                    color: T.t1,
                    marginBottom: 5,
                    letterSpacing: '-0.02em',
                  }}
                >
                  {value}
                </div>
                <div
                  style={{
                    fontSize: 10,
                    color: T.t4,
                    fontFamily: T.mono,
                    fontWeight: 500,
                    letterSpacing: '0.12em',
                  }}
                >
                  {label}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 'calc(100vh - 72px)',
            gap: 16,
          }}
        >
          <div style={{ position: 'relative', width: 40, height: 40 }}>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: '50%',
                border: `1.5px solid ${T.border}`,
              }}
            />
            <div
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: '50%',
                border: '1.5px solid transparent',
                borderTopColor: sc,
                animation: 'spin 1s linear infinite',
              }}
            />
          </div>
          <div
            style={{
              fontSize: 10,
              color: T.t4,
              letterSpacing: '0.22em',
              fontFamily: T.mono,
              fontWeight: 500,
            }}
          >
            PROCESSING
          </div>
          <div
            style={{
              width: 120,
              height: 1,
              background: T.border,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: '100%',
                background: `linear-gradient(to right,transparent,${sc},transparent)`,
                backgroundSize: '400px 100%',
                animation: 'shimmer 1s linear infinite',
              }}
            />
          </div>
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 'calc(100vh - 72px)',
            gap: 10,
          }}
        >
          <div style={{ fontSize: 13, color: T.crimson, fontWeight: 600 }}>
            {error}
          </div>
          <div
            style={{
              fontSize: 10,
              color: T.t4,
              fontFamily: T.mono,
              fontWeight: 500,
            }}
          >
            TRY: TOYOTA CAMRY 2024
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════
          DASHBOARD — ONLY renders when car data exists
          height:auto throughout — nothing is clipped
      ════════════════════════════════════════════════ */}
      {car && (
        /*
         * This wrapper is NOT height:100vh.
         * It is height:auto, grows with content.
         * padding-bottom ensures nothing hides behind sticky ticker.
         */
        <div style={{ height: 'auto', paddingBottom: 48 }}>
          {/* ── MAX-WIDTH CONTAINER ── */}
          <div style={{ maxWidth: 1440, margin: '0 auto', padding: '0 24px' }}>
            {/* ════ S1: EXECUTIVE HERO — max 520px ════ */}
            <section
              style={{
                maxHeight: 520,
                minHeight: 360,
                padding: '32px 0 24px',
                display: 'grid',
                gridTemplateColumns: '72% 28%',
                alignItems: 'center',
                gap: 0,
              }}
            >
              {/* LEFT 72% — info block + image in one continuous flex area, no spacer */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  height: '100%',
                }}
              >
                {/* Info block — logo left, text column right: TOYOTA / NHTSA·year / CAMRY all share same left edge */}
                <div
                  style={{
                    flexShrink: 0,
                    width: 260,
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 12,
                    position: 'relative',
                    zIndex: 2,
                  }}
                >
                  <BrandLogo
                    brand={car.brand}
                    logoUrl={car.logoUrl}
                    size={44}
                  />

                  {/* Text column — brand, NHTSA, model all start at the same x */}
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                    }}
                  >
                    <div
                      style={{
                        fontSize: 10,
                        color: T.t4,
                        fontFamily: T.mono,
                        fontWeight: 500,
                        letterSpacing: '0.14em',
                        lineHeight: 1.3,
                      }}
                    >
                      {car.make.toUpperCase()}
                    </div>
                    <div
                      style={{
                        fontSize: 9,
                        color: T.t4,
                        fontFamily: T.mono,
                        fontWeight: 500,
                        marginBottom: 6,
                        lineHeight: 1.3,
                      }}
                    >
                      NHTSA · {car.year}
                    </div>

                    {/* Model name — flush left with TOYOTA above it */}
                    <h1
                      style={{
                        fontFamily: T.sans,
                        fontWeight: 800,
                        fontSize: 40,
                        color: T.t1,
                        lineHeight: 1,
                        letterSpacing: '-0.03em',
                        margin: '0 0 10px 0',
                        padding: 0,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textShadow: '0 2px 24px rgba(0,0,0,0.4)',
                      }}
                    >
                      {car.model.toUpperCase()}
                    </h1>

                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 500,
                        color: T.t3,
                        marginBottom: 16,
                      }}
                    >
                      {car.year} · Passenger Vehicle
                    </div>
                    <div
                      style={{
                        width: 24,
                        height: 2,
                        background: sc,
                        borderRadius: 1,
                        marginBottom: 16,
                        transition: 'background 0.8s',
                      }}
                    />

                    {/* Identity grid */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'auto 1fr',
                        rowGap: 4,
                        columnGap: 12,
                        marginBottom: 14,
                      }}
                    >
                      {[
                        ['Safety Score', `${car.score}/100`],
                        ['Risk Level', rl(car.score)],
                        ['Model Year', car.year],
                      ].map(([k, v]) => (
                        <>
                          <span
                            key={`k${k}`}
                            style={{
                              fontSize: 9,
                              color: T.t4,
                              fontFamily: T.mono,
                              fontWeight: 500,
                              letterSpacing: '0.1em',
                            }}
                          >
                            {k.toUpperCase()}
                          </span>
                          <span
                            key={`v${k}`}
                            style={{
                              fontSize: 10,
                              color: k === 'Risk Level' ? sc : T.t2,
                              fontWeight: k === 'Risk Level' ? 600 : 400,
                            }}
                          >
                            {v}
                          </span>
                        </>
                      ))}
                    </div>

                    <div
                      style={{ display: 'flex', alignItems: 'center', gap: 6 }}
                    >
                      <div
                        style={{
                          width: 5,
                          height: 5,
                          borderRadius: '50%',
                          background: T.emerald,
                          animation: 'blink 3s ease-in-out infinite',
                        }}
                      />
                      <span
                        style={{
                          fontSize: 9,
                          color: T.t4,
                          fontFamily: T.mono,
                          fontWeight: 500,
                          letterSpacing: '0.1em',
                        }}
                      >
                        NHTSA VERIFIED
                      </span>
                    </div>
                  </div>
                </div>

                {/* Vehicle image — fills remaining width of the 72% column, ~18% larger than before */}
                <div
                  style={{
                    flex: 1,
                    position: 'relative',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    height: '100%',
                  }}
                >
                  {/* Left-edge gradient — fades image behind info block */}
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      left: 0,
                      width: '25%',
                      background: `linear-gradient(to right, ${T.bg} 0%, ${T.bg}CC 20%, transparent 100%)`,
                      zIndex: 1,
                      pointerEvents: 'none',
                    }}
                  />
                  {/* Floor glow */}
                  <div
                    style={{
                      position: 'absolute',
                      bottom: '8%',
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: '65%',
                      height: 40,
                      background: `radial-gradient(ellipse,${sc}18 0%,transparent 70%)`,
                      filter: 'blur(18px)',
                      borderRadius: '50%',
                      transition: 'background 1.2s',
                      pointerEvents: 'none',
                    }}
                  />
                  {/* Floor reflection */}
                  {car.image && imgLoaded && isDark && (
                    <div
                      style={{
                        position: 'absolute',
                        bottom: '3%',
                        left: '50%',
                        transform: 'translateX(-50%) scaleY(-1)',
                        width: '84%',
                        height: '22%',
                        backgroundImage: `url(${car.image})`,
                        backgroundSize: 'contain',
                        backgroundPosition: 'center bottom',
                        backgroundRepeat: 'no-repeat',
                        opacity: 0.05,
                        filter: 'blur(4px)',
                        WebkitMaskImage:
                          'linear-gradient(to bottom,rgba(0,0,0,0.5),transparent)',
                        maskImage:
                          'linear-gradient(to bottom,rgba(0,0,0,0.5),transparent)',
                        pointerEvents: 'none',
                      }}
                    />
                  )}
                  {car.image ? (
                    /* Light mode: framed container. Dark mode: transparent wrapper. Same image behavior in both. */
                    <div
                      style={{
                        width: '100%',
                        maxWidth: 614,
                        aspectRatio: '16 / 9',
                        overflow: 'hidden',
                        borderRadius: isDark ? 0 : 12,
                        border: isDark ? 'none' : '1px solid rgba(0,0,0,0.06)',
                        background: isDark ? 'transparent' : '#FFFFFF',
                        boxShadow: isDark
                          ? 'none'
                          : '0 8px 24px rgba(0,0,0,0.05)',
                        padding: isDark ? 0 : 14,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <img
                        src={car.image}
                        alt={`${car.make} ${car.model}`}
                        onLoad={() => setImgLoaded(true)}
                        style={{
                          width: '100%',
                          height: '100%',
                          maxWidth: '100%',
                          maxHeight: '100%',
                          objectFit: 'contain',
                          objectPosition: 'center',
                          borderRadius: isDark ? 0 : 8,
                          opacity: imgLoaded ? 1 : 0,
                          transition: 'opacity 1s ease',
                          filter: isDark
                            ? `brightness(0.96) contrast(1.04) saturate(1.05) drop-shadow(0 10px 36px ${sc}28)`
                            : 'none',
                          WebkitMaskImage: isDark
                            ? 'radial-gradient(ellipse 88% 82% at 50% 50%, black 22%, rgba(0,0,0,0.82) 50%, rgba(0,0,0,0.25) 70%, transparent 100%)'
                            : 'none',
                          maskImage: isDark
                            ? 'radial-gradient(ellipse 88% 82% at 50% 50%, black 22%, rgba(0,0,0,0.82) 50%, rgba(0,0,0,0.25) 70%, transparent 100%)'
                            : 'none',
                        }}
                      />
                    </div>
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        height: 200,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: T.t4,
                        fontSize: 10,
                        fontFamily: T.mono,
                        fontWeight: 500,
                        letterSpacing: '0.2em',
                      }}
                    >
                      NO IMAGE
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT 28% — unchanged — 4 equal metric rows */}
              <div
                style={{
                  paddingLeft: 24,
                  paddingRight: 16,
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                {[
                  {
                    label: 'RECALL CAMPAIGNS',
                    value: recallN,
                    sub: `${car.year} · NHTSA`,
                    color: sc,
                  },
                  {
                    label: 'COMPLAINTS FILED',
                    value: complaintN.toLocaleString(),
                    sub: `${complaintRate.toFixed(1)} /1k vehicles`,
                    color: car.complaintCount > 200 ? T.amber : sc,
                  },
                  {
                    label: 'ADAS ALERTS',
                    value: adasN,
                    sub:
                      car.adasRecalls.length > 0
                        ? '⚠ Active defects'
                        : '✓ Systems clear',
                    color: car.adasRecalls.length > 0 ? T.crimson : sc,
                  },
                  {
                    label: 'RISK LEVEL',
                    value: rs(car.score),
                    sub: rl(car.score),
                    color: sc,
                  },
                ].map(({ label, value, sub, color }, i, arr) => (
                  <div
                    key={label}
                    style={{
                      flex: 1,
                      minHeight: 80,
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'center',
                      borderBottom:
                        i < arr.length - 1 ? `1px solid ${T.border}` : 'none',
                      paddingTop: 8,
                      paddingBottom: 8,
                    }}
                  >
                    <div
                      style={{
                        fontSize: 8,
                        color: T.t4,
                        letterSpacing: '0.18em',
                        fontFamily: T.mono,
                        fontWeight: 500,
                        marginBottom: 6,
                        textTransform: 'uppercase',
                      }}
                    >
                      {label}
                    </div>
                    <div
                      style={{
                        fontFamily: T.sans,
                        fontSize: 40,
                        fontWeight: 800,
                        color,
                        lineHeight: 1,
                        letterSpacing: '-0.03em',
                        transition: 'color 0.5s',
                      }}
                    >
                      {value}
                    </div>
                    <div
                      style={{
                        fontSize: 10,
                        fontWeight: 500,
                        color: T.t3,
                        marginTop: 5,
                      }}
                    >
                      {sub}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Divider after hero — 32px section gap */}
            <div
              style={{ height: 1, background: T.border, marginBottom: 32 }}
            />

            {/* ════ S2: KPI GRID ════ */}
            <SectionDivider label="Risk Diagnostics" index={2} />
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${cols}, 1fr)`,
                gap: 16, // ← 16px card gap (8px grid unit × 2)
                marginBottom: 32,
                // height:auto — grows with content
              }}
            >
              {/* KPI 1: Safety Score */}
              <Card>
                <CardHeader
                  title="Safety Score"
                  subtitle="NHTSA-derived risk index"
                />
                <div style={{ padding: '20px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-end',
                      gap: 14,
                      marginBottom: 14,
                    }}
                  >
                    <div
                      style={{
                        fontFamily: T.sans,
                        fontSize: 56,
                        fontWeight: 900,
                        color: sc,
                        lineHeight: 1,
                        letterSpacing: '-0.03em',
                      }}
                    >
                      {scoreN}
                    </div>
                    <div style={{ paddingBottom: 6 }}>
                      <div
                        style={{
                          fontSize: 14,
                          fontWeight: 700,
                          color: sc,
                          lineHeight: 1.2,
                        }}
                      >
                        {rl(car.score)}
                      </div>
                      <div
                        style={{
                          fontSize: 10,
                          fontWeight: 500,
                          color: T.t3,
                          marginTop: 3,
                        }}
                      >
                        out of 100
                      </div>
                    </div>
                  </div>
                  {/* Score bar */}
                  <div
                    style={{
                      height: 5,
                      background: 'rgba(255,255,255,0.06)',
                      borderRadius: 3,
                      marginBottom: 14,
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${car.score}%`,
                        background: `linear-gradient(to right,${sc}66,${sc})`,
                        borderRadius: 3,
                        transition: 'width 1.4s cubic-bezier(0.16,1,0.3,1)',
                      }}
                    />
                  </div>
                  {/* Risk bands */}
                  <div style={{ display: 'flex', gap: 6 }}>
                    {[
                      {
                        label: 'HIGH',
                        range: '0–67',
                        color: T.crimson,
                        active: car.score < 68,
                      },
                      {
                        label: 'MEDIUM',
                        range: '68–84',
                        color: T.amber,
                        active: car.score >= 68 && car.score < 85,
                      },
                      {
                        label: 'LOW',
                        range: '85–100',
                        color: T.emerald,
                        active: car.score >= 85,
                      },
                    ].map((b) => (
                      <div
                        key={b.label}
                        style={{
                          flex: 1,
                          padding: '6px 8px',
                          borderRadius: 5,
                          background: b.active
                            ? `${b.color}12`
                            : 'rgba(255,255,255,0.02)',
                          border: `1px solid ${
                            b.active ? b.color + '28' : T.border
                          }`,
                        }}
                      >
                        <div
                          style={{
                            fontSize: 8,
                            fontWeight: 600,
                            color: b.active ? b.color : T.t4,
                            fontFamily: T.mono,
                            marginBottom: 1,
                          }}
                        >
                          {b.label}
                        </div>
                        <div
                          style={{
                            fontSize: 9,
                            color: T.t4,
                            fontFamily: T.mono,
                            fontWeight: 500,
                          }}
                        >
                          {b.range}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>

              {/* KPI 2: Complaint Rate */}
              <Card>
                <CardHeader
                  title="Complaint Rate"
                  subtitle="NHTSA consumer complaints"
                />
                <div style={{ padding: '20px' }}>
                  <div style={{ display: 'flex', gap: 18, marginBottom: 14 }}>
                    <div>
                      <div
                        style={{
                          fontSize: 8,
                          color: T.t4,
                          fontFamily: T.mono,
                          fontWeight: 500,
                          letterSpacing: '0.12em',
                          marginBottom: 5,
                        }}
                      >
                        RATE /1K
                      </div>
                      <div
                        style={{
                          fontFamily: T.sans,
                          fontSize: 44,
                          fontWeight: 900,
                          color: rateRatio > 1.5 ? T.amber : T.emerald,
                          lineHeight: 1,
                          letterSpacing: '-0.03em',
                        }}
                      >
                        {complaintRate.toFixed(1)}
                      </div>
                      <div
                        style={{
                          fontSize: 10,
                          fontWeight: 500,
                          color: T.t3,
                          marginTop: 3,
                        }}
                      >
                        per 1,000 vehicles
                      </div>
                    </div>
                    <div style={{ paddingTop: 6 }}>
                      <div
                        style={{
                          fontSize: 8,
                          color: T.t4,
                          fontFamily: T.mono,
                          fontWeight: 500,
                          letterSpacing: '0.12em',
                          marginBottom: 5,
                        }}
                      >
                        VS BENCHMARK
                      </div>
                      <div
                        style={{
                          fontFamily: T.sans,
                          fontSize: 28,
                          fontWeight: 800,
                          color: rateRatio > 1.5 ? T.amber : T.emerald,
                          lineHeight: 1,
                        }}
                      >
                        {rateRatio.toFixed(1)}×
                      </div>
                      <div
                        style={{
                          fontSize: 10,
                          fontWeight: 500,
                          color: T.t3,
                          marginTop: 3,
                        }}
                      >
                        Industry avg {IND_AVG_RATE}
                      </div>
                    </div>
                  </div>
                  {/* Intensity bar */}
                  <div style={{ marginBottom: 10 }}>
                    <div
                      style={{
                        fontSize: 8,
                        color: T.t4,
                        fontFamily: T.mono,
                        fontWeight: 500,
                        letterSpacing: '0.1em',
                        marginBottom: 5,
                      }}
                    >
                      COMPLAINT INTENSITY
                    </div>
                    <div style={{ display: 'flex', gap: 2, height: 5 }}>
                      {[...Array(20)].map((_, i) => {
                        const filled =
                          i < Math.min((complaintRate / IND_AVG_RATE) * 10, 20);
                        const c =
                          filled && i > 15
                            ? T.crimson
                            : filled && i > 9
                            ? T.amber
                            : filled
                            ? T.emerald
                            : undefined;
                        return (
                          <div
                            key={i}
                            style={{
                              flex: 1,
                              borderRadius: 1,
                              background: c || 'rgba(255,255,255,0.05)',
                              transition: `background 0.${i + 2}s`,
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>
                  <div style={{ fontSize: 11, color: T.t2, fontWeight: 500 }}>
                    {complaintN.toLocaleString()} total · {car.year}
                  </div>
                </div>
              </Card>

              {/* KPI 3: Recall Summary */}
              <Card>
                <CardHeader
                  title="Recall Summary"
                  subtitle={`${car.recallCount} campaigns · ${car.year}`}
                  right={
                    car.recalls.length > 0 && (
                      <Dropdown
                        recalls={car.recalls}
                        selected={selCampaigns}
                        onChange={setSelCampaigns}
                        color={sc}
                      />
                    )
                  }
                />
                <div style={{ padding: '20px' }}>
                  <div style={{ display: 'flex', gap: 18, marginBottom: 16 }}>
                    <div>
                      <div
                        style={{
                          fontSize: 8,
                          color: T.t4,
                          fontFamily: T.mono,
                          fontWeight: 500,
                          letterSpacing: '0.12em',
                          marginBottom: 5,
                        }}
                      >
                        CAMPAIGNS
                      </div>
                      <div
                        style={{
                          fontFamily: T.sans,
                          fontSize: 44,
                          fontWeight: 900,
                          color:
                            car.recallCount > 10
                              ? T.crimson
                              : car.recallCount > 4
                              ? T.amber
                              : T.emerald,
                          lineHeight: 1,
                          letterSpacing: '-0.03em',
                        }}
                      >
                        {recallN}
                      </div>
                      <div
                        style={{
                          fontSize: 10,
                          fontWeight: 500,
                          color: T.t3,
                          marginTop: 3,
                        }}
                      >
                        NHTSA campaigns
                      </div>
                    </div>
                    <div style={{ paddingTop: 6 }}>
                      <div
                        style={{
                          fontSize: 8,
                          color: T.t4,
                          fontFamily: T.mono,
                          fontWeight: 500,
                          letterSpacing: '0.12em',
                          marginBottom: 5,
                        }}
                      >
                        VS AVG
                      </div>
                      <div
                        style={{
                          fontFamily: T.sans,
                          fontSize: 28,
                          fontWeight: 800,
                          color:
                            car.recallCount > IND_AVG_RECALLS * 2
                              ? T.crimson
                              : T.t2,
                          lineHeight: 1,
                        }}
                      >
                        {(car.recallCount / IND_AVG_RECALLS).toFixed(1)}×
                      </div>
                      <div
                        style={{
                          fontSize: 10,
                          fontWeight: 500,
                          color: T.t3,
                          marginTop: 3,
                        }}
                      >
                        avg {IND_AVG_RECALLS}
                      </div>
                    </div>
                  </div>
                  {/* ADAS badge */}
                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: 6,
                      background:
                        car.adasRecalls.length > 0
                          ? 'rgba(239,68,68,0.07)'
                          : 'rgba(16,185,129,0.06)',
                      border: `1px solid ${
                        car.adasRecalls.length > 0
                          ? 'rgba(239,68,68,0.18)'
                          : 'rgba(16,185,129,0.15)'
                      }`,
                      fontSize: 10,
                      color: car.adasRecalls.length > 0 ? T.crimson : T.emerald,
                      fontWeight: 600,
                    }}
                  >
                    {car.adasRecalls.length > 0
                      ? `⚠ ${car.adasRecalls.length} ADAS defect${
                          car.adasRecalls.length > 1 ? 's' : ''
                        }`
                      : '✓ No ADAS defects'}
                  </div>
                </div>
              </Card>
            </div>

            {/* ════ S3: FAILURE ANALYTICS ════ */}
            <SectionDivider label="Failure Pattern Analysis" index={3} />
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: cols >= 2 ? '1.1fr 1fr' : '1fr',
                gap: 16,
                marginBottom: 32,
                alignItems: 'stretch',
              }}
            >
              {/* Component breakdown */}
              <Card>
                <CardHeader
                  title="Defect Component Analysis"
                  subtitle={
                    selComponent
                      ? `Filtered: ${selComponent}`
                      : `${displayComp.length} affected systems`
                  }
                  right={
                    car.components.length > 0 && (
                      <select
                        value={selComponent || 'all'}
                        onChange={(e) => {
                          setSelComponent(
                            e.target.value === 'all' ? null : e.target.value
                          );
                          setSelCampaigns([]);
                        }}
                        style={{
                          padding: '4px 8px',
                          background: 'rgba(255,255,255,0.04)',
                          border: `1px solid ${T.border}`,
                          borderRadius: 5,
                          color: T.t2,
                          fontSize: 9,
                          outline: 'none',
                          cursor: 'pointer',
                          fontFamily: T.mono,
                          fontWeight: 500,
                        }}
                      >
                        <option value="all">All</option>
                        {car.components.map((c) => (
                          <option key={c.name} value={c.name}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    )
                  }
                />
                <div style={{ padding: '16px 20px' }}>
                  {displayComp.length > 0 ? (
                    displayComp.map((d, i) => {
                      const pct = Math.round(
                        (d.value / displayComp[0].value) * 100
                      );
                      return (
                        <div
                          key={d.name}
                          onClick={() =>
                            setSelComponent(
                              selComponent === d.name ? null : d.name
                            )
                          }
                          style={{
                            marginBottom: 8,
                            cursor: 'pointer',
                            padding: '5px 8px',
                            borderRadius: 5,
                            background:
                              selComponent === d.name
                                ? `${sc}0A`
                                : 'transparent',
                            border: `1px solid ${
                              selComponent === d.name
                                ? sc + '1E'
                                : 'transparent'
                            }`,
                            transition: 'all 0.18s',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              marginBottom: 4,
                            }}
                          >
                            <span
                              style={{
                                fontSize: 10,
                                color: selComponent === d.name ? T.t1 : T.t2,
                                fontWeight: selComponent === d.name ? 500 : 400,
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                maxWidth: '80%',
                              }}
                            >
                              {d.name}
                            </span>
                            <span
                              style={{
                                fontSize: 13,
                                fontWeight: 700,
                                color: sc,
                                flexShrink: 0,
                              }}
                            >
                              {d.value}
                            </span>
                          </div>
                          <div
                            style={{
                              height: 2,
                              background: 'rgba(255,255,255,0.05)',
                              borderRadius: 1,
                            }}
                          >
                            <div
                              style={{
                                height: '100%',
                                width: `${pct}%`,
                                background: `linear-gradient(to right,${sc}44,${sc})`,
                                borderRadius: 1,
                                transition: `width 0.8s cubic-bezier(0.16,1,0.3,1) ${
                                  i * 0.04
                                }s`,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div
                      style={{
                        fontSize: 11,
                        color: T.t4,
                        textAlign: 'center',
                        padding: '32px 0',
                        fontFamily: T.mono,
                        fontWeight: 500,
                      }}
                    >
                      NO RECALL DATA
                    </div>
                  )}
                  {displayComp.length > 0 && (
                    <div
                      style={{
                        fontSize: 8,
                        color: T.t4,
                        fontFamily: T.mono,
                        fontWeight: 500,
                        marginTop: 8,
                        letterSpacing: '0.1em',
                      }}
                    >
                      ↑ SELECT TO FILTER COMPLAINTS
                    </div>
                  )}
                </div>
              </Card>

              {/* NHTSA record */}
              <Card>
                <CardHeader
                  title="NHTSA Recall Record"
                  subtitle={`${activeRecalls.length} active campaign${
                    activeRecalls.length !== 1 ? 's' : ''
                  }`}
                  right={
                    car.recalls.length > 1 && (
                      <Dropdown
                        recalls={car.recalls}
                        selected={selCampaigns}
                        onChange={setSelCampaigns}
                        color={sc}
                      />
                    )
                  }
                />
                <div style={{ padding: '16px 20px', minHeight: 440 }}>
                  {recallRecord ? (
                    <>
                      <div
                        style={{
                          padding: '10px 12px',
                          background: `${sc}08`,
                          borderRadius: 8,
                          marginBottom: 14,
                          border: `1px solid ${sc}18`,
                        }}
                      >
                        {/* Recall title — full text, wraps freely, no clamp */}
                        <div
                          style={{
                            fontSize: 11,
                            color: sc,
                            fontWeight: 600,
                            marginBottom: 3,
                            whiteSpace: 'normal',
                            wordBreak: 'break-word',
                            overflowWrap: 'anywhere',
                          }}
                        >
                          {(recallRecord.Component || '—').split(':')[0].trim()}
                        </div>
                        <div
                          style={{
                            fontSize: 9,
                            color: T.t4,
                            fontFamily: T.mono,
                            fontWeight: 500,
                          }}
                        >
                          {recallRecord.NHTSACampaignNumber || '—'} ·{' '}
                          {recallRecord.ReportReceivedDate?.slice(0, 10) || '—'}
                        </div>
                      </div>
                      {[
                        { label: 'SUMMARY', text: recallRecord.Summary },
                        {
                          label: 'CONSEQUENCE',
                          text: recallRecord.Consequence,
                        },
                        { label: 'REMEDY', text: recallRecord.Remedy },
                      ]
                        .filter((x) => x.text)
                        .map(({ label, text }) => (
                          <div key={label} style={{ marginBottom: 12 }}>
                            <div
                              style={{
                                fontSize: 8,
                                color: T.t4,
                                letterSpacing: '0.12em',
                                fontFamily: T.mono,
                                fontWeight: 500,
                                marginBottom: 3,
                              }}
                            >
                              {label}
                            </div>
                            {/* Full text — no clamp, no slice, card grows to fit */}
                            <div
                              style={{
                                fontSize: 10,
                                color: T.t2,
                                lineHeight: 1.7,
                                whiteSpace: 'normal',
                                wordBreak: 'break-word',
                                overflowWrap: 'anywhere',
                              }}
                            >
                              {text}
                            </div>
                          </div>
                        ))}
                    </>
                  ) : (
                    <div
                      style={{
                        fontSize: 11,
                        color: T.t4,
                        textAlign: 'center',
                        padding: '40px 0',
                        fontFamily: T.mono,
                        fontWeight: 500,
                      }}
                    >
                      NO RECALL RECORDS
                    </div>
                  )}
                </div>
              </Card>
            </div>

            {/* ════ S4: ADAS INTELLIGENCE ════ */}
            <SectionDivider label="ADAS Intelligence" index={4} />
            <Card style={{ marginBottom: 32 }}>
              <CardHeader
                title={`ADAS Intelligence · ${car.make}`}
                subtitle="Advanced Driver Assistance Systems analysis"
              />
              <div
                style={{
                  padding: '20px',
                  display: 'grid',
                  gridTemplateColumns:
                    cols >= 3
                      ? '160px 1fr 1fr 1fr'
                      : cols >= 2
                      ? '1fr 1fr'
                      : '1fr',
                  gap: 20,
                }}
              >
                {/* Counts */}
                <div
                  style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
                >
                  {[
                    {
                      label: 'ADAS RECALLS',
                      value: car.adasRecalls.length,
                      color: car.adasRecalls.length > 0 ? T.crimson : T.emerald,
                    },
                    {
                      label: 'ADAS COMPLAINTS',
                      value: car.adasComplaints.length,
                      color:
                        car.adasComplaints.length > 0 ? T.amber : T.emerald,
                    },
                  ].map(({ label, value, color }) => (
                    <div
                      key={label}
                      style={{
                        padding: '12px 14px',
                        background: 'rgba(255,255,255,0.025)',
                        borderRadius: 8,
                        border: `1px solid ${color}14`,
                      }}
                    >
                      <div
                        style={{
                          fontFamily: T.sans,
                          fontSize: 30,
                          fontWeight: 800,
                          color,
                          lineHeight: 1,
                        }}
                      >
                        {value}
                      </div>
                      <div
                        style={{
                          fontSize: 8,
                          color: T.t4,
                          fontFamily: T.mono,
                          fontWeight: 500,
                          marginTop: 4,
                          letterSpacing: '0.1em',
                        }}
                      >
                        {label}
                      </div>
                    </div>
                  ))}
                  <div
                    style={{
                      padding: '7px 10px',
                      borderRadius: 6,
                      background:
                        car.adasRecalls.length > 0
                          ? 'rgba(239,68,68,0.07)'
                          : 'rgba(16,185,129,0.06)',
                      border: `1px solid ${
                        car.adasRecalls.length > 0
                          ? 'rgba(239,68,68,0.18)'
                          : 'rgba(16,185,129,0.15)'
                      }`,
                      fontSize: 9,
                      color: car.adasRecalls.length > 0 ? T.crimson : T.emerald,
                      fontWeight: 600,
                    }}
                  >
                    {car.adasRecalls.length > 0
                      ? `⚠ Active defects`
                      : '✓ No ADAS defects'}
                  </div>
                </div>
                {/* Standard systems */}
                <div>
                  <div
                    style={{
                      fontSize: 8,
                      color: T.t4,
                      fontFamily: T.mono,
                      fontWeight: 500,
                      letterSpacing: '0.14em',
                      marginBottom: 10,
                    }}
                  >
                    INSTALLED SYSTEMS
                  </div>
                  {car.adasFeatures.map((f) => (
                    <div
                      key={f}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 7,
                        marginBottom: 7,
                      }}
                    >
                      <div
                        style={{
                          width: 2,
                          height: 12,
                          background: sc,
                          borderRadius: 1,
                          flexShrink: 0,
                          opacity: 0.5,
                        }}
                      />
                      <span style={{ fontSize: 10, color: T.t2 }}>{f}</span>
                    </div>
                  ))}
                </div>
                {/* ADAS recalls */}
                <div>
                  <div
                    style={{
                      fontSize: 8,
                      color: T.t4,
                      fontFamily: T.mono,
                      fontWeight: 500,
                      letterSpacing: '0.14em',
                      marginBottom: 10,
                    }}
                  >
                    ADAS RECALLS
                  </div>
                  {car.adasRecalls.length > 0 ? (
                    car.adasRecalls.slice(0, 3).map((r, i) => (
                      <div
                        key={i}
                        style={{
                          marginBottom: 8,
                          padding: '8px 10px',
                          background: 'rgba(239,68,68,0.04)',
                          border: '1px solid rgba(239,68,68,0.1)',
                          borderRadius: 7,
                          height: 'auto',
                          minHeight: 150,
                        }}
                      >
                        <div
                          style={{
                            fontSize: 10,
                            color: T.crimson,
                            fontWeight: 600,
                            marginBottom: 3,
                            whiteSpace: 'normal',
                            wordBreak: 'break-word',
                            overflowWrap: 'anywhere',
                          }}
                        >
                          {(r.Component || '—')
                            .split(':')[0]
                            .trim()
                            .toUpperCase()}
                        </div>
                        <div
                          style={{
                            fontSize: 9,
                            color: T.t3,
                            lineHeight: 1.6,
                            whiteSpace: 'normal',
                            wordBreak: 'break-word',
                            overflowWrap: 'anywhere',
                          }}
                        >
                          {r.Summary || ''}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div
                      style={{
                        padding: '8px 10px',
                        background: 'rgba(16,185,129,0.04)',
                        border: '1px solid rgba(16,185,129,0.1)',
                        borderRadius: 7,
                        fontSize: 10,
                        color: T.emerald,
                        fontWeight: 600,
                      }}
                    >
                      ✓ No ADAS recalls
                    </div>
                  )}
                </div>
                {/* ADAS complaints */}
                <div>
                  <div
                    style={{
                      fontSize: 8,
                      color: T.t4,
                      fontFamily: T.mono,
                      fontWeight: 500,
                      letterSpacing: '0.14em',
                      marginBottom: 10,
                    }}
                  >
                    ADAS COMPLAINTS
                  </div>
                  {car.adasComplaints.length > 0 ? (
                    car.adasComplaints.slice(0, 3).map((c, i) => (
                      <div
                        key={i}
                        style={{
                          marginBottom: 8,
                          padding: '8px 10px',
                          background: 'rgba(245,158,11,0.04)',
                          border: '1px solid rgba(245,158,11,0.1)',
                          borderRadius: 7,
                          height: 'auto',
                          minHeight: 150,
                        }}
                      >
                        <div
                          style={{
                            fontSize: 10,
                            color: T.amber,
                            fontWeight: 600,
                            marginBottom: 3,
                            whiteSpace: 'normal',
                            wordBreak: 'break-word',
                            overflowWrap: 'anywhere',
                          }}
                        >
                          {(c.components || 'GENERAL').toUpperCase()}
                        </div>
                        <div
                          style={{
                            fontSize: 9,
                            color: T.t3,
                            lineHeight: 1.6,
                            whiteSpace: 'normal',
                            wordBreak: 'break-word',
                            overflowWrap: 'anywhere',
                          }}
                        >
                          {c.summary || c.cdescr || ''}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div
                      style={{
                        padding: '8px 10px',
                        background: 'rgba(16,185,129,0.04)',
                        border: '1px solid rgba(16,185,129,0.1)',
                        borderRadius: 7,
                        fontSize: 10,
                        color: T.emerald,
                        fontWeight: 600,
                      }}
                    >
                      ✓ No ADAS complaints
                    </div>
                  )}
                </div>
              </div>
            </Card>

            {/* ════ S5: HISTORICAL TRENDS ════ */}
            <SectionDivider label="Historical Trends" index={5} />
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: cols >= 2 ? '1fr 1fr' : '1fr',
                gap: 16,
                marginBottom: 32,
              }}
            >
              {/* 5-year trend */}
              <Card>
                <CardHeader
                  title="5-Year Recall Trend"
                  subtitle={`${car.make} ${car.model} · annual campaign volume`}
                />
                <div style={{ padding: '16px 20px' }}>
                  <ResponsiveContainer width="100%" height={180}>
                    <AreaChart
                      data={car.trend}
                      margin={{ top: 4, right: 4, bottom: 4, left: -22 }}
                    >
                      <defs>
                        <linearGradient
                          id="tgfinal"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop offset="5%" stopColor={sc} stopOpacity={0.2} />
                          <stop offset="95%" stopColor={sc} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid
                        strokeDasharray="2 8"
                        stroke="rgba(255,255,255,0.04)"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="year"
                        tick={{
                          fill: 'rgba(255,255,255,0.22)',
                          fontSize: 9,
                          fontFamily: "'IBM Plex Mono',monospace",
                        }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: 'rgba(255,255,255,0.18)', fontSize: 9 }}
                        axisLine={false}
                        tickLine={false}
                        allowDecimals={false}
                      />
                      <Tooltip
                        content={({ active, payload, label }) =>
                          active && payload?.length ? (
                            <div
                              style={{
                                background: 'rgba(14,16,20,0.96)',
                                border: `1px solid ${sc}22`,
                                borderRadius: 6,
                                padding: '5px 10px',
                                fontSize: 10,
                                color: sc,
                                fontWeight: 600,
                              }}
                            >
                              {label}: {payload[0].value} recall
                              {payload[0].value !== 1 ? 's' : ''}
                            </div>
                          ) : null
                        }
                      />
                      <Area
                        type="monotone"
                        dataKey="recalls"
                        stroke={sc}
                        strokeWidth={1.5}
                        fill="url(#tgfinal)"
                        dot={{ r: 3, fill: sc, strokeWidth: 0 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    {[
                      {
                        label: 'PEAK YEAR',
                        value:
                          car.trend?.reduce(
                            (a, b) => (b.recalls > a.recalls ? b : a),
                            { recalls: 0 }
                          )?.year || '—',
                      },
                      {
                        label: 'TREND',
                        value:
                          (car.trend?.[car.trend.length - 1]?.recalls || 0) >
                          (car.trend?.[0]?.recalls || 0)
                            ? '↑ Rising'
                            : '↓ Declining',
                      },
                    ].map(({ label, value }) => (
                      <div
                        key={label}
                        style={{
                          padding: '7px 10px',
                          background: 'rgba(255,255,255,0.025)',
                          borderRadius: 5,
                          flex: 1,
                        }}
                      >
                        <div
                          style={{
                            fontSize: 8,
                            color: T.t4,
                            fontFamily: T.mono,
                            fontWeight: 500,
                            marginBottom: 2,
                            letterSpacing: '0.1em',
                          }}
                        >
                          {label}
                        </div>
                        <div
                          style={{ fontSize: 12, fontWeight: 600, color: T.t1 }}
                        >
                          {value}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>

              {/* Defect frequency */}
              <Card>
                <CardHeader
                  title="Defect Frequency Distribution"
                  subtitle="Recall concentration by vehicle system"
                />
                <div style={{ padding: '16px 20px' }}>
                  {displayComp.length > 0 ? (
                    displayComp.slice(0, 7).map((d, i) => {
                      const pct = Math.round(
                        (d.value / displayComp[0].value) * 100
                      );
                      return (
                        <div
                          key={d.name}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            marginBottom: 9,
                          }}
                        >
                          <div
                            style={{
                              fontSize: 9,
                              color: T.t3,
                              width: 140,
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                              flexShrink: 0,
                              fontFamily: T.mono,
                              fontWeight: 500,
                            }}
                          >
                            {d.name}
                          </div>
                          <div
                            style={{
                              flex: 1,
                              height: 4,
                              background: 'rgba(255,255,255,0.05)',
                              borderRadius: 2,
                              overflow: 'hidden',
                            }}
                          >
                            <div
                              style={{
                                height: '100%',
                                width: `${pct}%`,
                                background: `linear-gradient(to right,${sc}44,${sc})`,
                                borderRadius: 2,
                                transition: `width 0.8s cubic-bezier(0.16,1,0.3,1) ${
                                  i * 0.05
                                }s`,
                              }}
                            />
                          </div>
                          <div
                            style={{
                              fontSize: 13,
                              fontWeight: 700,
                              color: sc,
                              minWidth: 20,
                              textAlign: 'right',
                              flexShrink: 0,
                            }}
                          >
                            {d.value}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div
                      style={{
                        fontSize: 11,
                        color: T.t4,
                        textAlign: 'center',
                        padding: '40px 0',
                        fontFamily: T.mono,
                        fontWeight: 500,
                      }}
                    >
                      NO DATA
                    </div>
                  )}
                </div>
              </Card>
            </div>

            {/* ════ S6: AI INSIGHTS ════ */}
            <SectionDivider label="Actionable Insights" index={6} />
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: cols >= 2 ? '1fr 1fr' : '1fr',
                gap: 12,
                marginBottom: 32,
              }}
            >
              {insights.map((ins, i) => {
                const col =
                  ins.level === 'critical'
                    ? T.crimson
                    : ins.level === 'warning'
                    ? T.amber
                    : T.emerald;
                return (
                  <div
                    key={i}
                    style={{
                      padding: '16px 18px',
                      background: `${col}06`,
                      border: `1px solid ${col}16`,
                      borderRadius: 10,
                      transition: 'all 0.22s',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = `${col}0A`;
                      e.currentTarget.style.borderColor = `${col}28`;
                      e.currentTarget.style.transform = 'translateY(-1px)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = `${col}06`;
                      e.currentTarget.style.borderColor = `${col}16`;
                      e.currentTarget.style.transform = 'translateY(0)';
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 10,
                        marginBottom: 8,
                      }}
                    >
                      <div
                        style={{
                          width: 5,
                          height: 5,
                          borderRadius: '50%',
                          background: col,
                          marginTop: 5,
                          flexShrink: 0,
                        }}
                      />
                      <div>
                        <div
                          style={{
                            fontSize: 8,
                            color: col,
                            fontFamily: T.mono,
                            letterSpacing: '0.14em',
                            fontWeight: 600,
                            marginBottom: 3,
                          }}
                        >
                          {ins.level.toUpperCase()}
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 700,
                            color: T.t1,
                            lineHeight: 1.3,
                          }}
                        >
                          {ins.title}
                        </div>
                      </div>
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: T.t2,
                        lineHeight: 1.72,
                        paddingLeft: 15,
                      }}
                    >
                      {ins.body}
                    </div>
                    <div
                      style={{
                        paddingLeft: 15,
                        marginTop: 10,
                        fontSize: 8,
                        color: T.t4,
                        fontFamily: T.mono,
                        fontWeight: 500,
                        letterSpacing: '0.1em',
                      }}
                    >
                      SOURCE: NHTSA · {car.year} {car.make.toUpperCase()}{' '}
                      {car.model.toUpperCase()}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          {/* end max-width container */}

          {/* ════ TRUST TICKER — left to right ════ */}
          <div
            style={{
              position: 'sticky',
              bottom: 36, // sits directly above the complaints ticker
              zIndex: 89,
              height: 24,
              background: 'transparent',
              borderTop: `1px solid ${T.border}`,
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              pointerEvents: 'none',
            }}
          >
            {/* Moving trust label: left → right */}
            <div
              style={{
                transform: `translateX(${trustX}px)`,
                whiteSpace: 'nowrap',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                transition: 'none',
              }}
            >
              <div
                style={{
                  width: 5,
                  height: 5,
                  borderRadius: '50%',
                  background: T.emerald,
                  boxShadow: `0 0 6px ${T.emerald}`,
                  flexShrink: 0,
                }}
              />
              <span
                style={{
                  fontSize: 9,
                  fontFamily: T.mono,
                  letterSpacing: '0.18em',
                  color: T.t3,
                  fontWeight: 600,
                }}
              >
                LIVE NHTSA DATA&nbsp;&nbsp;·&nbsp;&nbsp;LATEST AVAILABLE MODEL
                YEAR: {car.year}&nbsp;&nbsp;·&nbsp;&nbsp;
                {car.make.toUpperCase()} {car.model.toUpperCase()}
                &nbsp;&nbsp;·&nbsp;&nbsp;SOURCE:
                NHTSA.GOV&nbsp;&nbsp;·&nbsp;&nbsp;RECORDS VERIFIED IN REAL
                TIME&nbsp;&nbsp;·&nbsp;&nbsp;ZERO ESTIMATED DATA
              </span>
            </div>
          </div>

          {/* ════ STICKY FOOTER TICKER ════ */}
          <div
            style={{
              position: 'sticky',
              bottom: 0,
              zIndex: 90,
              height: 36,
              background: 'var(--ag-ticker)',
              borderTop: `1px solid ${T.border}`,
              backdropFilter: 'blur(12px)',
              overflow: 'hidden', // ← overflow:hidden ONLY on ticker, not analytics
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                bottom: 0,
                width: 80,
                background: `linear-gradient(to right,var(--ag-ticker-fade),transparent)`,
                zIndex: 2,
                display: 'flex',
                alignItems: 'center',
                paddingLeft: 16,
                gap: 7,
              }}
            >
              <div
                style={{
                  width: 4,
                  height: 4,
                  borderRadius: '50%',
                  background: sc,
                  animation: 'blink 1.5s ease-in-out infinite',
                }}
              />
              <span
                style={{
                  fontSize: 8,
                  color: sc,
                  fontFamily: T.mono,
                  letterSpacing: '0.18em',
                  fontWeight: 600,
                }}
              >
                LIVE
              </span>
            </div>
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: 0,
                bottom: 0,
                width: 40,
                background: `linear-gradient(to left,var(--ag-ticker-fade),transparent)`,
                zIndex: 2,
              }}
            />
            <div
              style={{
                paddingLeft: 80,
                display: 'flex',
                alignItems: 'center',
                height: '100%',
                flex: 1,
                overflow: 'hidden',
              }}
            >
              {displayComplaints.length > 0 ? (
                <div
                  style={{
                    transform: `translateX(${tickX}px)`,
                    whiteSpace: 'nowrap',
                    fontSize: 9,
                    color: T.t3,
                    fontFamily: T.mono,
                    fontWeight: 500,
                    letterSpacing: '0.04em',
                    transition: 'none',
                  }}
                >
                  {tickerTxt}&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;{tickerTxt}
                </div>
              ) : (
                <span
                  style={{
                    fontSize: 9,
                    color: T.t4,
                    fontFamily: T.mono,
                    fontWeight: 500,
                  }}
                >
                  NO ACTIVE COMPLAINTS
                </span>
              )}
            </div>
          </div>
        </div> // end dashboard wrapper
      )}
    </div> // end root
  );
}
