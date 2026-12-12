import type { CSSProperties } from "react";

const path = "M425 800C481 756 505 711 496 662S470 586 491 545C523 484 587 465 640 432Q671 413 673 386L748 391Q761 423 721 450C676 481 598 502 629 559C658 613 641 701 716 746Q760 777 841 800Z";
const petals = [0, 72, 144, 216, 288];
const lanterns = [
  [548, 245, 20, "#ffbd70"], [591, 173, 15, "#f6a0ad"], [655, 205, 19, "#ffca76"],
  [746, 135, 14, "#afe2a6"], [809, 224, 26, "#ffc376"], [852, 308, 19, "#ffa261"],
  [873, 166, 16, "#a8c9fb"], [915, 257, 21, "#f9a4c4"], [460, 163, 13, "#ffe193"],
] as const;

function FlowerBed({ x, y, scale = 1, flower }: { x: number; y: number; scale?: number; flower: "orchid" | "mali" | "lanthom" }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M-91 8Q-92-9-67-11Q-74-37-43-32Q-35-57-10-42Q8-65 30-40Q55-52 60-27Q92-29 86-7Q116-2 99 15Q55 38-42 29Q-93 26-91 8Z" fill="var(--gw-leaf)" />
      <path d="M-88 16Q-55 12-55-1Q-27 21-15 4Q12 21 29 5Q51 17 70 0Q82 12 96 10M-60-15q9-8 18 2m17-16q9-5 17 4m34-7q13-8 22 5m16 9q8-5 13 0" fill="none" opacity=".55" />
      {[[-68, 3, 21], [-49, -19, 24], [-31, 11, 25], [-16, -28, 29], [8, -9, 25], [28, -34, 24], [43, 9, 28], [59, -14, 24], [79, 3, 21]].map(([a, b, d]) => (
        <use key={a} className="garden-bloom" href={`#garden-${flower}`} x={a - d / 2} y={b - d / 2} width={d} height={d} />
      ))}
    </g>
  );
}

