import { useId } from 'react'
/** The little climber, standing on (0,0). Uses the person's photo when there is one. */
export function Climber({ face, s = 1, happy }: { face?: string; s?: number; happy?: boolean }) {
  const id = useId()
  return <g transform={`scale(${s})`}>
    <ellipse cx="2" cy="1" rx="19" ry="3.6" fill="#262a57" opacity=".2" />
    <path d="M-15 -34q-9 2 -8 18q1 6 7 6z" fill="#5b5cc0" />
    <path d="M-10 -38h20q4 8 3 22h-5l-1 15h-7l-1 -13l-1 13h-7l-1 -15h-3q-1 -14 3 -22z" fill="#262a57" />
    <path d={happy ? 'M10 -33q10 -6 11 -17' : 'M10 -33q9 5 9 14'} stroke="#262a57" strokeWidth="6" strokeLinecap="round" fill="none" />
    <path d="M-11 -38q11 7 22 0v5q-11 6 -22 0z" fill="#f2806f" />
    {!happy && <line x1="20" x2="23" y1="-24" y2="0" stroke="#fff" strokeWidth="2" />}
    {face ? <><clipPath id={id}><circle cy="-57" r="22" /></clipPath><image href={face.startsWith('data:') ? face : `app://photos/${face}`} x="-22" y="-79" width="44" height="44" preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id})`} /><circle cy="-57" r="22" fill="none" stroke="#fff" strokeWidth="2.6" /></>
      : <><circle cy="-55" r="19" fill="#fbe0cf" /><circle cx="-7" cy="-53" r="1.9" fill="#262a57" /><circle cx="7" cy="-53" r="1.9" fill="#262a57" />
        <circle cx="-11" cy="-48" r="3.2" fill="#f5a596" opacity=".6" /><circle cx="11" cy="-48" r="3.2" fill="#f5a596" opacity=".6" />
        <path d={happy ? 'M-5 -48q5 8 10 0z' : 'M-4 -47q4 4 8 0'} fill={happy ? '#a8433f' : 'none'} stroke="#262a57" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M-20 -58q0 -20 20 -20t20 20z" fill="#262a57" /><rect x="-22" y="-62" width="44" height="8" rx="4" fill="#fff" /><circle cy="-80" r="5" fill="#fff" /></>}
  </g>
}
