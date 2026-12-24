// 各站“关键数字”补充（plus-*.js 之外的），每条都有出处和年份；没有可靠出处的不写。
const SOOCHOW = '东吴证券研究所《半导体设备 2025 年报 & 2026 一季报总结》，2026-05-19';
const BOCI = '中银证券《半导体材料涨价深度报告》，2026-08-05';
const eq = (share, local) => [
  ...(share ? [{ label: '占前道设备价值', value: share, source: SOOCHOW, year: '2026' }] : []),
  ...(local ? [{ label: '国产化率', value: local, note: '不同机构口径差别大', source: SOOCHOW, year: '2026' }] : []),
];
export const FIGURES = {
  design: {
    gate: [
      { label: '中国芯片设计业销售额', value: '8261.1 亿元', note: '同比增长 24.8%', source: '中国半导体行业协会，东方财富 2026-06-26 报道', year: '2025' },
      { label: '国内设计企业', value: '约 3900 家', note: '八成以上是小微企业', source: '中国半导体行业协会，东方财富 2026-06-26 报道', year: '2026' },
    ],
  },
  equip: {
    overview: [
      { label: '全球半导体设备销售额', value: '1351 亿美元', note: '其中中国大陆 493 亿美元', source: 'SEMI，2026-04-07', year: '2025' },
      { label: '设备国产化率', value: '约 29%', note: '零部件整体约 7.1%', source: '观点网，2026-11-20', year: '2026' },
    ],
    clean: eq('约 5%', '约 50%–60%'), depo: eq('约 23%', '约 25%'), track: eq(null, '不足 10%'),
    scanner: [...eq('约 21%', '前道不足 1%'), { label: '一台高数值孔径 EUV', value: '约 3.5 亿美元', source: '路透社，2024-02-09', year: '2024' }],
    etch: eq('约 21%', '约 55%–65%'), metro: eq('约 11%', '不足 10%'), implant: eq(null, '不足 20%'), cmp: eq(null, '约 30%–40%'),
    strip: [{ label: '屹唐股份全球份额', value: '34.6%', note: '干法去胶，全球第二', source: 'Gartner，同花顺财经 2025-06-19 转引', year: '2023' }],
  },
  materials: {
    overview: [
      { label: '全球半导体材料销售额', value: '732 亿美元', note: '晶圆制造材料 458 亿，封装材料 274 亿', source: `SEMI 数据，${BOCI}转引`, year: '2025' },
    ],
    wafer: [
      { label: '全球硅片收入', value: '约 114 亿美元', source: 'SEMI，2026-02-10', year: '2025' },
      { label: '12 英寸国产化率', value: '10%–35%', note: '低值：大公国际 2024 年约 10%；高值：中银证券 2025 年约 35%', source: `大公国际《半导体材料国产替代破局之道》；${BOCI}`, year: '2024–2025' },
    ],
    mask: [{ label: '全球半导体掩膜版', value: '约 60.8 亿美元', source: 'SEMI 数据，民生证券 2025-10-10 转引', year: '2025 预计' }],
    resist: [{ label: '中高端光刻胶国产化率', value: '普遍低于 15%', source: '大公国际《半导体材料国产替代破局之道》', year: '2024' }],
    gas: [
      { label: '全球电子气体', value: '约 63.4 亿美元', source: 'TECHCET，2025-06-09', year: '2025' },
      { label: '电子特气国产化率', value: '约 15%', note: '六氟化钨这一种已到 65% 以上（2026 年 6 月）', source: `大公国际《半导体材料国产替代破局之道》；${BOCI}`, year: '2024' },
    ],
    wet: [{ label: '最高等级 G5 国产化率', value: '25%–30%', note: '通用品类 50%–80%', source: BOCI, year: '2026' }],
    cmp: [{ label: '全球 CMP 抛光材料', value: '约 36 亿美元', source: 'TECHCET，2025-06-12', year: '2025 预测' }],
    target: [{ label: '全球溅射靶材', value: '约 14.5 亿美元', source: 'TECHCET，2025-04-04', year: '2025 预测' }],
    pack: [
      { label: '全球封装材料', value: '约 274 亿美元', note: '同比增长 9.3%', source: 'SEMI，2026-05-12', year: '2025' },
      { label: '环氧塑封料国产化率', value: '约 30%', source: BOCI, year: '2026' },
    ],
  },
  packaging: {
    overview: [
      { label: '长电科技主营毛利率', value: '13.95%', source: '证券之星，2026-07-12', year: '2025' },
      { label: '日月光合并毛利率', value: '17.7%', source: '日月光投控 2025 年第四季及全年财务结果，2026-02-05', year: '2025' },
    ],
    thinning: [{ label: '晶圆厚度', value: '约 750 → 50–75 微米', source: '维基百科 Wafer backgrinding 词条，2026-12 查阅', year: '常见值' }],
    dicing: [{ label: '划片机主轴转速', value: '最高 6 万转/分钟', source: '迪思科官网 DAD3351 规格', year: '2026' }],
    cowos: [{ label: '台积电 CoWoS 月产能', value: '12 万–14 万片', note: '2026 年有望达到', source: 'TrendForce 2026-06-15 转引台湾《经济日报》', year: '2026 预计' }],
    hbm: [{ label: 'HBM3E 标准厚度', value: '720 微米', note: '12 层都装在里面', source: 'TrendForce，2026-03-06', year: 'HBM3E' }],
  },
};
