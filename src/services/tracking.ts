/* ============================================================
   服务适配层 · 物流查询
   Turns a carrier payload into the app's own Shipment shape, and
   falls back to the local demo table when the backend is absent,
   slow or wrong. Swap point for 17TRACK / 快递100.
   ============================================================ */

import { bi } from '../i18n/lang'
import { findShipment, laneByKey, normalizeNo, stageIndex } from '../data/logistics'
import type { LaneKey, ScanNode, Shipment, ShipmentStatus } from '../data/logistics'
import type { StageKey } from '../data/content'
import { requestJson } from './http'
import type { HttpDeps } from './http'
import type { DataOrigin, ServiceConfig } from './config'

/** One concept per pattern — the same rule the assistant's intent scoring uses. */
const STATUS_RULES: { status: ShipmentStatus; test: RegExp }[] = [
  { status: 'exception', test: /undeliver|not delivered|failure|returned|refused|damaged|exception|疑难|退签|退回|退件|无法投递|扣关/i },
  { status: 'delivered', test: /delivered|signed|completed|已签收|签收完成|投递成功|签收人/i },
  { status: 'customs', test: /customs|clearance|held|inspection|清关|海关|查验|报关/i },
  { status: 'in_transit', test: /in transit|transit|departed|arrived|linehaul|flight|vessel|运输中|在途|干线|到达/i },
  { status: 'awaiting', test: /information received|label|awaiting|not yet|待发货|待揽收|待发运|已下单|未揽收/i },
  { status: 'in_transit', test: /picked|collected|received by carrier|揽收|收寄|已收件/i },
]

const STAGE_RULES: { stage: StageKey; test: RegExp }[] = [
  { stage: 'delivered', test: /delivered|signed for|已签收|签收完成|投递成功|签收人/i },
  { stage: 'lastmile', test: /out for delivery|with courier|for delivery|派送|派件|末端/i },
  { stage: 'importc', test: /import|destination customs|cleared import|进口清关|目的国海关/i },
  { stage: 'linehaul', test: /departed|left the|in transit|arrived|linehaul|vessel|flight|干线|离港|航班|船/i },
  { stage: 'export', test: /export|export customs|放行|出口清关|离境/i },
  { stage: 'picked', test: /picked|collected|received|揽收|收寄|已收件|取件/i },
]

export function mapStatus(text: string): ShipmentStatus {
  return STATUS_RULES.find((r) => r.test.test(text))?.status ?? 'in_transit'
}

export function mapStage(text: string, fallback: StageKey = 'linehaul'): StageKey {
  return STAGE_RULES.find((r) => r.test.test(text))?.stage ?? fallback
}

export interface CarrierEvent {
  time: string
  description: string
  location: string
}

export interface CarrierStatus {
  number: string
  /** The carrier's own wording, kept so a wrong mapping is still debuggable. */
  rawStatus: string
  status: ShipmentStatus
  events: CarrierEvent[]
  eta?: string
  laneHint?: string
}

const asRecord = (v: unknown): Record<string, unknown> | undefined =>
  v !== null && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined

const str = (v: unknown): string => (typeof v === 'string' || typeof v === 'number' ? String(v) : '')

function readEvents(list: unknown): CarrierEvent[] {
  if (!Array.isArray(list)) return []
  return list
    .map((raw) => {
      const o = asRecord(raw)
      if (!o) return undefined
      const description = str(o.description ?? o.status ?? o.context ?? o.remark ?? o.activity ?? o.message)
      if (!description.trim()) return undefined
      return {
        time: str(o.date ?? o.time ?? o.time_iso ?? o.ftime ?? o.createTime).trim(),
        description: description.trim(),
        location: str(o.location ?? o.address ?? o.city ?? o.traceInfo ?? o.trackInfo).trim(),
      }
    })
    .filter((e): e is CarrierEvent => Boolean(e))
}

