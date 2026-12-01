import type { Closure, Difficulty, Puzzle } from './game.ts';
import { stopNames } from './puzzles.ts';

export type Chapter = { name: string; rule: string };
const PER_CHAPTER = 6;
export const chapters: Chapter[] = [
  { name: 'First Gear', rule: 'Visit every ★ before you run out of moves.' },
  { name: 'One Way', rule: 'Lines with arrows only run one way.' },
  { name: 'Rush Hour', rule: 'Numbered lines close after that many moves.' },
  { name: 'Crosstown', rule: 'Watch the arrows and the closing lines.' },
  { name: 'Last Matatu', rule: 'Six errands, arrows and closing lines.' },
];

type Row = [
  title: string,
  // Stops from left to right, top to bottom: 3×3, 4×3 or 4×4.
  grid: string,
  lines: string,
  errands: string,
  budget: number,
  // "AB" only runs from A to B.
  oneWay: string,
  // "AB4" closes the A–B line after four moves.
  closures: string,
];

// Networks found by scripts/find-levels.ts (seed 2026), easiest first.
// prettier-ignore
const rows: Row[] = [
  ['Doors open', 'CLHMBJTPD', 'HB TP LH CL HJ LB BT BD JD CM MT', 'BCM', 5, '', ''],
  ['Short hop', 'LCHTJPDMB', 'JD MB PM HP HJ JP CJ JM CH CT LT', 'CPL', 6, '', ''],
  ['Side street', 'HMTLPDCBJ', 'PD MT DB CB HL PC HM HP TD LC BJ', 'LPM', 5, '', ''],
  ['Second stage', 'LPCJBTMDH', 'JB DH JD CT LB LJ TH PB MD JM', 'JCMH', 6, '', ''],
  ['Round the corner', 'DLTJPMHCB', 'JP JH LP HC TM JC TP MB DJ CB', 'LPMJ', 6, '', ''],
  ['Full tank', 'HCJMBPLDT', 'PT BD JB CJ DT HC MB HB MD LD', 'MLBP', 7, '', ''],

  ['Follow the arrow', 'BJPMCTHLD', 'HL PT PC JP MC BJ BM TD CL', 'DMBJ', 7, 'PC BJ', ''],
  ['Wrong turn', 'LCPTBHDMJ', 'CH PH DM BJ BH TD LB CP BM TB', 'LJDM', 7, 'BM TD', ''],
  ['No U-turn', 'BTLJDMHPC', 'TM PC BJ BT LM JD DH TL DP', 'CDLB', 8, 'TM LT', ''],
  ['Against the flow', 'JDHMLBPTC', 'DB BT JL JD BC LP PT DH TC MP ML HB', 'HJCM', 8, 'TP LJ BD', ''],
  ['Point of no return', 'TDHBPLMCJ', 'DL BC DB DH HL LC PC TD CJ PL TB MC', 'BPMJ', 8, 'LC BC PC', ''],
  ['Up and over', 'JTPMCLHBD', 'TL JT HB BD MC CL JM TP LD PL CH', 'BMPC', 9, 'DL CH CM', ''],

  ['The clock is ticking', 'KLCSHMTBGDJP', 'KH MD LC HM CB TP GD LM MG KL SB KM TJ TB', 'CJLP', 9, '', 'KM6 LC4'],
  ['Quick, hop on', 'PKGDSBTMHJCL', 'PB SJ KG DM GB TC GD DT CL JC PS SB HJ', 'BDJL', 9, '', 'PS5 SJ2'],
  ['Closing time', 'BKTJCGLMDHPS', 'LM KG PS BG LP BK GD TM TG TJ GL HP MP CD', 'PHSJ', 9, '', 'LP2 PS5'],
  ['Narrow window', 'BLCMDHJTPKGS', 'GS BD DK CM HK LC KG MJ BH JT LH MT PK CH HJ BL', 'JHPDS', 10, '', 'BD3 KG7'],
  ['Morning rush', 'SBMTPLJDHKGC', 'BM TJ PK MT JC JG MJ GC SP JD LG KG PH BL ML SB', 'CPHJM', 10, '', 'PH6 TJ3'],
  ['Gridlock', 'DTMCHKBLGPSJ', 'TM LJ MC PS BS DT CL DK GP HG SJ KP KG MK', 'KDCJB', 10, '', 'CL5 MK2'],

  ['Mixed signals', 'PSJGTKBHLMDC', 'DC BM PT JG HD JB SJ MD KL KB BH SB JH SK ST HC KM', 'SGJLM', 10, 'SK BM', 'JG7 KM3'],
  ['The long way round', 'SHMLGDCJPKBT', 'SD SG BT CB DB LJ LC GD HM CT HC DC PK DP MC', 'SKBCH', 11, 'CM HC', 'CT5 PK7'],
  ['Missed connection', 'GCSPTJKDBMHL', 'GT SD CJ PD DH SP SK TJ DL JB CT BM KM TB JM CK MH', 'CLPBJ', 11, 'DS SK', 'MH4 JM2'],
  ['Detour ahead', 'HMDPCBSGJLTK', 'HB JL MD TK PS SG MS MB GT PG LT BS CB BL', 'JBMHG', 11, 'TG TL', 'HB4 BL8'],
  ['Tight schedule', 'GTMKHCPLDJBS', 'HD CB PS DJ GH PB CJ TP PL MP KL ML CD GT', 'GKBJP', 12, 'HD CJ', 'CB3 MP8'],
  ['Both sides of town', 'MGCSDKLJHTBP', 'CL KB SJ MG GK HT CJ LJ DK BP MK LP TB MD', 'LSPDB', 12, 'JL JS', 'TB9 DK2'],

  ['Lights out', 'KGUBSHDALPMJNOCT', 'HL GU DP JT PC BD MC LN HP DA GH HD PO KG CT PN LP SH KH OC AM', 'MLNHJG', 12, 'TC PC PO', 'DA7 GH7 OC6'],
  ['Midnight express', 'DPSKBOCUGMJNTLAH', 'KU NA CJ SK ML DO NH CU JL AH OC PO JN BG UN LA DB CN SO TL MT', 'HPLKMO', 13, 'JL UC BG', 'CJ8 UN5 SK9'],
  ['Empty streets', 'ONPLSDMKTHBAGJCU', 'SD DT MK BJ PD KA PK TG MH JC CU KB PL ND GJ BA OS DM BC', 'BPGNSC', 13, 'PL BA DS', 'KB2 ND6 TG5'],
  ['One more fare', 'MNOHTLSKJGABUDCP', 'OS HK AB JD NT CP GC MT LA AP SB AC OL LG NL NO SK UD LJ', 'ADCSKJ', 13, 'LG SK CA', 'UD4 SB9 LA8'],
  ['Final call', 'JGMUKHATSODBCNLP', 'KS KO DP DB KH OD DL SC JK ON HO AD JH SO MU GM SN MT TB LP AT DN', 'ASBCUH', 14, 'AT LD SO', 'KS10 MT8 ON4'],
  ['One stop left', 'SBUATLNOMCPKGJHD', 'SL BN SB TC AO MJ JH AN TL KH LP MG LN BU KD MC CH CP UA ST NK NO', 'AKGNMD', 14, 'MC AU LT', 'KH2 BN2 NO5'],
];

