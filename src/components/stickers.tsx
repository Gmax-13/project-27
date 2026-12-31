import type { ReactNode } from 'react'
const petals = (n: number, d: string, fill: string) => Array.from({ length: n }, (_, i) => <path key={i} d={d} fill={fill} transform={`rotate(${(i * 360) / n} 40 40)`} />)
const ART: Record<string, ReactNode> = {
  star: <path d="M40 15l7.5 16 17.5 2-13 12 3.5 17.5L40 54l-15.500 8.500L28 45 15 33l17.500-2z" fill="#fbcf57" stroke="#e8ab2d" strokeWidth="2" strokeLinejoin="round" />,
  heart: <><path d="M40 63C10 44 17 20 30 20c6 0 9 4 10 8 1-4 4-8 10-8 13 0 20 24-10 43z" fill="#ef7d8f" /><path d="M25 30q2-5 7-5" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" /></>,
  sparkle: <path d="M40 13q3 24 27 27q-24 3-27 27q-3-24-27-27q24-3 27-27z" fill="#a99be6" />,
  sun: <>{petals(10, 'M37 10h6l-3 11z', '#f6b13f')}<circle cx="40" cy="40" r="15" fill="#fbcf57" /><path d="M34 43q6 5 12 0" stroke="#9a5f10" strokeWidth="2.4" fill="none" strokeLinecap="round" /><circle cx="35" cy="37" r="1.8" fill="#9a5f10" /><circle cx="45" cy="37" r="1.8" fill="#9a5f10" /></>,
  moon: <><path d="M50 61A24 24 0 1 1 45 17a19 19 0 1 0 14 35q-3 6-9 9z" fill="#8fa9e6" /><circle cx="58" cy="28" r="2.6" fill="#fbcf57" /><circle cx="50" cy="38" r="1.7" fill="#fbcf57" /></>,
  flower: <>{petals(6, 'M40 39q-11-10 0-24q11 14 0 24z', '#f3a0bd')}<circle cx="40" cy="40" r="7.500" fill="#fbcf57" /></>,
  butterfly: <><path d="M39 38Q24 14 14 24t11 21q-9 8 0 15t14-15z" fill="#83b3ea" /><path d="M41 38Q56 14 66 24t-11 21q9 8 0 15T41 45z" fill="#9f8be0" /><path d="M40 27v32M40 27q-2-7-7-9M40 27q2-7 7-9" stroke="#2d3364" strokeWidth="2.800" strokeLinecap="round" fill="none" /></>,
  year: <text x="40" y="48" textAnchor="middle" fontFamily="Doto Variable" fontWeight="900" fontSize="23" fill="#5b5cc0">2027</text>,
  plane: <path d="M65 16L13 38l15 7 4 17 9-11 14 8z M28 45l37-29-24 35" fill="#7fb4ec" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />,
  palm: <><path d="M38 64q0-20 5-33" stroke="#b5815a" strokeWidth="5.500" strokeLinecap="round" fill="none" /><path d="M43 31Q30 17 18 30q14-3 25 1zM43 31Q56 15 66 29q-13-2-23 2zM43 31Q30 32 26 46q8-10 17-15zM43 31Q58 34 58 47q-6-11-15-16z" fill="#5fae7f" /><ellipse cx="40" cy="65" rx="17" ry="4" fill="#f1d79f" /></>,
  house: <><path d="M20 38h40v24H20z" fill="#f6d5b5" /><path d="M14 40L40 17l26 23z" fill="#ec8674" /><rect x="35" y="47" width="10" height="15" rx="2" fill="#8c5844" /><rect x="25" y="43" width="7" height="7" fill="#9fd0f2" /><rect x="48" y="43" width="7" height="7" fill="#9fd0f2" /></>,
  camera: <><path d="M14 29q0-4 4-4h9l4-6h18l4 6h9q4 0 4 4v27q0 4-4 4H18q-4 0-4-4z" fill="#4b5286" /><circle cx="40" cy="42" r="13" fill="#fff" /><circle cx="40" cy="42" r="9.500" fill="#7fb4ec" /><circle cx="37" cy="39" r="3" fill="#fff" /></>,
  ring: <><circle cx="40" cy="48" r="15" fill="none" stroke="#f4c64e" strokeWidth="5" /><path d="M30 20h20l5 7-15 13-15-13z" fill="#a9dcf5" stroke="#fff" strokeWidth="1.500" /></>,
  car: <><path d="M12 46q0-7 7-8l7-11q1-3 5-3h18q4 0 6 3l6 11q8 1 8 9v7H12z" fill="#ec8674" /><path d="M29 29h10v9H24zM42 29h8l5 9H42z" fill="#d7edfb" /><circle cx="25" cy="54" r="6.500" fill="#2d3364" /><circle cx="56" cy="54" r="6.500" fill="#2d3364" /></>,
  crown: <path d="M17 55l-4-30 15 12 12-20 12 20 15-12-4 30z" fill="#fbcf57" stroke="#e2a62f" strokeWidth="2" strokeLinejoin="round" />,
  dumbbell: <g transform="rotate(-24 40 40)"><rect x="27" y="37" width="26" height="6" fill="#98a0c6" /><rect x="19" y="25" width="9" height="30" rx="4" fill="#4b5286" /><rect x="52" y="25" width="9" height="30" rx="4" fill="#4b5286" /><rect x="12" y="30" width="7" height="20" rx="3" fill="#ec8674" /><rect x="61" y="30" width="7" height="20" rx="3" fill="#ec8674" /></g>,
  book: <><path d="M40 27Q28 18 13 23v34q15-5 27 4q12-9 27-4V23q-15-5-27 4z" fill="#fff" stroke="#8a78d2" strokeWidth="4" strokeLinejoin="round" /><path d="M40 27v34M20 32q8-1 14 2M20 41q8-1 14 2M60 32q-8-1-14 2M60 41q-8-1-14 2" stroke="#c3b8ec" strokeWidth="2.400" fill="none" /></>,
  leaf: <><path d="M18 62Q12 22 62 17q3 44-34 40z" fill="#74bd8a" /><path d="M16 66Q30 42 52 28" stroke="#3f8a5b" strokeWidth="3" fill="none" strokeLinecap="round" /></>,
}
export const STICKERS = Object.keys(ART)
export const Sticker = ({ name }: { name: string }) => <svg viewBox="0 0 80 80" className="stick" aria-hidden="true"><circle cx="40" cy="40" r="38" fill="#fff" /><circle cx="40" cy="40" r="35" fill="#f3f3fc" />{ART[name] ?? ART.star}</svg>