/** 17TRACK v2: data.accepted[] with a status object and a latest_event. */
export function parseSeventeen(payload: unknown): CarrierStatus[] {
  const root = asRecord(payload)
  const data = asRecord(root?.data)
  const accepted = Array.isArray(data?.accepted) ? data.accepted : Array.isArray(root?.accepted) ? root.accepted : []
  return accepted.map((raw) => {
    const o = asRecord(raw)
    const statusObj = asRecord(o?.status)
    const latest = asRecord(o?.latest_event)
    const rawStatus = str(statusObj?.status ?? o?.efl_ts ?? '')
    const kind = str(statusObj?.kind ?? '')
    const latestText = str(latest?.description ?? latest?.status ?? '')
    const misc = asRecord(o?.misc)
    const est = asRecord(misc?.estimated_date ?? o?.eta)
    const events = readEvents(o?.tracking ?? o?.events ?? (latest ? [latest] : []))
    return {
      number: str(o?.number).toUpperCase(),
      rawStatus: [kind, rawStatus, latestText].filter(Boolean).join(' / '),
      status: mapStatus([kind, rawStatus, latestText].join(' ')),
      events,
      eta: str(est?.date ?? o?.eta).trim() || undefined,
      laneHint: str(o?.service_name ?? o?.carrier),
    }
  })
}

/** 快递100 query result: state plus a flat trace list, oldest last in some feeds. */
export function parseKuaidi100(payload: unknown): CarrierStatus[] {
  const root = asRecord(payload)
  const rows = Array.isArray(root?.data) ? root.data : Array.isArray(root?.result) ? root.result : []
  const stateMap: Record<string, ShipmentStatus> = {
    '0': 'in_transit',
    '1': 'in_transit',
    '2': 'exception',
    '3': 'delivered',
    '4': 'exception',
    '5': 'in_transit',
    '7': 'awaiting',
    '8': 'customs',
  }
  const one: CarrierStatus | undefined = root
    ? {
        number: str(root.nu ?? root.trackNo).toUpperCase(),
        rawStatus: str(root.status ?? root.message),
        status: stateMap[str(root.state)] ?? mapStatus(str(root.state)),
        events: readEvents(rows),
        eta: str(root.remainingTime).trim() || undefined,
        laneHint: str(root.com),
      }
    : undefined
  return one ? [one] : []
}

/** A generic backend contract: whatever your server normalises the carrier into. */
export function parseCustom(payload: unknown): CarrierStatus[] {
  const root = asRecord(payload)
  const list = Array.isArray(root?.shipments) ? root.shipments : Array.isArray(root?.items) ? root.items : root ? [root] : []
  return list.map((raw) => {
    const o = asRecord(raw) ?? {}
    const text = str(o.status ?? o.state ?? o.latest)
    return {
      number: str(o.number ?? o.no ?? o.trackingNumber).toUpperCase(),
      rawStatus: text,
      status: (['awaiting', 'in_transit', 'customs', 'exception', 'delivered'] as ShipmentStatus[]).includes(text as ShipmentStatus)
        ? (text as ShipmentStatus)
        : mapStatus(text),
      events: readEvents(o.events ?? o.traces ?? o.scans),
      eta: str(o.eta).trim() || undefined,
      laneHint: str(o.lane ?? o.service),
    }
  })
}

const PARSERS = { seventeen: parseSeventeen, kuaidi100: parseKuaidi100, custom: parseCustom } as const

/** Oldest first — the Shipment contract the UI already renders, reversed at display time. */
function orderEvents(events: CarrierEvent[]): CarrierEvent[] {
  return [...events].sort((a, b) => (a.time > b.time ? 1 : a.time < b.time ? -1 : 0))
}

/**
 * Maps a carrier record onto the app's Shipment so every existing renderer keeps
 * working. The six-stage rail is derived from the newest event, so the invariant
 * the checks assert — the last node's stage equals the current stage — holds by
 * construction rather than by luck.
 */
