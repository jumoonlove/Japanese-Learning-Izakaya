import { lantern } from '../lantern.ts'
import { forEachPixel } from '../pixel.ts'
import type { PlaceArt } from '../sprites.ts'

type Ctx = CanvasRenderingContext2D

const WIDTH = 128
const HEIGHT = 144
const FLOOR = 74
const COUNTER = 101

function rect(ctx: Ctx, color: string, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

/** 도트 느낌이 나도록 계단 모양으로 그린 원 */
function disc(ctx: Ctx, color: string, cx: number, cy: number, r: number) {
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.round(Math.sqrt(r * r - dy * dy))
    rect(ctx, color, cx - half, cy + dy, half * 2, 1)
  }
}

function wall(ctx: Ctx) {
  rect(ctx, '#c98a4e', 0, 0, WIDTH, FLOOR)
  for (let x = 0; x < WIDTH; x += 16) rect(ctx, '#bb7c43', x, 8, 1, FLOOR - 8)
  // 등불 둘레가 가장 밝다
  for (const cx of [18, 110]) {
    disc(ctx, 'rgba(255, 210, 122, 0.22)', cx, 24, 30)
    disc(ctx, 'rgba(255, 210, 122, 0.25)', cx, 24, 20)
  }
  rect(ctx, '#5b3a2a', 0, 0, WIDTH, 8)
  rect(ctx, '#7a4a2b', 0, 0, WIDTH, 2)
  rect(ctx, '#3a2420', 0, 8, WIDTH, 1)
  // 아래쪽 판벽
  rect(ctx, '#8d5732', 0, 60, WIDTH, FLOOR - 60)
  rect(ctx, '#5b3a2a', 0, 60, WIDTH, 1)
  for (let x = 7; x < WIDTH; x += 8) rect(ctx, '#7a4a2b', x, 61, 1, FLOOR - 61)
}

function floor(ctx: Ctx) {
  rect(ctx, '#6b4330', 0, FLOOR, WIDTH, HEIGHT - FLOOR)
  rect(ctx, '#3a2420', 0, FLOOR, WIDTH, 1)
  for (let y = FLOOR + 7; y < COUNTER; y += 7) rect(ctx, '#5b3a2a', 0, y, WIDTH, 1)
}

/** 가게 입구와 남색 노렌. 바깥은 밤이다. */
function entrance(ctx: Ctx) {
  rect(ctx, '#3a2420', 43, 13, 42, FLOOR - 13)
  rect(ctx, '#2c3350', 46, 16, 36, FLOOR - 16)
  // 골목 건너편 창문 불빛
  for (const [x, y] of [[50, 44], [55, 44], [73, 40], [73, 46]] as const) rect(ctx, '#e8a23f', x, y, 3, 4)
  // 반쯤 열린 미닫이문
  rect(ctx, '#7a4a2b', 64, 34, 18, FLOOR - 34)
  for (let y = 36; y < FLOOR - 8; y += 9) {
    for (const x of [66, 74]) rect(ctx, '#f0d9a8', x, y, 6, 7)
  }
  rect(ctx, '#7a4a2b', 41, 13, 46, 3)
  for (let i = 0; i < 4; i++) {
    const x = 46 + i * 9
    rect(ctx, '#33486d', x, 16, 9, 18)
    rect(ctx, '#46618f', x, 16, 8, 17)
  }
  // 노렌 한가운데의 술잔 무늬
  rect(ctx, '#f6e7c8', 59, 21, 10, 5)
  rect(ctx, '#f6e7c8', 60, 26, 8, 1)
  rect(ctx, '#f6e7c8', 62, 27, 4, 2)
  rect(ctx, '#46618f', 60, 22, 8, 1)
}

/** 벽에 붙인 메뉴 종이. 글자는 읽히지 않는 획으로만 그린다. */
function menus(ctx: Ctx) {
  const strips: [number, number][] = [[4, 40], [12, 42], [20, 40], [28, 41], [92, 41], [100, 40], [108, 42], [116, 40]]
  strips.forEach(([x, y], i) => {
    rect(ctx, '#a5663a', x + 1, y + 1, 6, 17)
    rect(ctx, '#f6e7c8', x, y, 6, 17)
    rect(ctx, '#c8402f', x + 1, y + 1, 4, 1)
    for (let s = 0; s < 4; s++) rect(ctx, '#3a2420', x + 1 + ((s + i) % 2), y + 4 + s * 3, 3, 1)
  })
}

function lanterns(ctx: Ctx) {
  for (const x of [10, 102]) {
    rect(ctx, '#3a2420', x + 7, 8, 2, 6)
    forEachPixel(lantern, (px, py, color) => rect(ctx, color, x + px, 14 + py, 1, 1))
  }
}

