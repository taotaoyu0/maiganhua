import { bi } from '../i18n/lang'
import type { Bi } from '../i18n/lang'
import type { StageKey } from './content'

/* ============================================================
   承运商 / Carriers
   ============================================================ */

export interface Carrier {
  code: string
  name: string
  mode: 'air' | 'sea' | 'rail' | 'express'
  /** Tracking-number shape, used to guess the carrier from a bare number. */
  pattern: RegExp
  artReady: boolean
}

export const carriers: Carrier[] = [
  { code: 'SV', name: 'Straw Voyage Art Lane', mode: 'air', pattern: /^SV-/, artReady: true },
  { code: 'DHL', name: 'DHL Express', mode: 'express', pattern: /^\d{10}$|^JD/, artReady: false },
  { code: 'FDX', name: 'FedEx', mode: 'express', pattern: /^\d{12,14}$/, artReady: false },
  { code: 'UPS', name: 'UPS', mode: 'express', pattern: /^1Z/, artReady: false },
  { code: 'SF', name: 'SF International 顺丰国际', mode: 'air', pattern: /^SF/, artReady: true },
  { code: 'EMS', name: 'China EMS', mode: 'air', pattern: /^E[A-Z]\d{9}CN$/, artReady: false },
  { code: 'YTO', name: 'Yuntu 云途', mode: 'air', pattern: /^YT/, artReady: false },
]

export function detectCarrier(no: string): Carrier | undefined {
  const clean = normalizeNo(no)
  return carriers.find((c) => c.pattern.test(clean))
}

/* ============================================================
   运价分区 / Freight zones
   ============================================================ */

export interface Zone {
  key: string
  label: Bi
  countries: string[]
  factor: number
}

export const zones: Zone[] = [
  { key: 'A', label: bi('东亚 · 东南亚', 'East & South-East Asia'), countries: ['JP', 'KR', 'SG', 'MY', 'TH', 'TW'], factor: 1 },
  { key: 'B', label: bi('欧洲', 'Europe'), countries: ['GB', 'DE', 'FR', 'IT', 'NL', 'ES', 'SE', 'CH', 'PT'], factor: 1.35 },
  { key: 'C', label: bi('北美', 'North America'), countries: ['US', 'CA', 'MX'], factor: 1.25 },
  { key: 'D', label: bi('中东 · 海湾', 'Middle East & GCC'), countries: ['AE', 'QA', 'SA', 'KW', 'BH'], factor: 1.52 },
  { key: 'E', label: bi('大洋洲 · 其他', 'Oceania & rest'), countries: ['AU', 'NZ', 'ZA', 'BR'], factor: 1.45 },
]

export function zoneOf(country: string): Zone {
  return zones.find((z) => z.countries.includes(country)) ?? zones[zones.length - 1]
}

export const countryList: { code: string; zh: string; en: string }[] = [
  { code: 'JP', zh: '日本', en: 'Japan' },
  { code: 'KR', zh: '韩国', en: 'South Korea' },
  { code: 'SG', zh: '新加坡', en: 'Singapore' },
  { code: 'MY', zh: '马来西亚', en: 'Malaysia' },
  { code: 'TH', zh: '泰国', en: 'Thailand' },
  { code: 'GB', zh: '英国', en: 'United Kingdom' },
  { code: 'DE', zh: '德国', en: 'Germany' },
  { code: 'FR', zh: '法国', en: 'France' },
  { code: 'IT', zh: '意大利', en: 'Italy' },
  { code: 'NL', zh: '荷兰', en: 'Netherlands' },
  { code: 'ES', zh: '西班牙', en: 'Spain' },
  { code: 'CH', zh: '瑞士', en: 'Switzerland' },
  { code: 'US', zh: '美国', en: 'United States' },
  { code: 'CA', zh: '加拿大', en: 'Canada' },
  { code: 'MX', zh: '墨西哥', en: 'Mexico' },
  { code: 'AE', zh: '阿联酋', en: 'United Arab Emirates' },
  { code: 'QA', zh: '卡塔尔', en: 'Qatar' },
  { code: 'SA', zh: '沙特阿拉伯', en: 'Saudi Arabia' },
  { code: 'AU', zh: '澳大利亚', en: 'Australia' },
  { code: 'NZ', zh: '新西兰', en: 'New Zealand' },
]

/* ============================================================
   线路等级 / Service lanes
   ============================================================ */

