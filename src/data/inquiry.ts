import { bi } from '../i18n/lang'
import type { Bi } from '../i18n/lang'

/* ============================================================
   询盘 / Enquiry
   工坊、产能与时效均为演示数据。Studios and capacity are demo
   values for the prototype.
   ============================================================ */

export interface Studio {
  key: string
  name: Bi
  region: Bi
  /** Subject keys this studio is fast at — used by the routing rule. */
  strengths: string[]
  maxSideCm: number
  /** Finished panels per month across its network. */
  monthlyCapacity: number
  /** Days added to (or saved from) the catalogue lead time. */
  leadBias: number
  packNote: Bi
}

export const studios: Studio[] = [
  {
    key: 'huaxian',
    name: bi('华县 · 麦艺工坊', 'Hua County studio'),
    region: bi('陕西渭南', 'Weinan, Shaanxi'),
    strengths: ['portrait', 'pet', 'flora'],
    maxSideCm: 150,
    monthlyCapacity: 40,
    leadBias: 0,
    packNote: bi('面部烫烙是它的强项，小幅肖像最快。', 'Facial pyrography is its strength; small portraits go fastest.'),
  },
  {
    key: 'sanmenxia',
    name: bi('三门峡 · 卢氏工坊', 'Sanmenxia studio'),
    region: bi('豫西', 'Western Henan'),
    strengths: ['landscape', 'architecture', 'flora'],
    maxSideCm: 300,
    monthlyCapacity: 25,
    leadBias: 3,
    packNote: bi('做得了两米半的整幅，也做铝蜂窝分体。', 'Handles panels up to two and a half metres, and honeycomb lamination.'),
  },
  {
    key: 'guangyuan',
    name: bi('广元 · 秸秆画合作社', 'Guangyuan cooperative'),
    region: bi('川北', 'Northern Sichuan'),
    strengths: ['landscape', 'flora', 'calligraphy'],
    maxSideCm: 200,
    monthlyCapacity: 220,
    leadBias: -4,
    packNote: bi('六到十位居家手工者并行，组数类订单最快。', 'Six to ten home makers run in parallel, so sets finish quickest.'),
  },
  {
    key: 'shangqiu',
    name: bi('商丘 · 麦香工坊', 'Shangqiu studio'),
    region: bi('豫东', 'Eastern Henan'),
    strengths: ['brand', 'calligraphy', 'pet'],
    maxSideCm: 120,
    monthlyCapacity: 320,
    leadBias: -6,
    packNote: bi('批量礼赠的主选：纹样骨架固定，纹理留给手工者。', 'The default for gift batches: fixed motif armature, free texture direction.'),
  },
  {
    key: 'beidahuang',
    name: bi('北大荒 · 麦秆画工坊', 'Beidahuang studio'),
    region: bi('黑龙江', 'Heilongjiang'),
    strengths: ['landscape', 'architecture', 'brand'],
    maxSideCm: 240,
    monthlyCapacity: 30,
    leadBias: 2,
    packNote: bi('寒地麦秆壁更厚，大幅山水的料从这里出。', 'Cold-region straw has thicker walls; large landscapes draw on it.'),
  },
]

export const studioByKey = (k: string): Studio | undefined => studios.find((s) => s.key === k)

export interface RfqOption {
  key: string
  label: Bi
  note: Bi
}

export const buyerTypes: RfqOption[] = [
  { key: 'hotel', label: bi('酒店 / 空间', 'Hotel or interior project'), note: bi('按楼层或门店拆批次', 'Split by floor or by site') },
  { key: 'retail', label: bi('买手店 / 画廊', 'Concept store or gallery'), note: bi('要可复制的规格与色差控制', 'Needs a repeatable spec and colour control') },
  { key: 'corporate', label: bi('企业礼赠', 'Corporate gifting'), note: bi('几十到几百件，含礼盒', 'Dozens to hundreds, boxed') },
  { key: 'private', label: bi('私人定制', 'Private commission'), note: bi('一件，常带照片或纪念意义', 'One piece, usually with a photograph behind it') },
  { key: 'museum', label: bi('展陈 / 收藏', 'Museum or collection'), note: bi('要溯源与保险文件', 'Needs provenance and insurance papers') },
  { key: 'studio', label: bi('设计工作室代理', 'Design studio acting for a client'), note: bi('需要可转发的双语规格单', 'Needs a bilingual sheet it can forward') },
]

