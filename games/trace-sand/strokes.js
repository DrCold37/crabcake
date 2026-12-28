/* How every letter and number is printed: the shapes, in the order and direction a child writes them.
   Used by the tracing game; the printable tracing sheets use a copy (/mnt/project-files/tracing/).

   Every stroke is an SVG path for the middle of the pencil line, without thickness.
   Lines on the page: 0 is the top line, 50 the dashed middle line, 100 the line letters stand on, 140 the
   bottom of a tail. x starts at 0; `w` is the width. A dot is a path with no length.
   `say` names what the pencil does, one per stroke (the spoken cue is in words.js). */
const Strokes = (() => {
  const BALL = 'M44.15 58.93A25 25 0 1 0 5.85 91.07A25 25 0 1 0 44.15 58.93';  // round to the left, as in a c
  const BELLY = 'M0 75A25 25 0 1 1 50 75A25 25 0 1 1 0 75';                      // round to the right, as in a b
  const ARCH = 'M0 72A22 22 0 0 1 44 72V100';
  const OVAL = 'M48 0A48 50 0 1 0 48 100A48 50 0 1 0 48 0';
  const g = (w, ...s) => ({ w, strokes: s.map(([say, d]) => ({ say, d })) });
  const big = {
    A: g(70, ['slant', 'M35 0L0 100'], ['slant', 'M35 0L70 100'], ['across', 'M12.25 65H57.75']),
    B: g(52, ['down', 'M0 0V100'], ['bump', 'M0 0H24A24 24 0 0 1 24 48H0'], ['bump', 'M0 48H26A26 26 0 0 1 26 100H0']),
    C: g(78, ['curve', 'M77.8 18A44 50 0 1 0 77.8 82']),
    D: g(68, ['down', 'M0 0V100'], ['bump', 'M0 0H18A50 50 0 0 1 18 100H0']),
    E: g(52, ['down', 'M0 0V100'], ['across', 'M0 0H52'], ['across', 'M0 50H44'], ['across', 'M0 100H52']),
    F: g(52, ['down', 'M0 0V100'], ['across', 'M0 0H52'], ['across', 'M0 50H44']),
    G: g(88, ['curvein', 'M77.8 18A44 50 0 1 0 88 50H54']),
    H: g(66, ['down', 'M0 0V100'], ['down', 'M66 0V100'], ['across', 'M0 50H66']),
    I: g(48, ['down', 'M24 0V100'], ['across', 'M0 0H48'], ['across', 'M0 100H48']),
    J: g(46, ['hook', 'M46 0V74A23 26 0 0 1 0 74']),
    K: g(60, ['down', 'M0 0V100'], ['inout', 'M56 0L1 52L60 100']),
    L: g(54, ['corner', 'M0 0V100H54']),
    M: g(84, ['down', 'M0 0V100'], ['zigzag', 'M0 0L42 72L84 0V100']),
    N: g(66, ['down', 'M0 0V100'], ['zigzag', 'M0 0L66 100V0']),
    O: g(96, ['around', OVAL]),
    P: g(52, ['down', 'M0 0V100'], ['bump', 'M0 0H26A26 26 0 0 1 26 52H0']),
    Q: g(97, ['around', OVAL], ['slant', 'M62 70L97 104']),
    R: g(56, ['down', 'M0 0V100'], ['bump', 'M0 0H26A26 26 0 0 1 26 52H0'], ['slant', 'M22 52L56 100']),
    S: g(59, ['snake', 'M57 17C50 5 40 0 30 0C13 0 3 10 3 24C3 40 16 45 30 49C46 54 59 60 59 76C59 91 46 100 30 100C17 100 6 94 0 82']),
    T: g(64, ['down', 'M32 0V100'], ['across', 'M0 0H64']),
    U: g(64, ['cup', 'M0 0V68A32 32 0 0 0 64 68V0']),
    V: g(68, ['valley', 'M0 0L34 100L68 0']),
    W: g(96, ['zigzag', 'M0 0L24 100L48 6L72 100L96 0']),
    X: g(64, ['slant', 'M0 0L64 100'], ['slant', 'M64 0L0 100']),
    Y: g(64, ['slant', 'M0 0L32 50'], ['slant', 'M64 0L32 50V100']),
    Z: g(60, ['zigzag', 'M0 0H60L0 100H60'])
  };
  const small = {
    a: g(50, ['around', BALL], ['down', 'M50 50V100']),
    b: g(50, ['down', 'M0 0V100'], ['around', BELLY]),
    c: g(45, ['curve', 'M44.15 58.93A25 25 0 1 0 44.15 91.07']),
    d: g(50, ['around', BALL], ['down', 'M50 0V100']),
    e: g(50, ['acrossround', 'M0 75H50A25 25 0 1 0 44.15 91.07']),
    f: g(42, ['cane', 'M42 10C38 3 33 0 28 0C19 0 14 7 14 18V100'], ['across', 'M0 50H34']),
    g: g(50, ['around', BALL], ['hook', 'M50 50V116C50 132 40 140 26 140C15 140 7 135 3 127']),
    h: g(44, ['down', 'M0 0V100'], ['arch', ARCH]),
    i: g(0, ['down', 'M0 50V100'], ['dot', 'M0 28h0']),
    j: g(26, ['hook', 'M26 50V120C26 133 20 140 11 140C6 140 3 138 0 135'], ['dot', 'M26 28h0']),
    k: g(42, ['down', 'M0 0V100'], ['inout', 'M38 50L1 77L42 100']),
    l: g(0, ['down', 'M0 0V100']),
    m: g(80, ['down', 'M0 50V100'], ['arch', 'M0 70A20 20 0 0 1 40 70V100'], ['arch', 'M40 70A20 20 0 0 1 80 70V100']),
    n: g(44, ['down', 'M0 50V100'], ['arch', ARCH]),
    o: g(50, ['around', 'M25 50A25 25 0 1 0 25 100A25 25 0 1 0 25 50']),
    p: g(50, ['down', 'M0 50V140'], ['around', BELLY]),
    q: g(66, ['around', BALL], ['hook', 'M50 50V126C50 135 55 140 66 138']),
    r: g(32, ['down', 'M0 50V100'], ['over', 'M0 72C2 58 14 48 32 54']),
    s: g(38, ['snake', 'M37 60C33 53 27 50 20 50C10 50 3 55 3 62C3 70 11 73 20 75C30 77 38 80 38 88C38 96 30 100 20 100C11 100 4 97 0 90']),
    t: g(34, ['down', 'M17 14V100'], ['across', 'M0 50H34']),
    u: g(44, ['cup', 'M0 50V78A22 22 0 0 0 44 78V50'], ['down', 'M44 50V100']),
    v: g(44, ['valley', 'M0 50L22 100L44 50']),
    w: g(68, ['zigzag', 'M0 50L17 100L34 54L51 100L68 50']),
    x: g(42, ['slant', 'M0 50L42 100'], ['slant', 'M42 50L0 100']),
    y: g(46, ['slant', 'M0 50L23 100'], ['slant', 'M46 50L4.6 140']),
    z: g(42, ['zigzag', 'M0 50H42L0 100H42'])
  };
  const ZERO = 'M32 0A32 50 0 1 0 32 100A32 50 0 1 0 32 0';
  const number = {
    0: g(64, ['around', ZERO]),
    1: g(0, ['down', 'M0 0V100']),
    2: g(60, ['curveacross', 'M2 22C5 8 17 0 30 0C46 0 57 11 57 27C57 45 40 62 0 100H60']),
    3: g(57, ['twobumps', 'M4 14C10 5 18 0 29 0C43 0 53 9 53 24C53 39 42 48 26 48C46 48 57 58 57 74C57 90 45 100 29 100C16 100 6 94 0 83']),
    4: g(62, ['corner', 'M10 0L0 60H62'], ['down', 'M46 0V100']),
    5: g(58, ['downbump', 'M8 0L4 44C12 37 20 35 28 35C46 35 58 48 58 67C58 87 45 100 27 100C15 100 6 95 0 87'], ['across', 'M8 0H54']),
    6: g(58, ['curl', 'M46 0C22 14 0 40 0 69A29 31 0 0 0 58 69A29 31 0 0 0 1.2 60']),
    7: g(56, ['acrossdown', 'M0 0H56L16 100']),
    8: g(58, ['eight', 'M52 14C46 4 38 0 29 0C14 0 5 9 5 23C5 38 17 44 29 49C43 55 57 61 57 76C57 91 45 100 29 100C13 100 1 91 1 76C1 61 15 55 29 49C41 44 53 38 53 23C53 19 53 17 52 14']),
    9: g(54, ['rounddown', 'M53 20A27 27 0 1 0 54 27V100']),
    10: { w: 98, strokes: [{ say: 'down', d: 'M0 0V100' }, { say: 'around', d: 'M66 0A32 50 0 1 0 66 100A32 50 0 1 0 66 0' }] }
  };
  return { big, small, number };
})();
if (typeof module !== 'undefined') module.exports = Strokes;