export type LaneKey = 'express' | 'art_air' | 'air_parcel' | 'rail' | 'sea_lcl'

export interface Lane {
  key: LaneKey
  name: Bi
  /** USD per chargeable kg in zone A; other zones multiply by zone factor. */
  ratePerKg: number
  minCharge: number
  dayRange: [number, number]
  humidityControlled: boolean
  maxSideCm: number
  note: Bi
}

export const lanes: Lane[] = [
  {
    key: 'express',
    name: bi('国际快递（DHL / FedEx / UPS）', 'International express (DHL / FedEx / UPS)'),
    ratePerKg: 6.8,
    minCharge: 45,
    dayRange: [3, 7],
    humidityControlled: false,
    maxSideCm: 120,
    note: bi('最快，但舱内温波动大，不宜走大幅面', 'Fastest, but cabin swings suit no large panel'),
  },
  {
    key: 'art_air',
    name: bi('艺术品空运专线', 'Art air lane (climate)'),
    ratePerKg: 9.4,
    minCharge: 120,
    dayRange: [6, 11],
    humidityControlled: true,
    maxSideCm: 260,
    note: bi('恒湿舱位 + 木架 + 押运，推荐用于定制件', 'Humidity-held hold, crate, escort — the default for commissions'),
  },
  {
    key: 'air_parcel',
    name: bi('空运小包 / 电商件', 'Air parcel / e-commerce'),
    ratePerKg: 4.2,
    minCharge: 18,
    dayRange: [9, 18],
    humidityControlled: false,
    maxSideCm: 60,
    note: bi('适合无框软包的小件与伴手礼批次', 'For frameless small work and gift batches'),
  },
  {
    key: 'rail',
    name: bi('中欧班列', 'China–Europe rail'),
    ratePerKg: 2.1,
    minCharge: 80,
    dayRange: [19, 28],
    humidityControlled: true,
    maxSideCm: 240,
    note: bi('欧洲方向的性价比选择，需防潮内衬', 'Best value into Europe; needs a moisture liner'),
  },
  {
    key: 'sea_lcl',
    name: bi('海运拼箱', 'Sea freight (LCL)'),
    ratePerKg: 0.85,
    minCharge: 140,
    dayRange: [32, 52],
    humidityControlled: true,
    maxSideCm: 300,
    note: bi('超大幅面唯一可行方案，必须木架恒温柜', 'Only viable for oversized work; crated climate box required'),
  },
]

export const laneByKey = (k: LaneKey): Lane => lanes.find((l) => l.key === k) ?? lanes[1]

/** Art straw panels are light but bulky, so chargeable weight is volume vs actual — whichever is higher. */
export function volumetricKg(areaM2: number, thicknessCm: number): number {
  return Math.round(((areaM2 * (thicknessCm / 100)) / 0.005) * 10) / 10
}

export interface FreightQuote {
  actualKg: number
  chargeableKg: number
  base: number
  artPack: number
  fuel: number
  customs: number
  total: number
  days: [number, number]
  lane: Lane
  zone: Zone
  humidityControlled: boolean
}

export function estimateFreight(input: {
  lane: LaneKey
  country: string
  weightKg: number
  artPack?: boolean
}): FreightQuote {
  const lane = laneByKey(input.lane)
  const zone = zoneOf(input.country)
  const actual = Math.max(0.1, input.weightKg)
  // Bulk factor: a framed panel never ships below its own volumetric weight.
  const chargeable = Math.max(actual, Math.round(actual * 1.6 * 10) / 10)
  const base = Math.max(lane.minCharge, lane.ratePerKg * chargeable * zone.factor)
  const artPack = input.artPack ? base * 0.28 : 0
  const fuel = base * 0.14
  const customs = input.artPack ? 55 : 28
  return {
    actualKg: actual,
    chargeableKg: chargeable,
    base: round2(base),
    artPack: round2(artPack),
    fuel: round2(fuel),
    customs,
    total: round2(base + artPack + fuel + customs),
    days: lane.dayRange,
    lane,
    zone,
    humidityControlled: lane.humidityControlled,
  }
}

const round2 = (n: number) => Math.round(n * 100) / 100

/* ============================================================
   演示运单 / Demo shipments
   ============================================================ */

export interface ScanNode {
  time: string
  stage: StageKey
  status: Bi
  place: string
}