export const intents: RfqOption[] = [
  { key: 'new', label: bi('全新定制', 'A new commission'), note: bi('出稿、复勾、打样都走一遍', 'Draft, refine, then a physical proof') },
  { key: 'repeat', label: bi('按已有案例翻单', 'Repeat of an existing case'), note: bi('沿用规格单，跳过出稿阶段', 'Reuses the spec sheet, skipping the proof stage') },
  { key: 'batch', label: bi('批量代工', 'Production batch'), note: bi('同款多件，纹理允许差异', 'Same design, many pieces, texture may vary') },
  { key: 'collab', label: bi('联名 / 纹样授权', 'Collaboration or motif licence'), note: bi('一幅画卖两次：原作加衍生', 'One artwork sold twice: original plus derivative') },
  { key: 'exhibit', label: bi('展陈借展', 'Exhibition loan'), note: bi('往返运输加保险与安装指导', 'Round-trip freight, insurance, fitting advice') },
]

/** Optional delivery requirements a buyer ticks; each one carries a cost or lead-time consequence. */
export interface RfqRequirement extends RfqOption {
  /** USD added per piece, 0 when it only affects paperwork. */
  addUsd: number
  /** Days added to lead time. */
  addDays: number
}

export const requirements: RfqRequirement[] = [
  { key: 'signed', label: bi('手工者署名', 'Maker signature'), note: bi('背面手写编号与姓名', 'Hand-written number and name on the reverse'), addUsd: 12, addDays: 0 },
  { key: 'certificate', label: bi('工艺证书与溯源', 'Craft certificate and provenance'), note: bi('一物一码，可给海关与买家共用', 'One code shared by customs and the buyer'), addUsd: 18, addDays: 1 },
  { key: 'sample', label: bi('先寄材质小样', 'Send a material sample first'), note: bi('染色批次与烫烙深浅可对实物', 'Lets dye batch and burn depth be checked in hand'), addUsd: 26, addDays: 7 },
  { key: 'install', label: bi('安装指导或现场拼接', 'Fitting guide or on-site assembly'), note: bi('分体作品必需', 'Mandatory for sliced panels'), addUsd: 90, addDays: 2 },
  { key: 'batched', label: bi('分批交付', 'Deliver in batches'), note: bi('首批先走，剩余按周次排', 'First batch moves, the rest follow by week'), addUsd: 0, addDays: 3 },
  { key: 'logger', label: bi('随箱湿度记录仪', 'In-box humidity logger'), note: bi('交付时导出曲线给买家', 'The curve is exported to the buyer at handover'), addUsd: 22, addDays: 0 },
]

/** What happens after an enquiry is filed — shown next to the generated sheet. */
export const rfqFlow: { at: Bi; what: Bi }[] = [
  { at: bi('当天', 'Same day'), what: bi('规格单编号生成，可按工序包拆单', 'The spec sheet gets a number and is split into process packages') },
  { at: bi('48 小时', '48 hours'), what: bi('匹配工坊抢单报价，含产能占用', 'Matching studios bid against their booked capacity') },
  { at: bi('3 个工作日', '3 working days'), what: bi('出稿与色域限制图，买家确认', 'Draft and gamut-clamped proof, awaiting the buyer') },
  { at: bi('确认后', 'After sign-off'), what: bi('分段收款，排产与工序质检开始', 'Staged payment, then scheduling and per-step checks') },
]
