import { bi } from '../i18n/lang'
import type { Bi } from '../i18n/lang'

/* ============================================================
   到手价 / Landed cost
   税率、税则与渠道倍率均为**示意口径**：麦秆画的归类在
   「草编制品」与「原作美术品」之间浮动，税负差别很大，
   实际以目的国海关裁定为准。Rates here are illustrative.
   ============================================================ */

export interface Tariff {
  country: string
  /** Duty on the goods value, 0..1. */
  duty: number
  /** Import-stage tax (VAT / GST / consumption tax) on the duty-inclusive value. */
  vat: number
  /** Whether plant-origin paperwork is routinely demanded at entry. */
  plantDocs: boolean
  note: Bi
}

export const tariffs: Tariff[] = [
  {
    country: 'DE',
    duty: 0.04,
    vat: 0.19,
    plantDocs: true,
    note: bi('欧盟对草编制品统一税则，原作美术品另有零税目录。', 'The EU applies one schedule to plaiting articles; original art works sit in a separate zero-rate line.'),
  },
  {
    country: 'FR',
    duty: 0.04,
    vat: 0.2,
    plantDocs: true,
    note: bi('手工艺品进口需附材质成分表，否则可能按工业制品归类。', 'Craft imports need a material declaration or risk being classed as industrial goods.'),
  },
  {
    country: 'IT',
    duty: 0.04,
    vat: 0.22,
    plantDocs: true,
    note: bi('设计类买手店常走寄售，进口环节税可递延。', 'Design buyers often consign, which defers the import tax.'),
  },
  {
    country: 'GB',
    duty: 0.04,
    vat: 0.2,
    plantDocs: true,
    note: bi('脱欧后单独税则，植物源材料要熏蒸证明。', 'A separate schedule after Brexit; plant material needs a fumigation certificate.'),
  },
  {
    country: 'NL',
    duty: 0.04,
    vat: 0.21,
    plantDocs: true,
    note: bi('鹿特丹清关快，但木质包装需熏蒸标识。', 'Rotterdam clears fast, though timber packing needs an ISPM mark.'),
  },
  {
    country: 'ES',
    duty: 0.04,
    vat: 0.21,
    plantDocs: true,
    note: bi('与德国同属欧盟税则区。', 'Same EU schedule as Germany.'),
  },
  {
    country: 'SE',
    duty: 0.04,
    vat: 0.25,
    plantDocs: true,
    note: bi('进口环节税高，寄售模式更常见。', 'High import tax, so consignment is the normal mode.'),
  },
  {
    country: 'CH',
    duty: 0,
    vat: 0.081,
    plantDocs: true,
    note: bi('草制品多为零关税，进口增值税按实物申报。', 'Plaiting goods are usually duty-free; VAT is declared on the physical value.'),
  },
  {
    country: 'US',
    duty: 0.05,
    vat: 0,
    plantDocs: true,
    note: bi('无进口环节增值税，但零售端各州收销售税；另有额外加征税则需单独核对。', 'No import VAT, but states tax the retail leg, and an additional tariff line must be checked case by case.'),
  },
  {
    country: 'CA',
    duty: 0.05,
    vat: 0.05,
    plantDocs: true,
    note: bi('联邦商品与服务税，省税在末端另计。', 'Federal GST applies; provincial tax is added at the till.'),
  },
  {
    country: 'MX',
    duty: 0.1,
    vat: 0.16,
    plantDocs: true,
    note: bi('手工制品需产地证明方可享较低税档。', 'Handmade goods need a certificate of origin to reach the lower rate.'),
  },
  {
    country: 'JP',
    duty: 0.048,
    vat: 0.1,
    plantDocs: true,
    note: bi('植物源检疫严格，干燥处理记录常被索取。', 'Strict plant quarantine; drying records are routinely requested.'),
  },
  {
    country: 'KR',
    duty: 0.08,
    vat: 0.1,
    plantDocs: true,
    note: bi('美术品与工艺品税档不同，归类先谈。', 'Art and craft sit in different lines — settle classification first.'),
  },
  {
    country: 'TW',
    duty: 0.07,
    vat: 0.05,
    plantDocs: true,
    note: bi('查验以材质为主。', 'Inspection focuses on the declared material.'),
  },
  {
    country: 'SG',
    duty: 0,
    vat: 0.09,
    plantDocs: false,
    note: bi('几乎零关税，新加坡销售税在进口时一并征收。', 'Effectively duty-free; Singapore tax is collected at entry.'),
  },
  {
    country: 'MY',
    duty: 0.1,
    vat: 0.08,
    plantDocs: false,
    note: bi('销售与服务税替代增值税，税率随品类浮动。', 'A sales and service tax replaces VAT and moves by category.'),
  },
  {
    country: 'TH',
    duty: 0.1,
    vat: 0.07,
    plantDocs: true,
    note: bi('酒店项目采购通常走保税仓再完税。', 'Hotel projects usually clear from a bonded store.'),
  },
  {
    country: 'AE',
    duty: 0.05,
    vat: 0.05,
    plantDocs: false,
    note: bi('海湾统一低税则，自贸区转口可再递延。', 'A single GCC rate; a free-zone transit can defer it again.'),
  },
  {
    country: 'QA',
    duty: 0.05,
    vat: 0,
    plantDocs: false,
    note: bi('会议礼宾批量件常一次性清关，需装箱明细逐件对应。', 'Conference batches clear in one entry, so the packing list must map piece by piece.'),
  },
  {
    country: 'SA',
    duty: 0.12,
    vat: 0.15,
    plantDocs: true,
    note: bi('需要符合性证书，木质框架另有一道检验。', 'Requires a conformity certificate; timber frames get an extra check.'),
  },
  {
    country: 'AU',
    duty: 0.05,
    vat: 0.1,
    plantDocs: true,
    note: bi('生物安全审查最严，麦秆制品必须经熏蒸与申报。', 'The strictest biosecurity of the set — straw must be fumigated and declared.'),
  },
  {
    country: 'NZ',
    duty: 0.05,
    vat: 0.15,
    plantDocs: true,
    note: bi('与澳洲同源的检疫要求，干燥度需实测。', 'Same quarantine lineage as Australia; moisture content is measured.'),
  },
  {
    country: 'ZA',
    duty: 0.4,
    vat: 0.15,
    plantDocs: true,
    note: bi('对工艺品设较高保护性关税。', 'Craft goods face a protective rate.'),
  },
  {
    country: 'BR',
    duty: 0.16,
    vat: 0.18,
    plantDocs: true,
    note: bi('州税叠加后到手成本波动大。', 'State tax on top makes the landed figure swing.'),
  },
]

