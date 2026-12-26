/**
 * The bugs: small creatures made of corrupted pixels, drawn from these grids.
 * # body  d shade  o eye  p pupil  b stray pale pixel. All of them face right, except the runaway.
 */
const ART: Record<string, [string, string]> = {
  // Eats with its whole face
  chomper: [
    `....#....#...
.....#..#....
...#######...
..#########..
.b###ooo####.
d####oop###..
d#######.....
dd######.....
.d#########..
..dd######...
..#..#..#....
.#..#..#.....`,
    `.....#..#....
.....#..#....
...#######...
..#########..
.b###ooo####.
d####oop####.
d###########.
dd##########.
.d#########..
..dd######...
...#..#..#...
...#...#..#..`,
  ],
  // A pair of braces that grew legs
  brace: [
    `...##...##...
..##.....##..
..#.oo.oo.#..
..#.op.op.#..
.##.......##.
##..#####..##
.##..###..##.
..#.......#..
..##.....##..
...##bb.##...
..#.#...#.#..`,
    `...##...##...
..##.....##..
..#.oo.oo.#..
..#.op.op.#..
.##.......##.
##.........##
.##.#####.##.
..#.......#..
..##.....##..
...##bb.##...
...##...##...`,
  ],
  // One eye, bad signal
  blinker: [
    `.#.....#.
..#...#..
..#####..
.##ooo##.
.##opp##.
###ooo#b#
#.#####.#
#.d###d.#
..#...#..`,
    `..#...#..
..#...#..
..#####..
.##ooo##.
.##opp##.
###ooo#b#
#.#####.#
..d###d..
.#.....#.`,
  ],
  // The one that got away, seen from above, walking down the Journey
  runaway: [
    `....ddd....
...#####...
#.###d###.#
.#b##d##b#.
..###d###..
#.###d###.#
.####d####.
..#b#d#b#..
#.#######.#
.#ddddddd#.
..oo###oo..
..op###po..
..##...##..
..#.....#..`,
    `....ddd....
...#####...
..###d###..
.#b##d##b#.
#.###d###.#
..###d###..
.####d####.
#.#b#d#b#.#
..#######..
##ddddddd##
..oo###oo..
..op###po..
...##.##...
....#.#....`,
  ],
  // Head of the chain: its body follows behind
  worm: [
    `....#..
.....#.
.#####.
###oo##
###op##
d###...
.d####.`,
    `.....#.
.....#.
.#####.
###oo##
###op##
d######
.d####.`,
  ],
  segment: [
    `.###.
#####
##b##
d####
.d#..
.#...`,
    `.###.
#####
#b###
d####
..#d.
...#.`,
  ],
}
export type Kind = 'chomper' | 'brace' | 'blinker' | 'worm'

const COLORS: Record<string, string> = { '#': '#d52d35', d: '#791f2a', o: '#fbf6ec', p: '#1a1717', b: '#cfc8bb' }

export type Sprites = Record<string, HTMLCanvasElement[]>
export function makeSprites(): Sprites {
  const out: Sprites = {}
  for (const [name, frames] of Object.entries(ART)) {
    out[name] = frames.map((frame) => {
      const rows = frame.split('\n').map((r) => r.trim())
      const c = document.createElement('canvas')
      c.width = rows[0].length
      c.height = rows.length
      const ctx = c.getContext('2d')
      rows.forEach((row, y) =>
        [...row].forEach((ch, x) => {
          if (!ctx || !COLORS[ch]) return
          ctx.fillStyle = COLORS[ch]
          ctx.fillRect(x, y, 1, 1)
        }),
      )
      return c
    })
  }
  return out
}