export type ShipmentStatus = 'awaiting' | 'in_transit' | 'customs' | 'exception' | 'delivered'

export interface Shipment {
  no: string
  carrierCode: string
  service: Bi
  lane: LaneKey
  origin: string
  destCountry: string
  destCity: string
  contents: Bi
  artworkId: string
  chargeableKg: number
  declaredUsd: number
  incoterm: string
  hsCode: string
  /** 0..1 across the six stages, used for the progress meter. */
  stage: StageKey
  status: ShipmentStatus
  eta: string
  nodes: ScanNode[]
  humidity?: { day: string; rh: number }[]
  alert?: Bi
}

export const stageOrder: StageKey[] = ['picked', 'export', 'linehaul', 'importc', 'lastmile', 'delivered']

export const stageIndex = (s: StageKey) => stageOrder.indexOf(s)

export const shipments: Shipment[] = [
  {
    no: 'SV-2408-DE-0347',
    carrierCode: 'SV',
    service: bi('艺术品空运专线 · 门到门', 'Art air lane · door to door'),
    lane: 'art_air',
    origin: '成都 CTU',
    destCountry: 'DE',
    destCity: 'Köln',
    contents: bi('《麦垛与教堂》1200×900mm 含恒湿展示柜', 'Haystacks & Cathedral, 1200×900 mm, with climate case'),
    artworkId: 'SV-0347',
    chargeableKg: 31.5,
    declaredUsd: 9540,
    incoterm: 'DAP',
    hsCode: '4602.19 / 9701.10（以海关归类为准）',
    stage: 'importc',
    status: 'customs',
    eta: '2026-12-11',
    nodes: [
      { time: '11-28 09:20', stage: 'picked', status: bi('工坊交货，木架封箱完成', 'Collected from studio, crate sealed'), place: 'Sanmenxia' },
      { time: '11-29 14:05', stage: 'picked', status: bi('装箱加调湿内衬与记录仪', 'Humidity liner and logger fitted'), place: "Xi'an" },
      { time: '12-01 07:40', stage: 'export', status: bi('出口报关放行', 'Export declaration released'), place: 'CTU' },
      { time: '12-02 21:15', stage: 'linehaul', status: bi('空运干线离港', 'Departed on line haul'), place: 'CTU → FRA' },
      { time: '12-04 06:30', stage: 'linehaul', status: bi('抵达法兰克福货站', 'Arrived Frankfurt cargo terminal'), place: 'FRA' },
      { time: '12-05 11:00', stage: 'importc', status: bi('进口清关中，等待查验放行', 'Import clearance in progress, awaiting inspection'), place: 'DE' },
    ],
    humidity: [
      { day: '12-01', rh: 52 }, { day: '12-02', rh: 54 }, { day: '12-03', rh: 51 },
      { day: '12-04', rh: 56 }, { day: '12-05', rh: 53 },
    ],
  },
  {
    no: 'SV-2411-US-0198',
    carrierCode: 'SV',
    service: bi('空运专线 · DHL 末端', 'Air lane · DHL last mile'),
    lane: 'art_air',
    origin: '西安 XIY',
    destCountry: 'US',
    destCity: 'San Francisco',
    contents: bi('家族肖像 600×900mm 实木框', 'Family portrait, 600×900 mm, solid wood frame'),
    artworkId: 'SV-0198',
    chargeableKg: 12.8,
    declaredUsd: 2640,
    incoterm: 'DDP',
    hsCode: '4602.19',
    stage: 'delivered',
    status: 'delivered',
    eta: '2026-11-19',
    nodes: [
      { time: '11-08 10:00', stage: 'picked', status: bi('工坊交货', 'Collected from studio'), place: 'Hua County' },
      { time: '11-10 08:30', stage: 'export', status: bi('出口放行', 'Export released'), place: 'XIY' },
      { time: '11-12 17:20', stage: 'linehaul', status: bi('干线离港', 'Line haul departed'), place: 'XIY → ANC → SFO' },
      { time: '11-15 05:45', stage: 'importc', status: bi('清关放行，缴纳关税与增值税', 'Cleared, duty and tax paid'), place: 'SFO' },
      { time: '11-16 09:10', stage: 'lastmile', status: bi('末端派送中', 'Out for delivery'), place: 'San Francisco' },
      { time: '11-16 14:26', stage: 'delivered', status: bi('已签收，箱内湿度正常', 'Delivered, in-box humidity nominal'), place: 'San Francisco' },
    ],
    humidity: [
      { day: '11-10', rh: 49 }, { day: '11-12', rh: 52 }, { day: '11-14', rh: 50 }, { day: '11-16', rh: 48 },
    ],
  },
  {
    no: 'SV-2410-AE-0142',
    carrierCode: 'SV',
    service: bi('海运拼箱 · 恒温柜', 'Sea LCL · climate container'),
    lane: 'sea_lcl',
    origin: '上海 NSG',
    destCountry: 'AE',
    destCity: 'Dubai',
    contents: bi('《沙漠驼铃》三片分体 + 铝蜂窝基材', 'Caravan in the Dunes, 3 slices on honeycomb'),
    artworkId: 'SV-0142',
    chargeableKg: 168,
    declaredUsd: 11760,
    incoterm: 'DAP',
    hsCode: '4602.19',
    stage: 'linehaul',
    status: 'in_transit',
    eta: '2027-01-08',
    nodes: [
      { time: '10-22 09:00', stage: 'picked', status: bi('工坊交货，分片木架封箱', 'Collected, sliced panels crated'), place: 'Sanmenxia' },
      { time: '10-26 13:40', stage: 'export', status: bi('上海港报关放行', 'Export released at Shanghai'), place: 'NSG' },
      { time: '10-28 06:00', stage: 'linehaul', status: bi('装船离港', 'Loaded, vessel departed'), place: 'NSG → Jebel Ali' },
      { time: '11-19 22:10', stage: 'linehaul', status: bi('中转港停靠', 'Transit at feeder port'), place: 'Salalah' },
    ],
    humidity: [
      { day: '10-28', rh: 55 }, { day: '11-05', rh: 58 }, { day: '11-12', rh: 57 }, { day: '11-19', rh: 60 },
    ],
    alert: bi('海运途中遇沙尘暴港口拥堵，预计延误 4 天，已同步客户。', 'Sandstorm congestion at the destination port — 4 days late, buyer notified.'),
  },
  {
    no: 'SF3261189045JP',
    carrierCode: 'SF',
    service: bi('空运 · 顺丰国际', 'Air · SF International'),
    lane: 'air_parcel',
    origin: '成都 CTU',
    destCountry: 'JP',
    destCity: 'Kyoto',
    contents: bi('二十四节气挂屏 ×24（分两批）', 'Solar Terms set ×24 (two batches)'),
    artworkId: 'SV-0221',
    chargeableKg: 9.4,
    declaredUsd: 2300,
    incoterm: 'DDP',
    hsCode: '4602.19',
    stage: 'lastmile',
    status: 'in_transit',
    eta: '2026-12-08',
    nodes: [
      { time: '11-30 11:20', stage: 'picked', status: bi('合作社交货', 'Collected from cooperative'), place: 'Guangyuan' },
      { time: '12-02 09:05', stage: 'export', status: bi('出口放行', 'Export released'), place: 'CTU' },
      { time: '12-03 19:30', stage: 'linehaul', status: bi('干线离港', 'Line haul departed'), place: 'CTU → KIX' },
      { time: '12-05 10:15', stage: 'importc', status: bi('清关放行', 'Import cleared'), place: 'KIX' },
      { time: '12-06 08:40', stage: 'lastmile', status: bi('京都网点派送中', 'Out for delivery in Kyoto'), place: 'Kyoto' },
    ],
  },
  {
    no: 'SV-2409-GB-0330',
    carrierCode: 'SV',
    service: bi('空运专线 · UPS', 'Art air lane · UPS'),
    lane: 'art_air',
    origin: '郑州 CGO',
    destCountry: 'GB',
    destCity: 'London',
    contents: bi('《锦鲤·溯流》双联 800×600mm ×2', 'Koi Upstream diptych, 800×600 mm ×2'),
    artworkId: 'SV-0330',
    chargeableKg: 18.6,
    declaredUsd: 4290,
    incoterm: 'DAP',
    hsCode: '4602.19',
    stage: 'importc',
    status: 'exception',
    eta: '待定 TBD',
    nodes: [
      { time: '09-14 09:00', stage: 'picked', status: bi('工坊交货', 'Collected from studio'), place: 'Sanmenxia' },
      { time: '09-16 12:00', stage: 'export', status: bi('出口放行', 'Export released'), place: 'CGO' },
      { time: '09-18 20:40', stage: 'linehaul', status: bi('干线离港', 'Line haul departed'), place: 'CGO → LHR' },
      { time: '09-20 07:25', stage: 'importc', status: bi('抵达伦敦，海关要求补充材质说明', 'Arrived London; customs requested a material declaration'), place: 'LHR' },
      { time: '09-23 16:10', stage: 'importc', status: bi('已提交植物检疫与材质文件，等待复审', 'Phytosanitary and material docs filed, under review'), place: 'LHR' },
    ],
    alert: bi(
      '清关查验滞留：植物源材料需提供熏蒸证明与材质成分表。平台已提交，预计 3 个工作日内放行。',
      'Held at customs inspection: plant-origin material needs a fumigation certificate and material composition sheet. Filed by the platform, release expected within 3 working days.',
    ),
  },
  {
    no: 'SV-2412-QA-0362',
    carrierCode: 'SV',
    service: bi('空运小包 · 分批', 'Air parcel · in batches'),
    lane: 'air_parcel',
    origin: '郑州 CGO',
    destCountry: 'QA',
    destCity: 'Doha',
    contents: bi('《鹤归》伴手礼 ×200（无框软包）', 'Cranes Returning ×200, frameless soft pack'),
    artworkId: 'SV-0362',
    chargeableKg: 42,
    declaredUsd: 5280,
    incoterm: 'DAP',
    hsCode: '4602.19',
    stage: 'picked',
    status: 'awaiting',
    eta: '2026-12-22',
    nodes: [
      { time: '12-05 15:00', stage: 'picked', status: bi('首批发货标签已生成，待揽收', 'Batch 1 labels created, awaiting pickup'), place: 'Shangqiu' },
      { time: '12-06 10:30', stage: 'picked', status: bi('合作社完成 60 件质检', '60 pieces QC-passed at cooperative'), place: 'Shangqiu' },
    ],
  },
]