const pair = (text: string): [string, string] => [text[0]!, text[1]!];
const split = (text: string) => (text ? text.split(' ') : []);
const spot = (index: number, count: number) =>
  count === 4 ? 45 + index * 90 : 60 + index * 120;
const difficultyFor = (index: number): Difficulty =>
  index < 3
    ? 'Easy'
    : index < 6
      ? 'Medium'
      : index < 12
        ? 'Hard'
        : index < 24
          ? 'Expert'
          : 'Master';

export const levels: Puzzle[] = rows.map(
  ([title, grid, lines, errands, budget, oneWay, closures], index) => {
    const columns = grid.length === 9 ? 3 : 4;
    const rowCount = grid.length / columns;
    const closing = split(closures).map(
      (text): Closure => ({ edge: pair(text), after: Number(text.slice(2)) })
    );
    return {
      id: `L${String(index + 1).padStart(2, '0')}`,
      level: index + 1,
      title,
      difficulty: difficultyFor(index),
      start: 'T',
      budget,
      note: '',
      stops: [...grid].map((id, at) => ({
        id,
        name: stopNames[id]!,
        x: spot(at % columns, columns),
        y: spot(Math.floor(at / columns), rowCount),
      })),
      edges: split(lines).map(pair),
      errands: [...errands],
      ...(oneWay && { oneWay: split(oneWay).map(pair) }),
      ...(closing.length > 0 && { closures: closing }),
    };
  }
);

export const chapterFor = (level: number): Chapter =>
  chapters[Math.floor((level - 1) / PER_CHAPTER)]!;
export const levelsIn = (chapter: number): Puzzle[] =>
  levels.slice(chapter * PER_CHAPTER, (chapter + 1) * PER_CHAPTER);
export const levelAt = (level: unknown): Puzzle | undefined =>
  levels.find((p) => p.level === level);

/** The newest level a player can open: one past their highest finish. */
export const unlockedLevel = (stars: Record<string, number>): number => {
  const finished = levels.filter((p) => stars[p.id]).map((p) => p.level ?? 0);
  return Math.min(levels.length, Math.max(0, ...finished) + 1);
};