export default function GardenMural() {
  return (
    <svg className="garden-mural" viewBox="0 0 1200 800" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="garden-sky" x2="0" y2="1">
          <stop stopColor="var(--gw-sky)" /><stop offset="1" stopColor="var(--gw-horizon)" />
        </linearGradient>
        <radialGradient id="garden-water" cx=".53" cy=".34" r=".69">
          <stop stopColor="var(--gw-water-light)" /><stop offset="1" stopColor="var(--gw-water)" />
        </radialGradient>
        <linearGradient id="garden-paper" x2="0" y2="1">
          <stop stopColor="currentColor" /><stop offset=".8" stopColor="#fff0ad" /><stop offset="1" stopColor="#ffbd68" />
        </linearGradient>
        <linearGradient id="garden-ground" x2="0" y2="1">
          <stop stopColor="var(--gw-meadow-light)" /><stop offset="1" stopColor="var(--gw-meadow)" />
        </linearGradient>
        <pattern id="garden-tiles" width="13" height="8" patternUnits="userSpaceOnUse" patternTransform="skewX(-19)">
          <path d="M0 0H13M6.5 0v4M0 4H13M0 4v4M13 4v4" fill="none" stroke="var(--pv-gold)" opacity=".62" strokeWidth=".75" />
        </pattern>
        <clipPath id="garden-path"><path d={path} /></clipPath>
        <symbol id="garden-mali" viewBox="-12 -12 24 24">
          <path d="M0-10Q4-8 3-3Q9-6 10-1Q7 3 3 2Q8 6 4 9Q0 8 0 4Q-4 10-8 7Q-9 4-4 1Q-11 0-9-5Q-4-7-2-3Q-4-8 0-10Z" fill="#fff9e6" stroke="#b08b61" strokeWidth=".65" /><circle r="1.7" fill="#e9bb5a" stroke="none" />
        </symbol>
        <symbol id="garden-lanthom" viewBox="-12 -12 24 24">
          {petals.map((turn) => <path key={turn} transform={`rotate(${turn})`} d="M0 1C-5-3-7-9-3-10C2-12 6-7 1-1Z" fill="#fff5de" stroke="#c6996c" strokeWidth=".65" />)}
          <path d="M-4-2Q1-5 4 0Q1 5-3 3Z" fill="#f2c65b" stroke="none" />
        </symbol>
        <symbol id="garden-orchid" viewBox="-13 -21 26 42">
          <path d="M0 20Q-2 0 6-19M0 14Q-9 2-12 5Q-11 15 0 16M0 17Q6 6 12 7Q9 17 0 19" fill="var(--gw-leaf-light)" stroke="#5d7762" strokeWidth="1" />
          {[[-4, -2, -18], [6, -8, 24], [3, -15, -12]].map(([x, y, a]) => (
            <g key={y} transform={`translate(${x} ${y}) rotate(${a})`} stroke="#91436f" strokeWidth=".7">
              <path d="M0-2Q-4-10-6-4Q-9 0-2 1Q-6 6 0 5Q5 7 3 2Q10 1 7-3Q4-7 0-2Z" fill="var(--gw-orchid)" />
              <path d="M-2 0Q0-3 3 0L1 4Z" fill="#faacd0" /><circle r="1" fill="#ffe4a0" stroke="none" />
            </g>
          ))}
        </symbol>
        <symbol id="garden-lotus" viewBox="-26 -21 52 42">
          <path d="M3 11 22 4C13-5-23-1-24 8C-27 18-3 24 15 18Q24 16 24 11Z" fill="var(--gw-leaf-light)" stroke="#598375" />
          <path d="M3 11-13 9m16 2-6 6m6-6 7 6" stroke="#598375" fill="none" opacity=".7" />
          <g stroke="#a95779" strokeWidth=".9">
            <path d="M0 9Q-14 6-19-9Q-8-7-4-2Q-8-14 0-20Q8-14 5-2Q12-10 19-9Q14 7 0 9Z" fill="#f5a9c5" />
            <path d="M0 8Q-15 11-21-1Q-12-3-5 3Q-7-6 0-12Q7-6 5 3Q12-3 21-1Q15 11 0 8Z" fill="#ffd2df" /><path d="M-7 6Q0 0 7 6Q1 11-7 6Z" fill="#f6cf70" />
          </g>
        </symbol>
        <symbol id="garden-shower" viewBox="-11 0 22 44">
          <path d="M1 0Q-5 18 4 43M0 10l-7 6m7 1 7 4M0 24l-5 4m7 2 6 4" fill="none" stroke="#a88541" />
          <path d="M-10 14q3-5 6 0 0 5-4 5t-2-5m13 5q4-5 7 0 1 5-4 5t-3-5m-11 8q3-5 6-1 0 6-4 6t-2-5m13 6q4-4 6 0 0 5-4 5t-2-5m-4 5q3-3 5 0 2 5-2 6t-3-6" fill="#f6cd57" stroke="#b68945" strokeWidth=".65" />
        </symbol>
        <symbol id="garden-bough" viewBox="-50 -40 100 80">
          <path d="M-43 14Q-59-3-41-12Q-44-31-23-28Q-11-46 6-31Q23-43 35-26Q54-25 46-8Q59 7 42 17Q46 35 23 32Q12 46-4 30Q-27 42-32 26Q-49 30-43 14Z" fill="currentColor" />
          <path d="M-35 16Q-9 13 18-14M-17 11Q-32 4-29-8Q-19-5-17 11ZM-3 5Q-4-10 5-14Q10-6-3 5ZM8 1Q23-6 30 1Q21 11 8 1ZM20-14Q19-24 29-25Q36-16 20-14Z" fill="var(--gw-leaf-light)" opacity=".64" />
        </symbol>
        <symbol id="garden-cloud" viewBox="0 0 230 86">
          <path d="M0 63Q44 60 58 45Q49 21 73 18Q89 15 98 28Q93 6 119 4Q145 1 155 26Q171 11 189 24Q204 34 199 47Q223 42 229 58Q213 75 174 74Q157 86 135 76Q117 91 89 72Q55 77 0 63Z" fill="var(--gw-cloud)" />
          <path d="M29 63Q82 65 86 47Q88 34 76 34Q66 36 70 43M94 61Q108 78 125 66Q140 54 131 41Q121 28 109 40Q103 51 115 56Q123 58 123 49M148 68Q178 70 183 49Q186 34 173 34Q161 37 166 48Q170 53 176 47M197 61q14 1 25-4" fill="none" />
        </symbol>
        <symbol id="garden-star" viewBox="-10 -10 20 20">
          <path d="M0-10Q1-1 10 0Q1 1 0 10Q-1 1-10 0Q-1-1 0-10Z" fill="currentColor" stroke="none" />
        </symbol>
      </defs>

      <rect width="1200" height="800" fill="url(#garden-sky)" />
      <g className="garden-day" transform="translate(804 119)">
        <circle r="58" fill="none" stroke="#e8ab77" opacity=".55" /><circle r="47" fill="#ffe3a3" stroke="#d7a367" />
        {Array.from({ length: 16 }, (_, i) => <path key={i} d="M0-56Q-4-68 0-76Q4-68 0-56Z" fill="#f6d79d" stroke="#d7a367" transform={`rotate(${i * 22.5})`} />)}
      </g>
      <g className="garden-night" color="#ffe7af">
        <path d="M794 79a43 43 0 1 1-36 67 39 39 0 0 0 36-67Z" fill="currentColor" className="garden-moon" />
        {Array.from({ length: 80 }, (_, i) => {
          const x = (137 * i + 83) % 1197, y = 16 + (43 * i + 71) % 289;
          return i % 4 === 0 ? <use key={i} href="#garden-star" x={x} y={y} width="10" height="10" /> : <circle key={i} cx={x} cy={y} r={i % 3 ? 1 : 1.6} fill="currentColor" opacity={i % 3 ? .55 : .85} />;
        })}
      </g>
      <g stroke="var(--gw-line)" opacity=".7">
        <use href="#garden-cloud" x="245" y="94" width="283" height="106" />
        <use href="#garden-cloud" x="912" y="89" width="235" height="88" />
        <use href="#garden-cloud" x="525" y="194" width="147" height="55" opacity=".65" />
        <use href="#garden-cloud" x="726" y="187" width="178" height="67" opacity=".76" />
      </g>
      <g stroke="var(--gw-line)" strokeWidth="1.2">
        <path d="M0 343Q109 275 218 297T376 305Q471 251 563 297T713 283Q816 236 923 284T1200 251V448H0Z" fill="var(--gw-hill)" />
        <path d="M0 372Q123 314 200 343T345 344Q413 321 487 344T632 340Q702 307 778 331T903 327Q988 288 1045 326T1200 316V473H0Z" fill="var(--gw-hill-near)" />
        <path d="M336 344q61-17 113-2m294-12q33 0 74 9m124-16q57-20 101 2" fill="none" opacity=".43" />
        <path d="M0 400Q117 367 237 386T463 385Q557 366 646 388T826 378Q943 355 1056 387T1200 372V800H0Z" fill="url(#garden-ground)" />
        {Array.from({ length: 30 }, (_, i) => <use key={i} href="#garden-bough" x={i * 43 - 21} y={339 + (i * 13) % 36} width={53 + i % 5 * 4} height="56" color={i % 3 ? "var(--gw-hill-near)" : "var(--gw-leaf)"} opacity=".83" />)}
        <path d="M432 426Q421 397 373 386l18-6q56 14 67 43t63 44l-35 22q-41-25-54-63Z" fill="var(--gw-stone)" />
      </g>

      {/* Golden shower tree and the flower-draped gateway. */}
      <g stroke="var(--gw-line)" strokeLinejoin="round">
        <path d="M951 411Q964 364 941 323L918 299L946 314 953 280 960 319 997 288 972 331Q963 376 977 410Z" fill="var(--gw-bark)" />
        {[[880, 265, 100], [924, 248, 110], [965, 256, 105], [908, 282, 89], [983, 280, 90]].map(([x, y, s]) => <use key={x} href="#garden-bough" x={x} y={y} width={s} height={s * .75} color="var(--gw-shower-tree)" />)}
        {Array.from({ length: 20 }, (_, i) => <use key={i} className="garden-bloom" href="#garden-shower" x={895 + i * 8.3} y={303 + (i * 17) % 29} width={12 + i % 3 * 2} height={24 + i % 4 * 5} />)}
        <path d="M377 425H397V389Q398 343 431 330Q464 344 465 389V424H485V375Q485 344 453 318L431 293 409 318Q377 344 377 375Z" fill="var(--gw-gable)" strokeWidth="2" />
        <path d="M370 377Q392 353 406 322Q417 302 431 294Q445 302 456 322Q470 353 492 377Q471 375 452 348L431 322 410 348Q391 375 370 377Z" fill="var(--pv-roof2)" />
        <path d="M372 374Q395 346 407 319Q418 298 431 294Q442 299 455 319Q467 346 490 374M380 418H396M466 418H481" fill="none" stroke="var(--pv-gold)" strokeWidth="4" />
        <path d="M427 296Q433 287 432 275Q442 282 435 298M375 374Q365 370 366 360Q373 363 378 369M488 373Q497 368 496 359Q490 362 486 368" fill="var(--pv-gold)" />
        <path d="M385 419Q367 394 390 362Q410 354 406 339M478 416Q495 396 475 374Q454 367 455 345" fill="none" stroke="var(--gw-leaf)" strokeWidth="7" />
        {[[385, 412], [381, 393], [388, 371], [402, 355], [408, 339], [480, 413], [484, 394], [477, 378], [463, 362], [453, 345]].map(([x, y], i) => <use key={x} className="garden-bloom" href={i % 3 ? "#garden-mali" : "#garden-orchid"} x={x - 9} y={y - 10} width="18" height="20" />)}
      </g>

      <g stroke="var(--gw-line)" strokeLinejoin="round">
        <path d={path} fill="var(--gw-stone)" strokeWidth="4" />
        <g clipPath="url(#garden-path)">
          <path d="M394 792Q569 764 859 797M446 746Q572 728 772 745M478 700Q550 682 717 698M478 652Q553 636 688 646M480 605Q566 593 662 602M475 558Q549 551 658 555M497 517Q569 509 654 517M542 483Q623 476 689 486M598 450Q663 449 731 455M643 422Q700 419 757 425M662 398Q713 398 761 402M544 781l28-45m106 41-24-45m-174 1 20-37m75 38 8-42m88 45-14-42m-93 0-8-45m67 47-12-53m-92 2 4-46m45 44-1-45m63 45-12-44m-58 0 13-44m-83 43 8-45m116 44-3-43m-86 0 30-43m37 39 12-38m-27 0 26-35m47 36 6-36m-21 0 22-33m27 34 13-34m-25 1 23-28M744 419l3-20" fill="none" stroke="var(--gw-stone-line)" strokeWidth="3" />
          <path d="M477 737Q518 733 542 736m-7-40 24-2m31-44 27-1m-83-46 19-2m15-46 23-1m19-38 17-2m-5-31 13-1m35-29 23 1m-6-32 15 1" fill="none" stroke="var(--gw-stone-light)" strokeWidth="3" strokeLinecap="round" />
          <g opacity=".38" className="garden-projection">
            {[[568, 730, 35], [657, 681, 29], [508, 616, 28], [602, 596, 22], [593, 529, 22], [704, 446, 18], [680, 406, 13]].map(([x, y, s], i) => <use key={x} className="garden-bloom" href={i % 2 ? "#garden-mali" : "#garden-lanthom"} x={x} y={y} width={s} height={s} transform={`translate(0 ${y * .42}) scale(1 .58)`} />)}
          </g>
        </g>
      </g>

      {/* Sala: the back colonnade is visible through the front, below two tiled roof tiers. */}
      <g stroke="var(--gw-architecture)" strokeWidth="1.5" strokeLinejoin="round">
        <ellipse cx="705" cy="406" rx="142" ry="15" fill="var(--gw-shadow)" stroke="none" />
        <path d="M585 387 630 368H778L816 386V399L779 412H585Z" fill="var(--pv-base2)" />
        <path d="M585 387 630 368H778L816 386 779 397H585Z" fill="var(--pv-base)" />
        <path d="M620 374 646 361H770L794 372 767 385H620Z" fill="var(--gw-cream)" />
        <path d="M620 374H767V385H620ZM767 374l27-9v7l-27 13Z" fill="var(--pv-base)" />
        <path d="M637 309H772V354H637Z" fill="var(--gw-shadow)" opacity=".65" />
        <path d="M624 349H793V365H624Z" fill="var(--gw-gable)" />
        <path d="m626 351 14 12 14-12 14 12 14-12 14 12 14-12 14 12 14-12 14 12 14-12 14 12 12-12" fill="none" stroke="var(--pv-gold)" />
        {[636, 680, 763, 787].map((x, i) => <g key={x} transform={`translate(${x} ${i === 0 || i === 3 ? 0 : 6})`}>
          <path d="M-8 317H8L6 327V364L10 369V374H-10V369L-6 364V327Z" fill="var(--gw-cream)" />
          <path d="M-8 323H8M-10 369H10M1 328V364" fill="none" stroke="var(--pv-gold)" />
        </g>)}
        <path d="M675 381H745L756 390H669ZM669 390H756L764 399H660ZM660 399H764L775 408H650Z" fill="var(--gw-cream)" />
        <path d="M598 316H811L802 327H606Z" fill="var(--pv-beam)" />
        <path d="M588 313Q624 296 644 267L752 266Q780 303 823 314L812 320H596Z" fill="var(--pv-roof2)" />
        <path d="M588 313Q624 296 644 267L752 266Q780 303 823 314L812 320H596Z" fill="url(#garden-tiles)" />
        <path d="M566 295Q597 288 624 261Q650 237 674 244L732 246Q758 271 799 292L816 291 805 301H575Z" fill="var(--pv-roof)" />
        <path d="M566 295Q597 288 624 261Q650 237 674 244L732 246Q758 271 799 292L816 291 805 301H575Z" fill="url(#garden-tiles)" />
        <path d="M628 320Q661 290 678 260L702 239 725 260Q751 304 793 320Z" fill="var(--gw-gable)" stroke="var(--pv-gold)" strokeWidth="3" />
        <path d="M648 314Q673 290 687 266L702 252 718 267Q738 298 766 314Z" fill="none" stroke="var(--pv-gold)" />
        <path d="M667 308Q685 304 687 288Q697 293 693 304Q704 297 702 274Q717 287 711 302Q722 298 726 290Q729 303 745 308Q733 314 718 311L705 316 691 312Q675 316 667 308Z" fill="var(--pv-gold)" />
        <path d="M701 240Q735 236 748 246M565 295Q599 290 624 261Q655 231 702 239Q716 254 725 260Q752 302 794 321M625 321Q659 292 678 260L702 239M588 313 572 301M794 321 824 314M767 293Q797 296 814 292" fill="none" stroke="var(--pv-gold)" strokeWidth="3" />
        <path d="M696 242Q705 233 701 216Q713 225 707 241ZM567 299Q553 294 555 281Q564 282 572 294ZM627 322Q611 322 613 309Q620 315 634 314ZM795 322Q809 320 808 307Q801 312 788 315ZM816 299Q831 291 828 281Q821 288 811 291ZM747 246Q754 240 753 231Q763 236 755 248Z" fill="var(--pv-gold)" />
        <path d="M598 322h21m174 3h12m-167 1h142m-187 70h56m127 7 37-12" fill="none" stroke="var(--pv-gold)" />
      </g>

      <g className="garden-night">
        {lanterns.map(([x, y, s, color], i) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${s / 24})`} color={color}>
            <g className="garden-lantern" style={{ "--drift": `${i % 2 ? 19 : -21}px`, "--duration": `${12 + i % 5 * 2}s`, "--delay": `${-i * 3}s` } as CSSProperties}>
              <path d="M-10-12Q0-17 10-12L8 10Q0 14-8 10Z" fill="url(#garden-paper)" stroke={color} strokeWidth=".65" />
              <path d="M-5-12-4 9M5-12 4 9M-9-7Q0-4 9-7M-9 4Q0 7 9 4" fill="none" stroke="#b17052" strokeWidth=".65" opacity=".56" />
              <ellipse cy="10" rx="7.8" ry="2.5" fill="#ae704b" /><path d="M-2 10Q0 2 2 10Z" fill="#fff8c7" />
            </g>
          </g>
        ))}
      </g>

      {/* Foreground: banyan-like silhouette, lotus pool and layered planting. */}
      <g stroke="var(--gw-line)" strokeWidth="1.4" strokeLinejoin="round">
        <path d="M174 637Q225 598 226 529Q226 442 200 376L163 298 185 299 223 365Q218 301 184 245L193 204 243 343Q279 267 327 244L344 245Q277 304 260 371Q288 347 316 344L367 296 374 299Q350 344 323 359Q281 366 262 407Q255 488 268 564Q274 604 319 629Q281 633 252 608Q242 633 225 645Q230 630 228 615Q205 638 174 637Z" fill="var(--gw-bark)" />
        <path d="M233 598Q249 553 240 487Q224 400 242 375Q269 299 316 267M256 597Q241 534 253 447M216 374l18 37m27-25q17-28 42-30M193 629q27-13 35-41" fill="none" stroke="var(--gw-wood-light)" strokeWidth="3" />
        {[[14, 20, 265], [103, 45, 277], [212, 19, 245], [283, 79, 218], [20, 166, 234], [94, 139, 251], [184, 107, 235], [274, 164, 174], [154, 207, 176], [64, 234, 162], [224, 206, 148]].map(([x, y, s], i) => <use key={x} href="#garden-bough" x={x} y={y} width={s} height={s * .8} color={i % 3 === 0 ? "var(--gw-leaf-light)" : "var(--gw-leaf)"} />)}
        <path d="M290 283Q377 260 410 212M319 276q35 4 57 16M348 263q9-15 11-30m12 16q17 0 30-5" fill="none" stroke="var(--gw-wood-light)" strokeWidth="2" />
        {[[347, 229, -13], [378, 228, 24], [383, 280, 42], [401, 213, 29], [413, 201, 60], [402, 244, 60], [342, 282, 99]].map(([x, y, a]) => <path key={x} transform={`translate(${x} ${y}) rotate(${a})`} d="M0 11Q-12-3 0-11Q11-4 0 11Z" fill="var(--gw-leaf-light)" />)}
        <path d="M761 613C753 557 808 532 880 532C938 532 1027 552 1062 599C1097 652 1034 711 934 721C850 726 765 690 761 613Z" fill="var(--gw-pond-rim)" strokeWidth="3" />
        <path d="M777 611C770 569 813 545 884 545C946 544 1022 566 1048 607C1072 649 1024 692 933 707C856 718 784 677 777 611Z" fill="url(#garden-water)" strokeWidth="2" />
        <path d="M800 593q26-13 58-12m-61 44q17 11 47 12m-28 18q33 17 77 16m54-96q26 3 44 14m-27 70q38-9 60-32m-86 62q34-4 60-17m-113-74q15-5 37-3m-31 51q31 5 59-4m-46 35q21 2 44-3" stroke="var(--gw-water-light)" strokeWidth="2.4" opacity=".76" fill="none" strokeLinecap="round" />
        {[[798, 598, 60], [861, 568, 46], [857, 636, 72], [950, 590, 64], [978, 636, 60], [907, 656, 53], [801, 632, 36]].map(([x, y, s]) => <use key={x + y} className="garden-bloom" href="#garden-lotus" x={x} y={y} width={s} height={s * .8} />)}
        <path d="M1016 653q-19-50-14-67 13 14 20 50 0-37 14-45 3 23-6 50 16-23 32-27-9 26-46 39ZM793 665q-31-13-41-39 14 7 28 23-14-28-10-47 15 10 19 39 5-24 17-33 0 31-13 57Z" fill="var(--gw-leaf)" />
        {Array.from({ length: 39 }, (_, i) => {
          const x = (i * 109 + 29) % 1210, y = 417 + (i * 89) % 365;
          return x > 430 && x < 820 || x > 820 && x < 1065 && y > 527 && y < 728 ? null : <path key={i} transform={`translate(${x} ${y}) scale(${.65 + y / 1250})`} d="M-13 4q6-10 12-2-2-6 1-13 6 7 5 13 5-6 11-4-3 7-9 9" fill="none" opacity=".55" />;
        })}
        <FlowerBed x={296} y={475} scale={.85} flower="mali" />
        <FlowerBed x={412} y={522} scale={.71} flower="orchid" />
        <FlowerBed x={849} y={448} scale={.72} flower="mali" />
        <FlowerBed x={770} y={498} scale={.65} flower="lanthom" />
        <FlowerBed x={1092} y={509} scale={1.04} flower="lanthom" />
        <FlowerBed x={144} y={571} scale={1.36} flower="orchid" />
        <FlowerBed x={360} y={591} scale={1.02} flower="lanthom" />
        <FlowerBed x={705} y={551} scale={.66} flower="orchid" />
        <FlowerBed x={47} y={692} scale={1.55} flower="mali" />
        <FlowerBed x={317} y={702} scale={1.43} flower="mali" />
        <FlowerBed x={417} y={779} scale={1.03} flower="orchid" />
        <FlowerBed x={209} y={794} scale={1.56} flower="orchid" />
        <FlowerBed x={810} y={756} scale={1.02} flower="mali" />
        <FlowerBed x={1005} y={792} scale={1.54} flower="orchid" />
        <FlowerBed x={1160} y={724} scale={1.3} flower="mali" />
      </g>
    </svg>
  );
}
