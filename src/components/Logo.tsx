'use client'

import type { SVGProps } from 'react'
import { useState } from 'react'

const css = `
@keyframes eye-linear-0{0%{transform:matrix(1, 0, 0, 1, 0, 0)}0.896%{transform:matrix(1, 0, 0, 0.988, 0, 0)}1.792%{transform:matrix(1, 0, 0, 0.939, 0, 0)}2.688%{transform:matrix(1, 0, 0, 0.775, 0, 0)}3.584%{transform:matrix(1, 0, 0, 0.328, 0, 0)}4.48%{transform:matrix(1, 0, 0, 0.184, 0, 0)}5.376%{transform:matrix(1, 0, 0, 0.135, 0, 0)}6.272%{transform:matrix(1, 0, 0, 0.12, 0, 0)}7.168%{transform:matrix(1, 0, 0, 0.123, 0, 0)}8.065%{transform:matrix(1, 0, 0, 0.138, 0, 0)}8.961%{transform:matrix(1, 0, 0, 0.171, 0, 0)}9.857%{transform:matrix(1, 0, 0, 0.242, 0, 0)}10.753%{transform:matrix(1, 0, 0, 0.421, 0, 0)}11.649%{transform:matrix(1, 0, 0, 0.754, 0, 0)}12.545%{transform:matrix(1, 0, 0, 0.889, 0, 0)}13.441%{transform:matrix(1, 0, 0, 0.95, 0, 0)}14.337%{transform:matrix(1, 0, 0, 0.981, 0, 0)}15.233%{transform:matrix(1, 0, 0, 0.996, 0, 0)}16.129%{transform:none}100%{transform:none}}
.eye-linear-0{animation:eye-linear-0 1860ms linear var(--play-state, paused)}
@keyframes eye-linear-1{0%{transform:matrix(1, 0, 0, 1, 0, 0)}0.896%{transform:matrix(1, 0, 0, 0.988, 0, 0)}1.792%{transform:matrix(1, 0, 0, 0.939, 0, 0)}2.688%{transform:matrix(1, 0, 0, 0.775, 0, 0)}3.584%{transform:matrix(1, 0, 0, 0.328, 0, 0)}4.48%{transform:matrix(1, 0, 0, 0.184, 0, 0)}5.376%{transform:matrix(1, 0, 0, 0.135, 0, 0)}6.272%{transform:matrix(1, 0, 0, 0.12, 0, 0)}7.168%{transform:matrix(1, 0, 0, 0.123, 0, 0)}8.065%{transform:matrix(1, 0, 0, 0.138, 0, 0)}8.961%{transform:matrix(1, 0, 0, 0.171, 0, 0)}9.857%{transform:matrix(1, 0, 0, 0.242, 0, 0)}10.753%{transform:matrix(1, 0, 0, 0.421, 0, 0)}11.649%{transform:matrix(1, 0, 0, 0.754, 0, 0)}12.545%{transform:matrix(1, 0, 0, 0.889, 0, 0)}13.441%{transform:matrix(1, 0, 0, 0.95, 0, 0)}14.337%{transform:matrix(1, 0, 0, 0.981, 0, 0)}15.233%{transform:matrix(1, 0, 0, 0.996, 0, 0)}16.129%{transform:matrix(1, 0, 0, 1, 0, 0)}17.025%{transform:matrix(1, 0, 0, 1, 0.006, 0)}17.921%{transform:matrix(1, 0, 0, 1, 0.026, 0)}18.817%{transform:matrix(1, 0, 0, 1, 0.066, 0)}19.713%{transform:matrix(1, 0, 0, 1, 0.135, 0)}20.609%{transform:matrix(1, 0, 0, 1, 0.251, 0)}21.505%{transform:matrix(1, 0, 0, 1, 0.462, 0)}22.401%{transform:matrix(1, 0, 0, 1, 0.924, 0)}23.297%{transform:matrix(1, 0, 0, 1, 1.537, 0)}24.194%{transform:matrix(1, 0, 0, 1, 1.83, 0)}25.09%{transform:matrix(1, 0, 0, 1, 1.986, 0)}25.986%{transform:matrix(1, 0, 0, 1, 2.081, 0)}26.882%{transform:matrix(1, 0, 0, 1, 2.139, 0)}27.778%{transform:matrix(1, 0, 0, 1, 2.175, 0)}28.674%{transform:matrix(1, 0, 0, 1, 2.194, 0)}29.57%{transform:matrix(1, 0, 0, 1, 2.2, 0)}35.842%{transform:matrix(1, 0, 0, 1, 2.2, 0)}36.738%{transform:matrix(1, 0, 0, 1, 2.186, 0)}37.634%{transform:matrix(1, 0, 0, 1, 2.145, 0)}38.53%{transform:matrix(1, 0, 0, 1, 2.06, 0)}39.427%{transform:matrix(1, 0, 0, 1, 1.89, 0)}40.323%{transform:matrix(1, 0, 0, 1, 1.492, 0)}41.219%{transform:matrix(1, 0, 0, 1, 0.698, 0)}42.115%{transform:matrix(1, 0, 0, 1, 0.33, 0)}43.011%{transform:matrix(1, 0, 0, 1, 0.162, 0)}43.907%{transform:matrix(1, 0, 0, 1, 0.071, 0)}44.803%{transform:matrix(1, 0, 0, 1, 0.024, 0)}45.699%{transform:matrix(1, 0, 0, 1, 0.003, 0)}46.237%{transform:none}100%{transform:none}}
.eye-linear-1{animation:eye-linear-1 1860ms linear var(--play-state, paused)}
@media (prefers-reduced-motion:reduce){.eye-linear-0,.eye-linear-1{animation:none}}
`

export function Logo(props: SVGProps<SVGSVGElement>) {
  const [hovered, setHovered] = useState(false)
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      {...props}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        ...props.style,
        '--play-state': hovered ? 'running' : 'paused',
        display: 'inline-block',
      } as React.CSSProperties}
    >
      <style>{css}</style>
      <g fill="none" stroke="currentColor" strokeLinejoin="round" strokeLinecap="round" strokeWidth="1.5">
        <path d="M12 4.6C8.132 4.6 5.499 6.912 3.929 8.952C3.143 9.973 2.75 10.484 2.75 12C2.75 13.516 3.143 14.027 3.929 15.049C5.499 17.088 8.132 19.4 12 19.4C15.868 19.4 18.501 17.088 20.071 15.049C20.857 14.027 21.25 13.516 21.25 12C21.25 10.484 20.857 9.973 20.071 8.952C18.501 6.912 15.868 4.6 12 4.6Z" style={{ transformBox: 'view-box', transformOrigin: '12px 12px 0px' }} className="eye-linear-0"/>
        <path d="M14.775 12C14.775 13.533 13.533 14.775 12 14.775C10.467 14.775 9.225 13.533 9.225 12C9.225 10.467 10.467 9.225 12 9.225C13.533 9.225 14.775 10.467 14.775 12Z" style={{ transformBox: 'view-box', transformOrigin: '12px 12px 0px' }} className="eye-linear-1"/>
      </g>
    </svg>
  )
}
