<template>
  <svg viewBox="0 0 510 290" aria-hidden="true" focusable="false" fill="none">
    <defs>
      <linearGradient id="senja" x2="0.24" y2="1">
        <stop stop-color="#258879" />
        <stop offset=".52" stop-color="#94c9a1" />
        <stop offset=".86" stop-color="#ffdc90" />
      </linearGradient>
      <path id="arch" d="M100 300V189Q100 83 255 20Q410 83 410 189V300Z" />
      <clipPath id="window"><use href="#arch" /></clipPath>
      <path id="star" d="M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10" fill="#ffdc91" />
      <g id="minaret">
        <path d="M-6 0V-85H6V0M-10-95H10L6-85H-6ZM-6-98V-108L0-118L6-108V-98Z" />
        <path d="M0-117V-130" stroke="currentColor" stroke-width="1.8" />
        <path d="M-2-71Q0-78 2-71V-60H-2Z" fill="#ffdc95" />
      </g>
      <g id="tree">
        <path d="M0 0Q-6-39 2-79" stroke="currentColor" stroke-width="4" />
        <path
          d="M2-74Q-31-71-35-43Q-38-76-9-78Q-25-87-44-76Q-26-97-5-84Q-22-100-35-99Q-8-106 2-86Q7-111 27-111Q12-104 9-87Q32-104 46-89Q22-93 8-78Q45-87 47-59Q30-78 10-73Q28-64 20-44Q15-66 2-74"
        />
      </g>
    </defs>
    <use href="#arch" fill="url(#senja)" />
    <use
      href="#arch"
      stroke="#eac07b"
      stroke-width="1.3"
      transform="translate(-12 -10) scale(1.047)"
    />
    <use
      href="#arch"
      stroke="#eac07b"
      stroke-dasharray="2 5"
      opacity=".7"
      transform="translate(-24 -19) scale(1.094)"
    />
    <use href="#star" x="100" y="72" />
    <use href="#star" x="415" y="47" />
    <use href="#star" transform="translate(431 72) scale(.53)" />
    <use href="#star" transform="translate(126 46) scale(.6)" />
    <g clip-path="url(#window)">
      <circle cx="206" cy="139" r="43" fill="#ffedae" />
      <g stroke="#fff5d4" stroke-linecap="round" opacity=".65">
        <path d="M125 135H186M295 105H373M323 113H364M172 155H237M110 128H161" stroke-width="3" />
      </g>
      <path
        d="M236 78Q244 75 249 82Q252 73 260 74M277 93Q282 91 285 96Q289 89 294 89M289 64Q295 62 300 67Q302 60 309 60"
        stroke="#155f53"
        stroke-width="2"
        stroke-linecap="round"
      />
      <path d="M80 177Q143 156 207 200T358 168Q401 150 430 193V310H80Z" fill="#6ca486" />
      <path d="M80 181Q146 165 226 226Q308 222 436 164V310H80Z" fill="#388778" />
      <g fill="#176558" color="#176558">
        <use href="#minaret" x="342" y="241" />
        <use href="#minaret" transform="translate(175 243) scale(.76)" />
        <path d="M91 212H130V199L144 193L158 199V210H199V240H300V213H350V201H378V217H425V310H85Z" />
      </g>
      <path
        d="M193 230Q172 190 222 165Q252 151 259 136Q266 151 296 165Q346 190 325 230Z"
        fill="#ffe5a7"
      />
      <path d="M259 136Q267 150 296 165Q346 190 325 230H277Q304 202 259 136" fill="#dea75b" />
      <path d="M259 140V119" stroke="#ffe4a2" stroke-width="3" />
      <path d="M260 104A9 9 0 1 0 269 116A9 9 0 0 1 260 104" fill="#ffefb0" />
      <path d="M195 226H323V295H195Z" fill="#f7c977" />
      <path d="M185 221H333V230H185Z" fill="#fff0c2" />
      <path
        v-for="x in [216, 245, 274, 303]"
        :key="x"
        :transform="`translate(${x} 240)`"
        d="M-9 52V14Q-9 6 0 1Q9 6 9 14V52"
        fill="#095449"
      />
      <path d="M80 250Q142 213 235 265T460 211V310H80Z" fill="#08534a" />
    </g>
    <g color="#073d37" fill="#073d37">
      <use href="#tree" transform="translate(130 281) rotate(-9) scale(.91)" />
      <use href="#tree" transform="translate(380 285) rotate(12) scale(-1.1 1.1)" />
      <path d="M0 290Q73 227 188 265Q235 281 288 270Q438 216 510 290Z" />
    </g>
  </svg>
</template>