export function toShipment(cs: CarrierStatus, lane: LaneKey = 'art_air'): Shipment {
  const events = orderEvents(cs.events)
  const newest = events[events.length - 1]
  const stage: StageKey = newest ? mapStage(`${newest.description} ${newest.location}`, 'linehaul') : 'linehaul'
  const nodes: ScanNode[] = events.map((e) => ({
    time: e.time || '—',
    stage: mapStage(`${e.description} ${e.location}`, stage),
    status: bi(e.description, e.description),
    place: e.location || '—',
  }))
  // A payload with no usable events still has to satisfy the stage invariant.
  if (!nodes.length) {
    nodes.push({ time: '—', stage, status: bi(cs.rawStatus || '—', cs.rawStatus || '—'), place: '—' })
  }
  return {
    no: cs.number,
    carrierCode: (cs.laneHint ?? '').slice(0, 3).toUpperCase() || 'SV',
    service: cs.laneHint ? bi(cs.laneHint, cs.laneHint) : bi('承运商回传服务', 'Service reported by the carrier'),
    lane,
    origin: '—',
    destCountry: (cs.number.match(/-([A-Z]{2})-/) ?? [])[1] ?? '—',
    destCity: newest?.location || '—',
    contents: bi('内容由承运商返回的原始描述提供', 'Contents as described by the carrier feed'),
    artworkId: '—',
    chargeableKg: 0,
    declaredUsd: 0,
    incoterm: '—',
    hsCode: '以申报为准',
    stage,
    status: cs.status,
    eta: cs.eta ?? '—',
    nodes,
    alert:
      cs.status === 'exception'
        ? bi('承运商标记异常，请以人工确认为准。', 'The carrier flags an exception — confirm with a person.')
        : undefined,
  }
}

export interface TrackingOutcome {
  shipment?: Shipment
  origin: DataOrigin
  /** Safe to log: never contains headers or credentials. */
  error?: string
  matched: number
}

export function parseByProvider(provider: ServiceConfig['tracking']['provider'], payload: unknown): CarrierStatus[] {
  if (provider === 'demo') return []
  return PARSERS[provider](payload)
}

/**
 * Live lookup with an offline fallback. When the backend is not configured the
 * local demo table answers, and the UI is told which one it is looking at.
 */
export async function lookupShipment(
  no: string,
  cfg: ServiceConfig,
  deps: HttpDeps = {},
): Promise<TrackingOutcome> {
  const clean = normalizeNo(no)
  if (!clean) return { shipment: undefined, origin: cfg.tracking.enabled ? 'live' : 'demo', matched: 0 }

  if (!cfg.tracking.enabled) {
    const local = findShipment(clean)
    return { shipment: local, origin: 'demo', matched: local ? 1 : 0 }
  }

  const res = await requestJson<unknown>(
    {
      base: cfg.apiBase,
      path: cfg.tracking.path,
      method: 'GET',
      query: { number: clean },
      timeoutMs: cfg.timeoutMs,
      retries: cfg.retries,
    },
    deps,
  )

  if (!res.ok) {
    const local = findShipment(clean)
    return { shipment: local, origin: 'fallback', error: `${res.error.kind} (${res.error.status ?? 'no status'})`, matched: local ? 1 : 0 }
  }

  const parsed = parseByProvider(cfg.tracking.provider, res.value).find((c) => !c.number || c.number === clean)
  if (!parsed) {
    const local = findShipment(clean)
    return { shipment: local, origin: 'fallback', error: 'empty: no record for this number', matched: local ? 1 : 0 }
  }

  const local = findShipment(clean)
  const merged = toShipment(parsed, local?.lane ?? laneByKey('art_air').key)
  if (!local) return { shipment: merged, origin: 'live', matched: 1 }

  // A carrier feed answers status and scan nodes, not the declared value or which
  // artwork is in the crate — those stay on the order record instead of becoming zero.
  return {
    shipment: {
      ...local,
      ...merged,
      nodes: merged.nodes.length ? merged.nodes : local.nodes,
      declaredUsd: merged.declaredUsd || local.declaredUsd,
      chargeableKg: merged.chargeableKg || local.chargeableKg,
      artworkId: local.artworkId,
      destCountry: merged.destCountry === '—' ? local.destCountry : merged.destCountry,
      destCity: merged.destCity === '—' ? local.destCity : merged.destCity,
      origin: merged.origin === '—' ? local.origin : merged.origin,
    },
    origin: 'live',
    matched: 1,
  }
}

/** Batch lookup is the real workflow: a buyer pastes several numbers at once. */
export async function lookupMany(nos: string[], cfg: ServiceConfig, deps: HttpDeps = {}): Promise<TrackingOutcome[]> {
  return Promise.all(nos.map((n) => lookupShipment(n, cfg, deps)))
}

export function stageProgress(s: Shipment): number {
  const idx = stageIndex(s.stage)
  return Math.round(((idx + 1) / 6) * 100) / 100
}
