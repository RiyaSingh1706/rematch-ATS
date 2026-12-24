// Three colleagues talking over a candidate's profile. Drawn in the Rematch palette.
const BROWN = "#432b1d";
const FOREST = "#354024";
const SAGE = "#889063";
const CREAM = "#ffe7bd";
const PAPER = "#fffdf8";
const SKIN = ["#c98d63", "#e3ae84", "#a86f49"];

function Face({ x, y, skin }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-11" y="26" width="22" height="34" rx="10" fill={skin} />
      <path d="M-11 42c7 6 15 6 22 0v-6h-22z" fill={BROWN} opacity=".16" />
      <ellipse cx="-29" cy="5" rx="5" ry="8" fill={skin} />
      <ellipse cx="29" cy="5" rx="5" ry="8" fill={skin} />
      <path d="M-29-8c0-20 12-30 29-30s29 10 29 30v10c0 21-13 36-29 36S-29 23-29 2z" fill={skin} />
      <g fill="none" stroke={BROWN} strokeWidth="2.4" strokeLinecap="round">
        <path d="M-17-7c3-3 8-3 11-1M6-8c3-2 8-2 11 1" />
        <path d="M1 3c-2 5-2 8 2 9" opacity=".55" />
        <path d="M-9 20c5 5 13 5 18 0" />
      </g>
      <circle cx="-11" cy="2" r="2.6" fill={BROWN} />
      <circle cx="12" cy="2" r="2.6" fill={BROWN} />
    </g>
  );
}

export function TeamIllustration({ className }) {
  return (
    <svg viewBox="22 38 516 300" aria-hidden="true" className={className}>
      {/* The wall behind them: soft arches */}
      <g fill={SAGE} opacity=".2">
        <path d="M34 350V150a62 62 0 0 1 124 0v200z" />
        <path d="M218 350V108a62 62 0 0 1 124 0v242z" />
        <path d="M402 350V150a62 62 0 0 1 124 0v200z" />
      </g>

      {/* Left: short dark hair, forest shirt */}
      <path d="M42 290c0-52 20-76 58-82h28c38 6 58 30 58 82z" fill={FOREST} />
      <path d="M98 208l16 22 16-22-6-5h-20z" fill={CREAM} />
      <Face x={114} y={150} skin={SKIN[0]} />
      <path d="M82 150c-6-30 8-48 34-48 24 0 38 16 32 46-5-12-9-19-15-23-12 7-31 8-43 4-5 6-6 12-8 21z" fill={BROWN} />

      {/* Right: hair in a bun, cream top with a brown apron dress */}
      <circle cx="446" cy="88" r="17" fill={BROWN} />
      <path d="M374 290c0-52 20-76 58-82h28c38 6 58 30 58 82z" fill={CREAM} />
      <path d="M408 290v-46h76v46z" fill={BROWN} />
      <path d="M412 246l8-36M480 246l-8-36" stroke={BROWN} strokeWidth="9" strokeLinecap="round" />
      <Face x={446} y={150} skin={SKIN[1]} />
      <path d="M414 154c-8-34 6-54 32-54s40 20 32 54c-3-14-8-23-15-28-14 0-26-3-34-9-6 9-12 20-15 37z" fill={BROWN} />

      {/* Middle: long hair, sage jumper, a little higher because this person is speaking */}
      <path d="M240 112c0-30 16-46 40-46s40 16 40 46v64c0 14-10 20-20 20h-40c-10 0-20-6-20-20z" fill="#5d3d29" />
      <path d="M204 290c0-60 22-88 62-94h28c40 6 62 34 62 94z" fill={SAGE} />
      <path d="M262 194c4 14 32 14 36 0" fill="none" stroke={FOREST} strokeWidth="6" strokeLinecap="round" />
      <Face x={280} y={122} skin={SKIN[2]} />
      <path d="M247 128c-6-34 8-54 33-54s39 20 33 54c-4-18-14-28-26-34-10 14-26 20-36 20-2 4-3 8-4 14z" fill="#5d3d29" />

      {/* The table */}
      <rect x="10" y="282" width="540" height="16" rx="8" fill={PAPER} />
      <path d="M46 298h16l-8 52H40zM498 298h16l6 52h-14z" fill={PAPER} />
      <rect x="10" y="293" width="540" height="5" rx="2.5" fill={BROWN} opacity=".14" />

      {/* Their hands on the table */}
      <g fill="none" strokeWidth="17" strokeLinecap="round">
        <path d="M62 262c10 14 30 15 58 12" stroke={FOREST} />
        <path d="M498 262c-10 14-28 15-52 12" stroke={CREAM} />
      </g>
      <ellipse cx="132" cy="274" rx="14" ry="9" fill={SKIN[0]} />
      <ellipse cx="434" cy="274" rx="14" ry="9" fill={SKIN[1]} />

      {/* A candidate's profile, standing on the table */}
      <g transform="translate(226 196)">
        <rect width="108" height="88" rx="9" fill={PAPER} stroke={BROWN} strokeWidth="2.5" />
        <circle cx="24" cy="25" r="11" fill={CREAM} stroke={BROWN} strokeWidth="2" />
        <circle cx="24" cy="22" r="4" fill={BROWN} />
        <path d="M16 32c2-7 14-7 16 0" fill={BROWN} />
        <rect x="43" y="17" width="48" height="6" rx="3" fill={BROWN} />
        <rect x="43" y="28" width="32" height="5" rx="2.5" fill={SAGE} />
        <g fill={SAGE} opacity=".55">
          <rect x="13" y="47" width="58" height="5" rx="2.5" />
          <rect x="13" y="58" width="66" height="5" rx="2.5" />
          <rect x="13" y="69" width="44" height="5" rx="2.5" />
        </g>
        <circle cx="106" cy="8" r="16" fill={FOREST} />
        <path d="M99 8l5 6 10-11" fill="none" stroke={CREAM} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* A cup */}
      <path d="M368 260h24v16a7 7 0 0 1-7 7h-10a7 7 0 0 1-7-7z" fill={SAGE} />
      <path d="M392 264c9-1 9 12 0 11" fill="none" stroke={SAGE} strokeWidth="3.5" />
    </svg>
  );
}
