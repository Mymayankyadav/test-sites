import {mkdirSync,writeFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=join(dirname(fileURLToPath(import.meta.url)),'pages','images');
mkdirSync(root,{recursive:true});
const paper='#f4f1e9',ink='#173b49',teal='#5f8e87',rust='#c76d42',yellow='#e8c66b';
const line=`stroke="${ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"`;
const wrap=(name,w,h,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${name}"><rect width="${w}" height="${h}" fill="${paper}"/>${body}</svg>`;
const write=(name,w,h,title,body)=>writeFileSync(join(root,name),wrap(title,w,h,body));
const person=(x,y,s,color)=>`<g transform="translate(${x} ${y}) scale(${s})"><circle cx="0" cy="-52" r="12" fill="${ink}"/><path d="M-15-33q15-12 30 0l6 41h-42Z" fill="${color}"/><path d="M-9 8l-5 37M9 8l7 37" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round"/></g>`;
const tree=(x,y,s=1)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 10v-102m0 37-34-27m34 8 28-32" fill="none" stroke="${ink}" stroke-width="5"/><path d="M-65-89q-14-43 28-53 17-45 55-27 49-3 49 42 44 35 7 64-42 28-62 0-51 20-77-26Z" fill="${teal}"/><path d="M0 10v-86m0 21-27-20m27 6 23-22" fill="none" stroke="${ink}" stroke-width="5"/><path d="M-36 14h72" stroke="${ink}" stroke-width="4"/></g>`;

write('office-mark.svg',450,128,'Nagar Seva. Common Ground office.',`
 <circle cx="57" cy="55" r="43" fill="${yellow}"/>
 <path d="M23 95V46h68v49M39 95V67a18 18 0 0 1 36 0v28M18 103h78" fill="none" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>
 <path d="M23 46l34-19 34 19" fill="none" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>
 <text x="119" y="61" font-family="Arial,sans-serif" font-size="42" font-weight="700" letter-spacing="-1" fill="${ink}">Nagar Seva</text>
 <text x="122" y="94" font-family="Arial,sans-serif" font-size="22" fill="${teal}">Common Ground office</text>
`);

write('office-icon.svg',128,128,'The fictional Common Ground office mark: an open arch and a morning sun.',`
 <circle cx="64" cy="55" r="43" fill="${yellow}"/>
 <path d="M30 95V46h68v49M46 95V67a18 18 0 0 1 36 0v28M25 103h78" fill="none" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>
 <path d="M30 46l34-19 34 19" fill="none" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>
`);

write('courtyard.svg',1000,560,'A fictional town office and shared courtyard in the morning, with an open doorway, trees, a bench, and people carrying papers.',`
 <path d="M0 390Q236 347 500 385t500-11V560H0Z" fill="#e5e7dc"/>
 <circle cx="796" cy="108" r="67" fill="${yellow}"/>
 <path d="M24 160q62-32 120 0M816 70h43m20 0h21M718 210h72" fill="none" stroke="#bacdc5" stroke-width="5" stroke-linecap="round"/>
 <path d="M130 404V217h242v187Z" fill="#c4d7cf" ${line}/>
 <path d="M642 404V217h237v187Z" fill="#c4d7cf" ${line}/>
 <path d="M120 217h267m246 0h256" stroke="${ink}" stroke-width="7"/>
 <path d="M352 404V145h298v259Z" fill="#fffdf7" ${line}/>
 <path d="M333 145l168-79 168 79Z" fill="${teal}" ${line}/>
 <path d="M372 163h258" stroke="${rust}" stroke-width="9"/>
 <path d="M450 404V273a51 51 0 0 1 102 0v131Z" fill="${ink}"/>
 <path d="M450 404V273a51 51 0 0 1 51-51v182Z" fill="#35626b"/>
 <path d="M501 238v152" stroke="#a7c4ba" stroke-width="3"/>
 <circle cx="486" cy="325" r="4" fill="${yellow}"/>
 <path d="M384 197h51v113h-51Zm182 0h51v113h-51Z" fill="#d5e4dc" ${line}/>
 <path d="M410 197v113m181-113v113M384 252h51m131 0h51" fill="none" stroke="${ink}" stroke-width="3"/>
 <rect x="175" y="259" width="142" height="101" fill="#fffdf7" ${line}/>
 <path d="M175 286h142M246 259v101" fill="none" stroke="${ink}" stroke-width="4"/>
 <path d="M193 304h33m-33 17h22m39-17h41m-41 17h29" stroke="${teal}" stroke-width="4"/>
 <path d="M696 260h130v88H696Z" fill="#f0d79c" ${line}/>
 <path d="M710 283h102m-102 20h80m-80 20h58" stroke="${rust}" stroke-width="4"/>
 <path d="M432 404h139l17 25H417Z" fill="#b6c9c1" ${line}/>
 <path d="M417 430 311 540h379L588 430" fill="#e4d5bc"/>
 <path d="M429 462h146m-178 35h213m-248 35h284" stroke="#c2b496" stroke-width="3"/>
 <path d="M120 404v30H302l130-30" fill="none" stroke="${ink}" stroke-width="4"/>
 <path d="M122 383v36m77-36v36m77-36v36m-154-28h154l143-37" fill="none" stroke="${teal}" stroke-width="4"/>
 ${tree(84,421,.86)}${tree(916,435,.87)}
 <path d="M710 418h146v18H710Z" fill="${rust}" ${line}/>
 <path d="M724 436v37m119-37v37M718 394h131v17H718Z" fill="${rust}" ${line}/>
 <path d="M734 394v-15m97 15v-15" stroke="${ink}" stroke-width="5"/>
 ${person(622,435,.88,teal)}${person(372,462,.82,rust)}
 <path d="M629 415l28 8-12 41-28-8Z" fill="#fffdf7" ${line}/>
 <path d="M631 431l14 4m-18 9 15 4" stroke="${teal}" stroke-width="3"/>
 <path d="M354 452l29-12" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>
 <path d="M278 454h40l-5 38h-30Z" fill="${rust}" ${line}/>
 <path d="M297 454v-47m0 22q-28-26-31-10m31 0q29-27 34-9" fill="none" stroke="${teal}" stroke-width="7" stroke-linecap="round"/>
 <path d="M47 490h130m641 31h125M167 525h80" stroke="#bac6b9" stroke-width="3" stroke-linecap="round"/>
`);

write('neighborhood.svg',720,690,'Fictional neighborhood schematic, not to scale: Peepal Square in Ward 1 northwest; Lotus Courtyard in Ward 2 northeast; Canal Reading Room in Ward 3 southwest; Banyan Lawn in Ward 4 southeast. Paths connect all four places, and a canal runs along the south edge.',`
 <text x="34" y="43" font-family="Arial,sans-serif" font-size="32" font-weight="700" fill="${ink}">Four places, one town.</text>
 <text x="35" y="78" font-family="Arial,sans-serif" font-size="23" fill="${teal}">Fictional neighborhood · not to scale</text>
 <path d="M529 249v95H191v133m0-133V249m338 95v133" fill="none" stroke="#d9d7c7" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/>
 <path d="M529 249v95H191v133m0-133V249m338 95v133" fill="none" stroke="${paper}" stroke-width="3" stroke-dasharray="10 12" stroke-linecap="round"/>
 <g font-family="Arial,sans-serif" fill="${ink}" text-anchor="middle">
  <rect x="28" y="107" width="304" height="201" rx="16" fill="#e4e8d9"/>
  <rect x="388" y="107" width="304" height="201" rx="16" fill="#e9ddc5"/>
  <rect x="28" y="376" width="304" height="215" rx="16" fill="#dde6e3"/>
  <rect x="388" y="376" width="304" height="215" rx="16" fill="#e2e9d8"/>
  <path d="M127 224h106v-63H127Z" fill="#fffdf7" ${line}/>
  <path d="M119 232h122" stroke="${ink}" stroke-width="4"/>
  ${tree(180,223,.40)}
  <text x="180" y="264" font-size="26" font-weight="700">Peepal Square</text>
  <text x="180" y="292" font-size="21" fill="${teal}">Ward 1 · up to 120 people</text>
  <path d="M477 227V161h126v66M477 161l63-29 63 29" fill="#fffdf7" ${line}/>
  <path d="M520 227v-34a20 20 0 0 1 40 0v34" fill="${teal}" ${line}/>
  <path d="M484 230h112" stroke="${ink}" stroke-width="4"/>
  <text x="540" y="264" font-size="26" font-weight="700">Lotus Courtyard</text>
  <text x="540" y="292" font-size="21" fill="${teal}">Ward 2 · up to 40 people</text>
  <path d="M122 496v-65l58-28 58 28v65Z" fill="#fffdf7" ${line}/>
  <path d="M141 457q20-13 39 0 20-13 39 0v29q-20-11-39 0-20-11-39 0Z" fill="${yellow}" ${line}/>
  <path d="M180 458v27" stroke="${ink}" stroke-width="3"/>
  <text x="180" y="541" font-size="25" font-weight="700">Canal Reading Room</text>
  <text x="180" y="572" font-size="21" fill="${teal}">Ward 3 · up to 24 people</text>
  <ellipse cx="540" cy="479" rx="80" ry="27" fill="#b8ccb1"/>
  ${tree(540,483,.46)}
  <path d="M480 497h32m56 0h32" stroke="${ink}" stroke-width="3"/>
  <text x="540" y="541" font-size="26" font-weight="700">Banyan Lawn</text>
  <text x="540" y="572" font-size="21" fill="${teal}">Ward 4 · up to 80 people</text>
 </g>
 <path d="M0 627q180-26 360 0t360 0v63H0Z" fill="#c2d8d6"/>
 <path d="M27 654h98m36-7h67m292 8h117m27-14h38" stroke="${teal}" stroke-width="3" stroke-linecap="round"/>
 <text x="360" y="663" text-anchor="middle" font-family="Arial,sans-serif" font-size="24" fill="${ink}">South Canal</text>
`);

write('permit-stamp.svg',440,340,'An illustrated paper receipt from the fictional Common Ground office, marked received.',`
 <circle cx="222" cy="172" r="131" fill="#e3e8d9"/>
 <g transform="translate(101 35) rotate(-7 110 140)">
  <path d="M0 0h220v268l-18-8-18 8-18-8-18 8-18-8-18 8-18-8-18 8-18-8-18 8-18-8-18 8Z" fill="#fffdf7" ${line}/>
  <path d="M28 35h95m-95 19h164m-164 39h164m-164 25h141m-141 25h156m-156 25h102" stroke="#a3b8ac" stroke-width="5" stroke-linecap="round"/>
  <circle cx="169" cy="40" r="18" fill="${yellow}"/>
  <path d="M160 44V32h18v12m-14 0v-6h10v6" fill="none" stroke="${ink}" stroke-width="3"/>
 </g>
 <g transform="translate(243 206) rotate(8)">
  <rect x="-107" y="-36" width="214" height="83" rx="9" fill="${paper}" stroke="${rust}" stroke-width="4"/>
  <rect x="-98" y="-27" width="196" height="65" rx="4" fill="none" stroke="${rust}" stroke-width="2"/>
  <text x="0" y="4" font-family="Arial,sans-serif" font-size="29" font-weight="700" text-anchor="middle" letter-spacing="2" fill="${rust}">RECEIVED</text>
  <text x="0" y="28" font-family="Arial,sans-serif" font-size="15" font-weight="700" text-anchor="middle" letter-spacing="1.2" fill="${rust}">MADE-UP OFFICE</text>
 </g>
 <path d="M73 292h96m135 9h69" stroke="#bdc9bc" stroke-width="4" stroke-linecap="round"/>
`);

console.log('Wrote five original Nagar Seva illustrations.');