export function normalizeNo(input: string): string {
  return input.trim().toUpperCase().replace(/[\s]/g, '')
}

export function findShipment(input: string): Shipment | undefined {
  const clean = normalizeNo(input)
  if (!clean) return undefined
  return shipments.find((s) => normalizeNo(s.no) === clean)
}

/** Loose match so a partial number still returns something useful. */
export function searchShipments(query: string, limit = 3): Shipment[] {
  const clean = normalizeNo(query)
  if (!clean) return []
  return shipments.filter((s) => normalizeNo(s.no).includes(clean)).slice(0, limit)
}

export const demoTrackingNumbers = shipments.map((s) => s.no)

export function carrierOf(s: Shipment): Carrier | undefined {
  return carriers.find((c) => c.code === s.carrierCode)
}

export const statusLabel: Record<ShipmentStatus, Bi> = {
  awaiting: bi('待发运', 'Awaiting pickup'),
  in_transit: bi('运输中', 'In transit'),
  customs: bi('清关中', 'At customs'),
  exception: bi('异常滞留', 'Exception'),
  delivered: bi('已签收', 'Delivered'),
}

export const statusTone: Record<ShipmentStatus, string> = {
  awaiting: 'neutral',
  in_transit: 'info',
  customs: 'warn',
  exception: 'danger',
  delivered: 'ok',
}

/** Customs paperwork the platform files for plant-origin artwork — surfaced in the UI and the assistant. */
export const customsChecklist: { item: Bi; note: Bi }[] = [
  { item: bi('商业发票 + 装箱单', 'Commercial invoice + packing list'), note: bi('申报价值须与订单一致', 'Declared value must match the order') },
  { item: bi('熏蒸 / 植物检疫证明', 'Fumigation / phytosanitary certificate'), note: bi('植物源材料必备，多数目的国强制', 'Mandatory for plant-origin material in most markets') },
  { item: bi('材质成分表', 'Material composition declaration'), note: bi('麦秆、染料、基材、胶黏剂逐项列明', 'Straw, dyes, substrate and adhesive listed separately') },
  { item: bi('非遗 / 手工艺说明', 'Handmade / heritage attestation'), note: bi('支持归类与部分市场关税减免谈判', 'Supports classification and duty negotiation') },
  { item: bi('一物一码溯源记录', 'Per-piece provenance record'), note: bi('海关与买家共用同一编号', 'Same code used by customs and the buyer') },
]