const zoneDefault: Record<string, Tariff> = {
  A: { country: 'A', duty: 0.05, vat: 0.1, plantDocs: true, note: bi('按东亚与东南亚常见税档估算。', 'Estimated on the usual East and South-East Asian band.') },
  B: { country: 'B', duty: 0.04, vat: 0.2, plantDocs: true, note: bi('按欧盟统一税则估算。', 'Estimated on the EU schedule.') },
  C: { country: 'C', duty: 0.05, vat: 0.05, plantDocs: true, note: bi('北美以联邦税计，州税在零售端。', 'Federal tax only; state tax lands at retail.') },
  D: { country: 'D', duty: 0.05, vat: 0.05, plantDocs: false, note: bi('海湾合作委员会统一税则。', 'The Gulf customs union schedule.') },
  E: { country: 'E', duty: 0.05, vat: 0.1, plantDocs: true, note: bi('大洋洲检疫要求高，税档中等。', 'Oceania is strict on quarantine, middling on tax.') },
}

/** Zone fallback so a country outside the tariff table still returns a usable figure. */
function zoneKeyOf(country: string): keyof typeof zoneDefault {
  if (['JP', 'KR', 'SG', 'MY', 'TH', 'TW'].includes(country)) return 'A'
  if (['GB', 'DE', 'FR', 'IT', 'NL', 'ES', 'SE', 'CH', 'PT', 'PL', 'BE', 'AT', 'DK', 'NO', 'FI'].includes(country)) return 'B'
  if (['US', 'CA', 'MX'].includes(country)) return 'C'
  if (['AE', 'QA', 'SA', 'KW', 'BH', 'OM'].includes(country)) return 'D'
  return 'E'
}

export function tariffFor(country: string): Tariff {
  return tariffs.find((t) => t.country === country) ?? { ...zoneDefault[zoneKeyOf(country)], country }
}

/* ============================================================
   销售渠道 / Channels
   ============================================================ */

export interface Channel {
  key: string
  label: Bi
  /** Retail price the channel can hold, as a multiple of landed cost. */
  multiple: number
  /** Share of the retail price the channel itself keeps. */
  take: number
  /** Days between delivery and getting paid. */
  cashDays: number
  note: Bi
}

export const channels: Channel[] = [
  {
    key: 'dtc',
    label: bi('独立站直销', 'Own storefront, direct'),
    multiple: 1.85,
    take: 0.18,
    cashDays: 2,
    note: bi('流量与支付成本换掉全部渠道分成，回款最快。', 'Traffic and payment costs replace the channel cut, and cash arrives fastest.'),
  },
  {
    key: 'concept',
    label: bi('买手店 / 寄售', 'Concept store, consigned'),
    multiple: 2.2,
    take: 0.45,
    cashDays: 45,
    note: bi('卖出去才结算，压 45 天账期。', 'Settled only when it sells, on 45 days of terms.'),
  },
  {
    key: 'gallery',
    label: bi('画廊 / 代理', 'Gallery representation'),
    multiple: 2.8,
    take: 0.5,
    cashDays: 60,
    note: bi('署名与展览叙事能撑住溢价，代价是五五分成。', 'A signed show supports the premium at a fifty-fifty split.'),
  },
  {
    key: 'project',
    label: bi('空间项目直供', 'Direct to an interior project'),
    multiple: 2.4,
    take: 0.3,
    cashDays: 75,
    note: bi('酒店与餐饮连锁一次几十件，含安装与验收。', 'Hotels and restaurant groups take dozens at a time, fitting and acceptance included.'),
  },
  {
    key: 'wholesale',
    label: bi('批发给进口商', 'Wholesale to an importer'),
    multiple: 1.35,
    take: 0.22,
    cashDays: 90,
    note: bi('走量、账期长，终端故事与售后都不在你手里。', 'Volume with long terms — and neither the end story nor the service sits with you.'),
  },
]

export const channelByKey = (k: string): Channel => channels.find((c) => c.key === k) ?? channels[0]

/** Proofing, mould and sample investment on a first order — the figure the break-even line divides. */
export const firstOrderFixedUsd = 1200

/** What the same panel costs when bought through an import wholesaler instead of commissioned direct. */
export const wholesaleExtraFactor = 1.45
