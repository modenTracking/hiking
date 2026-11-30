import type { CourseKind, PhotoInput } from "@/core/types";

export type SampleCourse = {
  id: string;
  title: string;
  kind: CourseKind;
  summary: string;
  region: string;
  distanceLabel: string;
  elevLabel?: string;
  gpxText: string;
  photos: PhotoInput[];
};

type Pt = { lat: number; lng: number; ele: number };

function swatch(hex: string, label: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320">
    <rect width="320" height="320" fill="${hex}"/>
    <text x="50%" y="52%" text-anchor="middle" fill="#0F1C17" font-size="26" font-family="sans-serif">${label}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function buildGpx(
  name: string,
  points: Pt[],
  startIso: string,
  stepSec: number,
): string {
  const start = Date.parse(startIso);
  const trkpts = points
    .map((p, i) => {
      const t = new Date(start + i * stepSec * 1000).toISOString();
      return `      <trkpt lat="${p.lat}" lon="${p.lng}"><ele>${p.ele}</ele><time>${t}</time></trkpt>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="모두의 하이킹">
  <metadata><name>${name}</name></metadata>
  <trk>
    <name>${name}</name>
    <trkseg>
${trkpts}
    </trkseg>
  </trk>
</gpx>`;
}

function photosFor(
  id: string,
  labels: { hex: string; label: string; offsetMin: number }[],
  startIso: string,
): PhotoInput[] {
  const start = Date.parse(startIso);
  return labels.map((item, index) => ({
    id: `${id}-photo-${index + 1}`,
    name: `${item.label}.jpg`,
    uri: swatch(item.hex, item.label),
    takenAt: start + item.offsetMin * 60_000,
  }));
}

/** 해운대 미포 → 청사포 → 송정해수욕장 해안 걷기 */
const MIPO_SONGJEONG_WALK: Pt[] = [
  { lat: 35.1589, lng: 129.1718, ele: 6 },
  { lat: 35.1608, lng: 129.1765, ele: 12 },
  { lat: 35.1625, lng: 129.1812, ele: 18 },
  { lat: 35.1648, lng: 129.1855, ele: 22 },
  { lat: 35.1672, lng: 129.1898, ele: 16 },
  { lat: 35.1698, lng: 129.1935, ele: 10 },
  { lat: 35.1725, lng: 129.1968, ele: 8 },
  { lat: 35.1752, lng: 129.1988, ele: 7 },
  { lat: 35.1775, lng: 129.1998, ele: 6 },
  { lat: 35.1788, lng: 129.1994, ele: 5 },
];

/** 송정해수욕장 → 연화리 → 죽성성당 드라이브 */
const SONGJEONG_JUKSEONG_DRIVE: Pt[] = [
  { lat: 35.1788, lng: 129.1994, ele: 5 },
  { lat: 35.1845, lng: 129.2045, ele: 12 },
  { lat: 35.1910, lng: 129.2105, ele: 18 },
  { lat: 35.1980, lng: 129.2160, ele: 25 },
  { lat: 35.2055, lng: 129.2210, ele: 30 },
  { lat: 35.2108, lng: 129.2245, ele: 28 },
  { lat: 35.2185, lng: 129.2310, ele: 35 },
  { lat: 35.2265, lng: 129.2375, ele: 42 },
  { lat: 35.2345, lng: 129.2430, ele: 38 },
  { lat: 35.2410, lng: 129.2465, ele: 32 },
  { lat: 35.2458, lng: 129.2482, ele: 28 },
];

const NAMSAN: Pt[] = [
  { lat: 37.5512, lng: 126.9882, ele: 80 },
  { lat: 37.5520, lng: 126.9905, ele: 95 },
  { lat: 37.5534, lng: 126.9928, ele: 130 },
  { lat: 37.5546, lng: 126.9940, ele: 165 },
  { lat: 37.5558, lng: 126.9922, ele: 190 },
  { lat: 37.5564, lng: 126.9898, ele: 210 },
  { lat: 37.5552, lng: 126.9875, ele: 175 },
  { lat: 37.5536, lng: 126.9862, ele: 140 },
  { lat: 37.5521, lng: 126.9868, ele: 110 },
  { lat: 37.5512, lng: 126.9882, ele: 80 },
];

const BUKHANSAN: Pt[] = [
  { lat: 37.6588, lng: 126.9772, ele: 220 },
  { lat: 37.6602, lng: 126.9795, ele: 280 },
  { lat: 37.6618, lng: 126.9810, ele: 340 },
  { lat: 37.6634, lng: 126.9828, ele: 410 },
  { lat: 37.6650, lng: 126.9842, ele: 480 },
  { lat: 37.6662, lng: 126.9860, ele: 540 },
  { lat: 37.6671, lng: 126.9878, ele: 590 },
  { lat: 37.6680, lng: 126.9895, ele: 640 },
  { lat: 37.6686, lng: 126.9910, ele: 680 },
  { lat: 37.6690, lng: 126.9922, ele: 710 },
  { lat: 37.6684, lng: 126.9936, ele: 690 },
  { lat: 37.6672, lng: 126.9948, ele: 650 },
];

const INWANGSAN: Pt[] = [
  { lat: 37.5848, lng: 126.9582, ele: 90 },
  { lat: 37.5858, lng: 126.9600, ele: 140 },
  { lat: 37.5868, lng: 126.9615, ele: 190 },
  { lat: 37.5879, lng: 126.9628, ele: 250 },
  { lat: 37.5888, lng: 126.9640, ele: 300 },
  { lat: 37.5896, lng: 126.9655, ele: 340 },
  { lat: 37.5902, lng: 126.9668, ele: 338 },
  { lat: 37.5894, lng: 126.9680, ele: 300 },
  { lat: 37.5882, lng: 126.9688, ele: 250 },
  { lat: 37.5868, lng: 126.9675, ele: 190 },
];

const GWANAKSAN: Pt[] = [
  { lat: 37.4682, lng: 126.9538, ele: 160 },
  { lat: 37.4696, lng: 126.9555, ele: 230 },
  { lat: 37.4710, lng: 126.9572, ele: 300 },
  { lat: 37.4724, lng: 126.9588, ele: 380 },
  { lat: 37.4738, lng: 126.9602, ele: 450 },
  { lat: 37.4752, lng: 126.9615, ele: 520 },
  { lat: 37.4764, lng: 126.9628, ele: 580 },
  { lat: 37.4774, lng: 126.9640, ele: 629 },
  { lat: 37.4768, lng: 126.9655, ele: 600 },
  { lat: 37.4755, lng: 126.9668, ele: 540 },
];

const GANGNEUNG_COAST: Pt[] = [
  { lat: 37.9105, lng: 128.8260, ele: 8 },
  { lat: 37.9050, lng: 128.8305, ele: 12 },
  { lat: 37.8980, lng: 128.8360, ele: 10 },
  { lat: 37.8905, lng: 128.8415, ele: 9 },
  { lat: 37.8820, lng: 128.8470, ele: 11 },
  { lat: 37.8735, lng: 128.8525, ele: 10 },
  { lat: 37.8650, lng: 128.8580, ele: 8 },
  { lat: 37.8565, lng: 128.8635, ele: 9 },
  { lat: 37.8480, lng: 128.8690, ele: 10 },
  { lat: 37.8395, lng: 128.8745, ele: 8 },
  { lat: 37.8310, lng: 128.8800, ele: 7 },
  { lat: 37.8225, lng: 128.8855, ele: 8 },
];

const NAMHAE_DRIVE: Pt[] = [
  { lat: 34.8370, lng: 127.8920, ele: 25 },
  { lat: 34.8425, lng: 127.9010, ele: 40 },
  { lat: 34.8480, lng: 127.9105, ele: 55 },
  { lat: 34.8530, lng: 127.9200, ele: 70 },
  { lat: 34.8575, lng: 127.9300, ele: 65 },
  { lat: 34.8610, lng: 127.9410, ele: 50 },
  { lat: 34.8635, lng: 127.9520, ele: 35 },
  { lat: 34.8650, lng: 127.9630, ele: 20 },
  { lat: 34.8658, lng: 127.9740, ele: 15 },
  { lat: 34.8662, lng: 127.9850, ele: 12 },
];

const MISIRYEONG: Pt[] = [
  { lat: 38.1580, lng: 128.4300, ele: 120 },
  { lat: 38.1620, lng: 128.4380, ele: 220 },
  { lat: 38.1660, lng: 128.4460, ele: 340 },
  { lat: 38.1695, lng: 128.4540, ele: 480 },
  { lat: 38.1725, lng: 128.4610, ele: 620 },
  { lat: 38.1750, lng: 128.4680, ele: 760 },
  { lat: 38.1765, lng: 128.4740, ele: 820 },
  { lat: 38.1772, lng: 128.4800, ele: 826 },
  { lat: 38.1760, lng: 128.4880, ele: 700 },
  { lat: 38.1735, lng: 128.4960, ele: 520 },
  { lat: 38.1700, lng: 128.5040, ele: 360 },
  { lat: 38.1660, lng: 128.5120, ele: 220 },
];

export const SAMPLE_COURSES: SampleCourse[] = [
  {
    id: "mipo-songjeong-walk",
    title: "미포 → 송정 걷기",
    kind: "hiking",
    summary: "해운대 미포에서 청사포를 지나 송정해수욕장까지 이어지는 해안 코스",
    region: "부산",
    distanceLabel: "약 4.8 km",
    elevLabel: "누적 ↑ 40 m",
    gpxText: buildGpx(
      "미포 → 송정 걷기",
      MIPO_SONGJEONG_WALK,
      "2026-05-20T01:00:00Z",
      360,
    ),
    photos: photosFor(
      "mipo-songjeong-walk",
      [
        { hex: "#00704A", label: "미포", offsetMin: 5 },
        { hex: "#E8C07A", label: "청사포", offsetMin: 28 },
        { hex: "#F0D5C4", label: "송정", offsetMin: 52 },
      ],
      "2026-05-20T01:00:00Z",
    ),
  },
  {
    id: "songjeong-jukseong-drive",
    title: "송정 → 죽성성당 드라이브",
    kind: "drive",
    summary: "송정해수욕장에서 연화리를 거쳐 죽성성당까지 달리는 기장 드라이브",
    region: "부산",
    distanceLabel: "약 14 km",
    gpxText: buildGpx(
      "송정 → 죽성성당 드라이브",
      SONGJEONG_JUKSEONG_DRIVE,
      "2026-05-20T03:00:00Z",
      180,
    ),
    photos: photosFor(
      "songjeong-jukseong-drive",
      [
        { hex: "#5CB88A", label: "송정", offsetMin: 4 },
        { hex: "#F0D5C4", label: "연화리", offsetMin: 16 },
        { hex: "#E8C07A", label: "죽성성당", offsetMin: 28 },
      ],
      "2026-05-20T03:00:00Z",
    ),
  },
  {
    id: "namsan-loop",
    title: "남산 산책 루프",
    kind: "hiking",
    summary: "도심에서 가볍게 오르는 짧은 하이킹 코스",
    region: "서울",
    distanceLabel: "약 2.4 km",
    elevLabel: "누적 ↑ 140 m",
    gpxText: buildGpx("남산 산책 루프", NAMSAN, "2026-04-12T01:00:00Z", 240),
    photos: photosFor(
      "namsan-loop",
      [
        { hex: "#C9944A", label: "들머리", offsetMin: 8 },
        { hex: "#3D6B54", label: "능선", offsetMin: 20 },
        { hex: "#C8D5CE", label: "하산", offsetMin: 30 },
      ],
      "2026-04-12T01:00:00Z",
    ),
  },
  {
    id: "bukhansan-ridge",
    title: "북한산 도봉 능선",
    kind: "hiking",
    summary: "바위능선을 따라 오르는 중급 하이킹",
    region: "서울·경기",
    distanceLabel: "약 5.8 km",
    elevLabel: "누적 ↑ 490 m",
    gpxText: buildGpx(
      "북한산 도봉 능선",
      BUKHANSAN,
      "2026-05-03T00:30:00Z",
      420,
    ),
    photos: photosFor(
      "bukhansan-ridge",
      [
        { hex: "#6B8F71", label: "계곡", offsetMin: 15 },
        { hex: "#C9944A", label: "암릉", offsetMin: 45 },
        { hex: "#E0AE62", label: "정상부", offsetMin: 70 },
        { hex: "#C8D5CE", label: "하산길", offsetMin: 85 },
      ],
      "2026-05-03T00:30:00Z",
    ),
  },
  {
    id: "inwangsan-dawn",
    title: "인왕산 새벽 코스",
    kind: "hiking",
    summary: "한양도성 풍경을 보며 짧게 오르는 새벽 산행",
    region: "서울",
    distanceLabel: "약 3.1 km",
    elevLabel: "누적 ↑ 250 m",
    gpxText: buildGpx("인왕산 새벽 코스", INWANGSAN, "2026-03-18T21:10:00Z", 300),
    photos: photosFor(
      "inwangsan-dawn",
      [
        { hex: "#243B31", label: "새벽", offsetMin: 10 },
        { hex: "#C9944A", label: "성곽", offsetMin: 28 },
        { hex: "#E0AE62", label: "일출", offsetMin: 40 },
      ],
      "2026-03-18T21:10:00Z",
    ),
  },
  {
    id: "gwanaksan-yeonju",
    title: "관악산 연주대",
    kind: "hiking",
    summary: "연주대 전망까지 이어지는 대표 등산로",
    region: "서울·경기",
    distanceLabel: "약 4.6 km",
    elevLabel: "누적 ↑ 470 m",
    gpxText: buildGpx(
      "관악산 연주대",
      GWANAKSAN,
      "2026-06-14T01:20:00Z",
      360,
    ),
    photos: photosFor(
      "gwanaksan-yeonju",
      [
        { hex: "#3D6B54", label: "숲길", offsetMin: 12 },
        { hex: "#C9944A", label: "바위길", offsetMin: 40 },
        { hex: "#E8EDE9", label: "연주대", offsetMin: 55 },
      ],
      "2026-06-14T01:20:00Z",
    ),
  },
  {
    id: "gangneung-coast",
    title: "강릉 해안 드라이브",
    kind: "drive",
    summary: "주문진에서 정동진까지 바다를 끼고 달리는 코스",
    region: "강원",
    distanceLabel: "약 22 km",
    gpxText: buildGpx(
      "강릉 해안 드라이브",
      GANGNEUNG_COAST,
      "2026-07-02T02:00:00Z",
      180,
    ),
    photos: photosFor(
      "gangneung-coast",
      [
        { hex: "#4A7A8C", label: "항구", offsetMin: 5 },
        { hex: "#C9944A", label: "해변", offsetMin: 18 },
        { hex: "#E0AE62", label: "노을", offsetMin: 30 },
      ],
      "2026-07-02T02:00:00Z",
    ),
  },
  {
    id: "namhae-coast",
    title: "남해 해안도로",
    kind: "drive",
    summary: "다도해 풍경을 따라 천천히 이어지는 드라이브",
    region: "경남",
    distanceLabel: "약 16 km",
    gpxText: buildGpx("남해 해안도로", NAMHAE_DRIVE, "2026-08-09T03:00:00Z", 200),
    photos: photosFor(
      "namhae-coast",
      [
        { hex: "#3D6B54", label: "터널앞", offsetMin: 8 },
        { hex: "#4A7A8C", label: "다도해", offsetMin: 20 },
        { hex: "#C8D5CE", label: "전망쉼터", offsetMin: 28 },
      ],
      "2026-08-09T03:00:00Z",
    ),
  },
  {
    id: "misiryeong-pass",
    title: "미시령 옛길",
    kind: "drive",
    summary: "설악 고갯길을 넘는 고도감 있는 드라이브",
    region: "강원",
    distanceLabel: "약 19 km",
    elevLabel: "고개 ↑ 826 m",
    gpxText: buildGpx("미시령 옛길", MISIRYEONG, "2026-10-11T01:40:00Z", 210),
    photos: photosFor(
      "misiryeong-pass",
      [
        { hex: "#6B8F71", label: "계곡입구", offsetMin: 6 },
        { hex: "#C9944A", label: "고개", offsetMin: 22 },
        { hex: "#E0AE62", label: "단풍", offsetMin: 30 },
        { hex: "#C8D5CE", label: "하행", offsetMin: 38 },
      ],
      "2026-10-11T01:40:00Z",
    ),
  },
];

export function getSampleCourse(id: string): SampleCourse | undefined {
  return SAMPLE_COURSES.find((course) => course.id === id);
}