function counter(ctx: Ctx) {
  rect(ctx, '#3a2420', 0, COUNTER, WIDTH, 1)
  rect(ctx, '#e2ab6c', 0, COUNTER + 1, WIDTH, 13)
  rect(ctx, '#f0c98a', 0, COUNTER + 1, WIDTH, 2)
  for (const [x, y, w] of [[8, 6, 22], [50, 9, 30], [92, 5, 26]] as const) {
    rect(ctx, '#cf9455', x, COUNTER + y, w, 1)
  }
  rect(ctx, '#3a2420', 0, COUNTER + 14, WIDTH, 1)
  // 안쪽 선반: 접시, 사발, 술병
  rect(ctx, '#6b4330', 0, COUNTER + 15, WIDTH, HEIGHT - COUNTER - 15)
  rect(ctx, '#5b3a2a', 0, COUNTER + 15, WIDTH, 3)
  for (const y of [HEIGHT - 12, HEIGHT - 1]) rect(ctx, '#9a5f38', 0, y, WIDTH, 2)
  for (const x of [6, 18, 30]) bowl(ctx, x, HEIGHT - 17)
  for (const x of [92, 101, 110, 119]) bottle(ctx, x, HEIGHT - 25)
}

function bowl(ctx: Ctx, x: number, y: number) {
  rect(ctx, '#3a2420', x, y, 9, 5)
  rect(ctx, '#7d93a5', x + 1, y, 7, 3)
  rect(ctx, '#f6e7c8', x + 1, y, 7, 1)
  rect(ctx, '#7d93a5', x + 3, y + 3, 3, 1)
}

function bottle(ctx: Ctx, x: number, y: number) {
  rect(ctx, '#3a2420', x + 1, y, 3, 4)
  rect(ctx, '#50663a', x, y + 4, 5, 9)
  rect(ctx, '#f6e7c8', x, y + 7, 5, 4)
  rect(ctx, '#c8402f', x + 1, y + 8, 3, 1)
}

function beer(ctx: Ctx, x: number, y: number) {
  rect(ctx, '#3a2420', x, y, 8, 11)
  rect(ctx, '#3a2420', x + 8, y + 3, 3, 6)
  rect(ctx, '#e2ab6c', x + 8, y + 5, 1, 2)
  rect(ctx, '#f0b45a', x + 1, y + 3, 6, 7)
  rect(ctx, '#ffd27a', x + 2, y + 4, 1, 5)
  rect(ctx, '#fff6e0', x, y - 1, 8, 4)
}

function edamame(ctx: Ctx, x: number, y: number) {
  rect(ctx, '#3a2420', x, y + 3, 13, 4)
  rect(ctx, '#f6e7c8', x + 1, y + 3, 11, 3)
  rect(ctx, '#50663a', x + 2, y + 1, 9, 2)
  rect(ctx, '#6d8551', x + 3, y, 3, 2)
  rect(ctx, '#6d8551', x + 7, y, 3, 2)
}

function yakitori(ctx: Ctx, x: number, y: number) {
  rect(ctx, '#3a2420', x, y + 4, 17, 3)
  rect(ctx, '#7d93a5', x + 1, y + 4, 15, 2)
  for (const dy of [0, 2]) {
    rect(ctx, '#fff6e0', x + 1, y + dy + 1, 15, 1)
    for (const dx of [3, 7, 11]) rect(ctx, '#97502c', x + dx, y + dy, 3, 2)
  }
}

export const izakaya: PlaceArt = {
  width: WIDTH,
  height: HEIGHT,
  back: (ctx) => {
    wall(ctx)
    floor(ctx)
    entrance(ctx)
    menus(ctx)
    lanterns(ctx)
  },
  front: (ctx) => {
    counter(ctx)
    edamame(ctx, 58, COUNTER + 3)
  },
  // 손님 자리 사이의 빈자리에 내 캐릭터가 앉는다.
  seats: [
    { guest: { x: 3, y: 74 }, player: { x: 34, y: 74 } },
    { guest: { x: 101, y: 74 }, player: { x: 70, y: 74 } },
  ],
  master: { x: 52, y: 113 },
  order: (ctx, seat) => {
    beer(ctx, seat.x + 2, COUNTER + 2)
    // 양 끝 손님 앞에는 꼬치도 놓는다. 오른쪽 끝은 잘리지 않게 잔 왼쪽에 둔다.
    if (seat.x < 30) yakitori(ctx, seat.x + 14, COUNTER + 5)
    if (seat.x > 90) yakitori(ctx, seat.x - 16, COUNTER + 5)
  },
}
