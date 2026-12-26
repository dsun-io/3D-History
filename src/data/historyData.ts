export {
  EVENT_DOMAINS,
  HISTORICAL_EVENTS,
  type DomainMeta,
  type EventDomain,
  type HistoricalArc,
  type HistoricalEvent,
  type MiniatureType,
  type SfxType,
} from './events88';
import type { HistoricalArc } from './events88';

export type EraId =
  | 'ww1'
  | 'interwar'
  | 'ww2'
  | 'coldwar_early'
  | 'reform_detente'
  | 'globalization'
  | 'bri_shift'
  | 'christmas_2026';

export type CameraPresetId =
  | 'global'
  | 'china'
  | 'europe'
  | 'indo_pacific'
  | 'middle_east';

export interface BlocLegendItem {
  id: string;
  name: string;
  color: string;
  description: string;
}

export interface HistoricalEra {
  id: EraId;
  shortLabel: string;
  name: string;
  startYear: number;
  endYear: number;
  defaultYear: number;
  orderHeadline: string;
  worldOverview: string;
  chinaOverview: string;
  chinaFocalCoords: [number, number];
  chinaFocalCity: string;
  blocs: BlocLegendItem[];
  countryGroups: Record<string, string[]>; // blocId -> ISO 3166-1 numeric string IDs
  defaultLandColor: string;
  ambientArcs: HistoricalArc[];
}

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export const TIMELINE_MIN = 1914.5;
export const TIMELINE_MAX = 2026.98; // 2026年12月25日

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'global',
    label: '全球沙盘',
    position: [0, 24.4, 23.2],
    target: [0, -0.2, 1.4],
  },
  {
    id: 'china',
    label: '中国与东亚',
    position: [11.5, 10.2, 7.2],
    target: [8.4, 0.3, -3.4],
  },
  {
    id: 'europe',
    label: '欧洲战区',
    position: [-1.4, 9.5, 5.2],
    target: [-0.8, 0.3, -4.8],
  },
  {
    id: 'indo_pacific',
    label: '亚太海权',
    position: [14.8, 12.0, 9.6],
    target: [10.6, 0.2, -1.8],
  },
  {
    id: 'middle_east',
    label: '中东枢轴',
    position: [3.2, 9.2, 6.2],
    target: [2.4, 0.3, -2.7],
  },
];

// Reusable ISO numeric groups for historical empires & geopolitical blocs
const USSR_CORE = ['643', '804', '112', '398', '860', '795', '417', '762', '031', '051', '268'];
const BALTICS = ['440', '428', '233'];
const WARSAW_EAST = ['616', '203', '703', '348', '642', '100'];
const BRITISH_EMPIRE_1914 = [
  '826', '372', '124', '036', '554', '356', '586', '050', '104', '458',
  '818', '729', '710', '566', '404', '800', '288', '716', '894', '072', '516', '144', '887',
];
const FRENCH_EMPIRE_1914 = [
  '250', '012', '504', '788', '466', '562', '148', '686', '384', '450',
  '704', '116', '418', '120', '266', '178', '140', '854', '324', '204', '478',
];
const CENTRAL_POWERS_1914 = [
  '276', '040', '348', '203', '703', '191', '705', '705', '070',
  '792', '760', '368', '400', '376', '275', '422', '100', '834',
];
const EU_CORE = [
  '250', '276', '380', '724', '620', '528', '056', '442', '040', '300',
  '372', '208', '752', '246', '616', '203', '703', '348', '642', '100',
  '191', '705', '440', '428', '233',
];
const NATO_WEST_COLDWAR = [
  '840', '124', '826', '250', '276', '380', '528', '056', '578', '208',
  '352', '620', '300', '792', '724', '392', '410', '036', '554', '608', '764',
];
const NON_ALIGNED = [
  '356', '360', '818', '688', '012', '288', '566', '404', '834', '180',
  '231', '504', '788', '586', '050', '104', '458', '144', '076', '032', '484', '170', '604', '152',
];
const BRI_PARTNERS_MAIN = [
  '398', '860', '795', '417', '762', '586', '360', '458', '764', '704', '116', '418', '104',
  '818', '682', '784', '364', '368', '792', '300', '380', '348', '688', '616', '112',
  '404', '231', '834', '566', '710', '012', '504', '604', '152', '032', '076', '862', '643',
];
const BRICS_PLUS_2026 = [
  '643', '356', '076', '710', '818', '231', '364', '784', '682', '360',
  '398', '458', '764', '704', '566', '012', '792', '586', '032', '604', '152',
];
const WESTERN_ALLIANCE_2026 = [
  '840', '124', '826', ...EU_CORE, '578', '352', '756', '392', '410', '036', '554',
];

export const HISTORICAL_ERAS: HistoricalEra[] = [
  {
    id: 'ww1',
    shortLabel: '一战 1914',
    name: '第一次世界大战与旧帝国崩解',
    startYear: 1914.5,
    endYear: 1918.99,
    defaultYear: 1916.2,
    orderHeadline: '协约国与同盟国殊死搏杀 · 四大帝国瓦解前夜',
    worldOverview:
      '萨拉热窝枪声引爆欧洲列强百年矛盾，堑壕战与海权封锁席卷全球。至1918年，德意志、奥匈、奥斯曼与沙皇俄国四大帝国相继解体，十月革命诞生世界首个社会主义政权，旧欧洲中心格局开始动摇。',
    chinaOverview:
      '中国处于北洋时期，日本借机出兵山东并提出“二十一条”。1917年中国对德奥宣战，约14万华工远赴欧洲西线支援协约国后勤，成为战胜国一员，却在战后巴黎和会遭遇外交屈辱，孕育出五四运动的历史巨浪。',
    chinaFocalCoords: [39.9, 116.4],
    chinaFocalCity: '北京',
    defaultLandColor: '#586069',
    blocs: [
      { id: 'china', name: '中华民国（战胜国/华工赴欧）', color: '#C93B32', description: '北洋政府时期，1917参战并派遣14万华工赴欧' },
      { id: 'entente', name: '协约国及殖民体系', color: '#3F729B', description: '英、法、俄、意、日及1917年参战的美国' },
      { id: 'central', name: '同盟国阵营', color: '#8C6239', description: '德意志帝国、奥匈帝国、奥斯曼帝国、保加利亚' },
      { id: 'neutral', name: '中立与美洲/其他地区', color: '#586069', description: '西班牙、北欧、瑞士及拉美各国' },
    ],
    countryGroups: {
      china: ['156'],
      central: CENTRAL_POWERS_1914,
      entente: [
        ...BRITISH_EMPIRE_1914,
        ...FRENCH_EMPIRE_1914,
        ...USSR_CORE,
        ...BALTICS,
        '246', '616', '380', '434', '688', '056', '180', '620', '024', '508',
        '392', '408', '410', '158', '840', '608', '300', '642', '076',
      ],
    },
    ambientArcs: [
      {
        id: 'ww1-labor',
        label: '14万中国劳工赴欧航线',
        from: [36.07, 120.38],
        to: [49.44, 1.1],
        kind: 'china_link',
        color: '#E5BE6D',
      },
      {
        id: 'ww1-atlantic',
        label: '美国远征军跨大西洋增援',
        from: [40.71, -74.0],
        to: [48.39, -4.48],
        kind: 'naval',
        color: '#5B9BD5',
      },
    ],
  },
  {
    id: 'interwar',
    shortLabel: '战间期 1919',
    name: '凡尔赛-华盛顿体系与风暴前夜',
    startYear: 1919.0,
    endYear: 1938.99,
    defaultYear: 1931.7,
    orderHeadline: '新帝国版图重划 · 大萧条与东方抗战先声',
    worldOverview:
      '凡尔赛和约重塑欧洲与中东版图，波兰、捷克斯洛伐克、土耳其等民族国家涌现，苏联正式成立并快速工业化。1929年全球大萧条摧毁脆弱和平，德意日法西斯势力崛起，英法绥靖政策未能阻止新世界大战逼近。',
    chinaOverview:
      '1919年五四运动开启新民主主义革命，1921年中国共产党成立。1931年“九一八事变”打响世界反法西斯战争第一枪；1937年“七七事变”后，中国进入全民族抗战，独自在东方抵御法西斯扩张。',
    chinaFocalCoords: [32.06, 118.79],
    chinaFocalCity: '南京 / 延安',
    defaultLandColor: '#5B646D',
    blocs: [
      { id: 'china', name: '中国（全民族抗战先声）', color: '#C93B32', description: '五四运动、建党、九一八至1937全面抗战' },
      { id: 'ussr', name: '苏维埃社会主义共和国联盟', color: '#9E3A3A', description: '1922年成立，推行五年计划实现工业化' },
      { id: 'axis_proto', name: '德意日扩张势力', color: '#7D5A44', description: '纳粹德国、法西斯意大利、军国主义日本' },
      { id: 'versailles', name: '英法美与凡尔赛体系国', color: '#457091', description: '英法殖民体系、美国及国联框架国家' },
    ],
    countryGroups: {
      china: ['156'],
      ussr: [...USSR_CORE, '496'],
      axis_proto: ['276', '380', '434', '231', '392', '408', '410', '158', '040'],
      versailles: [
        ...BRITISH_EMPIRE_1914,
        ...FRENCH_EMPIRE_1914,
        '840', '608', '616', '203', '703', '688', '642', '056', '528', '792',
      ],
    },
    ambientArcs: [
      {
        id: 'interwar-paris-beijing',
        label: '巴黎和会外交冲击与五四运动',
        from: [48.85, 2.35],
        to: [39.9, 116.4],
        kind: 'china_link',
        color: '#E5BE6D',
      },
      {
        id: 'interwar-japan-china',
        label: '日本侵华扩张锋线',
        from: [35.68, 139.69],
        to: [41.8, 123.43],
        kind: 'offensive',
        color: '#D9534F',
      },
    ],
  },
  {
    id: 'ww2',
    shortLabel: '二战 1939',
    name: '第二次世界大战与反法西斯胜利',
    startYear: 1939.0,
    endYear: 1945.99,
    defaultYear: 1943.5,
    orderHeadline: '世界反法西斯同盟协同决战 · 联合国秩序奠基',
    worldOverview:
      '人类史上规模最大的全球战争横跨欧、亚、非与太平洋。斯大林格勒、中途岛、诺曼底与中国正面及敌后战场相互牵制。1945年法西斯彻底覆灭，《联合国宪章》签署，雅尔塔格局与美苏双雄时代拉开序幕。',
    chinaOverview:
      '中国战场是世界反法西斯战争的东方主战场，牵制并歼灭日军陆军主力，粉碎日本“北进”与“南进”企图。中国以3500万军民伤亡的巨大牺牲赢得抗战伟大胜利，光复台湾，并成为联合国安理会五大常任理事国之一。',
    chinaFocalCoords: [29.56, 106.55],
    chinaFocalCity: '重庆 / 延安',
    defaultLandColor: '#545E68',
    blocs: [
      { id: 'china', name: '中国（东方反法西斯主战场）', color: '#D13B32', description: '抗击日本陆军主力，1945胜利并成为联合国五常' },
      { id: 'allies', name: '世界反法西斯同盟', color: '#39739E', description: '美、苏、英、法及全球反法西斯联盟国家' },
      { id: 'axis', name: '轴心国及其占领区', color: '#7A4638', description: '德、意、日轴心体系及战争峰值期控制区域' },
      { id: 'neutral', name: '中立地区', color: '#545E68', description: '瑞典、瑞士、西班牙、葡萄牙、土耳其等' },
    ],
    countryGroups: {
      china: ['156', '158'],
      axis: [
        '276', '380', '392', '040', '616', '250', '578', '528', '056', '208',
        '203', '703', '348', '642', '100', '300', '688', '191', '705', '246',
        '408', '410', '704', '116', '418', '764', '104', '458', '360', '608', '434',
      ],
      allies: [
        ...USSR_CORE,
        ...BALTICS,
        '826', '124', '840', '036', '554', '356', '586', '050', '710', '818',
        '566', '404', '076', '484', '170', '496', '364', '368', '682',
      ],
    },
    ambientArcs: [
      {
        id: 'ww2-hump',
        label: '驼峰航线与中美英印盟军补给',
        from: [26.85, 94.2],
        to: [25.04, 102.71],
        kind: 'china_link',
        color: '#E5BE6D',
      },
      {
        id: 'ww2-overlord',
        label: '盟军诺曼底登陆开辟欧洲第二战场',
        from: [50.8, -1.09],
        to: [49.36, -0.88],
        kind: 'offensive',
        color: '#5AA9E6',
      },
      {
        id: 'ww2-island-hop',
        label: '太平洋跳岛反攻轴线',
        from: [21.31, -157.85],
        to: [28.2, 177.37],
        kind: 'naval',
        color: '#5AA9E6',
      },
    ],
  },
  {
    id: 'coldwar_early',
    shortLabel: '冷战初启 1946',
    name: '冷战铁幕、亚非独立与新中国屹立',
    startYear: 1946.0,
    endYear: 1971.99,
    defaultYear: 1955.4,
    orderHeadline: '北约与华约两极对峙 · 殖民体系崩塌与新中国独立自主',
    worldOverview:
      '丘吉尔铁幕演说揭开美苏冷战，北约与华约在欧洲剑拔弩张，柏林危机与古巴导弹危机令世界濒临核边缘。与此同时，印度独立、非洲“独立年”与不结盟运动彻底瓦解了延续数百年的西方殖民体系。',
    chinaOverview:
      '1949年中华人民共和国成立，彻底结束百年屈辱；抗美援朝打出和平环境；1955年万隆会议提出“求同存异”；1964—1970年“两弹一星”奠定大国安全基石；1971年第26届联大恢复中国合法席位。',
    chinaFocalCoords: [39.9, 116.4],
    chinaFocalCity: '北京',
    defaultLandColor: '#4E5B65',
    blocs: [
      { id: 'china', name: '中华人民共和国', color: '#D13B32', description: '1949建国、两弹一星、1971重返联合国' },
      { id: 'nato', name: '北约与西方阵营', color: '#3B6EA5', description: '美国主导的北约、美日安保及西方盟国' },
      { id: 'warsaw', name: '苏联与华约阵营', color: '#8E4145', description: '苏联、东欧华约国家及盟友' },
      { id: 'nam', name: '亚非拉独立与不结盟运动', color: '#4B806B', description: '万隆精神、去殖民化新兴民族国家' },
    ],
    countryGroups: {
      china: ['156', '158'],
      nato: NATO_WEST_COLDWAR,
      warsaw: [...USSR_CORE, ...BALTICS, ...WARSAW_EAST, '496', '408', '192'],
      nam: [...NON_ALIGNED, '704', '116', '418', '729', '516', '716', '894', '024', '508', '450', '368', '760', '364'],
    },
    ambientArcs: [
      {
        id: 'cw-bandung',
        label: '万隆会议与亚非团结纽带',
        from: [39.9, 116.4],
        to: [-6.91, 107.61],
        kind: 'china_link',
        color: '#E5BE6D',
      },
      {
        id: 'cw-un-1971',
        label: '1971中国恢复联合国合法席位',
        from: [39.9, 116.4],
        to: [40.75, -73.97],
        kind: 'china_link',
        color: '#E5BE6D',
      },
      {
        id: 'cw-cuba',
        label: '古巴导弹危机美苏核对峙',
        from: [55.75, 37.62],
        to: [23.11, -82.36],
        kind: 'offensive',
        color: '#D9534F',
      },
    ],
  },
  {
    id: 'reform_detente',
    shortLabel: '破冰改革 1972',
    name: '中美破冰、改革开放与冷战终结',
    startYear: 1972.0,
    endYear: 1991.99,
    defaultYear: 1989.8,
    orderHeadline: '大三角战略重塑 · 柏林墙倒塌与苏联解体',
    worldOverview:
      '1972年尼克松访华打破冷战僵局，重塑中美苏大三角格局。八十年代信息革命与亚太经济起飞加速全球转型。1989年柏林墙倒塌、1990年两德统一、1991年12月苏联解体，持续45年的冷战时代画上句号。',
    chinaOverview:
      '1978年十一届三中全会作出改革开放历史性决策，设立深圳等经济特区，1979年中美正式建交。中国抓住全球产业转移与和平发展窗口期，开启人类史上规模最大的工业化与减贫奇迹。',
    chinaFocalCoords: [22.54, 114.06],
    chinaFocalCity: '北京 / 深圳',
    defaultLandColor: '#52606A',
    blocs: [
      { id: 'china', name: '改革开放的中国', color: '#D13B32', description: '1978改革开放、经济特区设立、融入世界经济' },
      { id: 'west', name: '美欧日发达经济体', color: '#3D73A8', description: 'G7西方体系与信息科技革命前沿' },
      { id: 'ussr_end', name: '苏联与东欧剧变区', color: '#8C4E5A', description: '由勃列日涅夫停滞走向1989—1991剧变与解体' },
      { id: 'emerging', name: '发展中世界与产油国', color: '#4E826C', description: '石油危机后崛起的产油国与亚太新兴经济体' },
    ],
    countryGroups: {
      china: ['156', '158'],
      west: [...NATO_WEST_COLDWAR, '372', '040', '752', '246', '756'],
      ussr_end: [...USSR_CORE, ...BALTICS, ...WARSAW_EAST, '496', '192'],
      emerging: [...NON_ALIGNED, '682', '784', '364', '368', '414', '634', '512', '862'],
    },
    ambientArcs: [
      {
        id: 'detente-nixon',
        label: '1972尼克松访华与中美破冰',
        from: [38.9, -77.04],
        to: [39.9, 116.4],
        kind: 'china_link',
        color: '#E5BE6D',
      },
      {
        id: 'detente-shenzhen',
        label: '中国沿海开放与亚太产业联通',
        from: [22.54, 114.06],
        to: [35.68, 139.69],
        kind: 'corridor',
        color: '#E5BE6D',
      },
    ],
  },
  {
    id: 'globalization',
    shortLabel: '入世全球化 1992',
    name: '超级全球化、欧盟一体化与中国入世',
    startYear: 1992.0,
    endYear: 2012.99,
    defaultYear: 2001.9,
    orderHeadline: '单极时刻与多极萌芽 · 世界工厂重塑全球供应链',
    worldOverview:
      '冷战结束后欧盟正式诞生并东扩，俄罗斯及14个原苏联加盟共和国独立建国。互联网与WTO推动超级全球化；9·11事件引发中东长期动荡；2008年国际金融危机重创西方金融体系，G20取代G7成为全球经济治理核心平台。',
    chinaOverview:
      '1997年香港回归、1999年澳门回归；2001年加入世界贸易组织（WTO），成为全球制造业枢纽；2008年北京奥运会向世界展示开放自信；2010年中国经济总量跃居世界第二，成为全球增长最大引擎。',
    chinaFocalCoords: [31.23, 121.47],
    chinaFocalCity: '上海 / 香港 / 北京',
    defaultLandColor: '#54616C',
    blocs: [
      { id: 'china', name: '中国（WTO与世界工厂）', color: '#D13B32', description: '港澳回归、2001入世、2010跃居世界第二大经济体' },
      { id: 'us_allies', name: '北美与传统西方盟国', color: '#3F76AB', description: '美国、加拿大、英澳日韩等' },
      { id: 'eu', name: '欧洲联盟（东扩一体化）', color: '#4A89A8', description: '1993马斯特里赫特条约成立并推行欧元' },
      { id: 'cis', name: '俄罗斯与独立后的独联体', color: '#7D5C78', description: '苏联解体后独立的主权国家与欧亚重构' },
      { id: 'emerging', name: '金砖萌芽与全球南方', color: '#4F886D', description: '印度、巴西、东盟、拉美与非洲新兴市场' },
    ],
    countryGroups: {
      china: ['156', '158'],
      eu: EU_CORE,
      us_allies: ['840', '124', '826', '392', '410', '036', '554', '578', '756'],
      cis: USSR_CORE,
      emerging: [...NON_ALIGNED, '710', '682', '784', '792', '704'],
    },
    ambientArcs: [
      {
        id: 'glob-wto',
        label: '中国入世联通全球海运贸易网',
        from: [31.23, 121.47],
        to: [51.92, 4.47],
        kind: 'corridor',
        color: '#E5BE6D',
      },
      {
        id: 'glob-transpac',
        label: '跨太平洋中美经贸产业链',
        from: [22.54, 114.06],
        to: [33.74, -118.27],
        kind: 'china_link',
        color: '#E5BE6D',
      },
    ],
  },
  {
    id: 'bri_shift',
    shortLabel: '百年变局 2013',
    name: '“一带一路”、科技竞合与百年变局',
    startYear: 2013.0,
    endYear: 2021.99,
    defaultYear: 2018.5,
    orderHeadline: '陆海丝路互联互通 · 大国战略博弈与全球大流行冲击',
    worldOverview:
      '“一带一路”倡议推动亚欧非基础设施大联通；英国公投脱欧标志西方逆全球化抬头；大国在5G、半导体与供应链领域展开深度竞合；2020年全球新冠大流行深刻改变国际经贸韧性与数字化进程。',
    chinaOverview:
      '中国发起“一带一路”与亚投行，中欧班列纵贯欧亚大陆；高铁网、北斗全球组网与新能源产业实现跨越式领跑；2020年底打赢脱贫攻坚战，全面建成小康社会，RCEP签署巩固亚太经贸融合。',
    chinaFocalCoords: [34.26, 108.94],
    chinaFocalCity: '西安 / 北京',
    defaultLandColor: '#525E69',
    blocs: [
      { id: 'china', name: '中国（一带一路核心引擎）', color: '#D13B32', description: '陆海丝路、脱贫攻坚、新能源与数字基建领跑' },
      { id: 'bri', name: '“一带一路”与RCEP核心伙伴', color: '#C28E42', description: '亚欧非互联互通与区域经济伙伴网络' },
      { id: 'west', name: '美欧日西方体系', color: '#3E72A3', description: '美国、欧盟、脱欧后的英国及传统盟友' },
      { id: 'other', name: '其他主权国家', color: '#525E69', description: '拉美及其他区域经济体' },
    ],
    countryGroups: {
      china: ['156', '158'],
      bri: BRI_PARTNERS_MAIN,
      west: ['840', '124', '826', '250', '276', '724', '528', '056', '752', '246', '578', '208', '372', '392', '410', '036', '554', '756', '040', '203'],
    },
    ambientArcs: [
      {
        id: 'bri-rail',
        label: '中欧班列：西安—杜伊斯堡陆路大动脉',
        from: [34.26, 108.94],
        to: [51.43, 6.76],
        kind: 'corridor',
        color: '#E5BE6D',
      },
      {
        id: 'bri-sea',
        label: '21世纪海上丝绸之路：泉州—马六甲—比雷埃夫斯',
        from: [24.87, 118.67],
        to: [37.94, 23.64],
        kind: 'corridor',
        color: '#5EC2B7',
      },
      {
        id: 'bri-africa',
        label: '中非基建合作（蒙内/亚吉铁路）',
        from: [23.13, 113.26],
        to: [-1.29, 36.82],
        kind: 'china_link',
        color: '#E5BE6D',
      },
    ],
  },
  {
    id: 'christmas_2026',
    shortLabel: '2026圣诞',
    name: '多极重构与2026年圣诞节的当下世界',
    startYear: 2022.0,
    endYear: 2026.99,
    defaultYear: 2026.98,
    orderHeadline: '2026年12月25日 · 多极世界、人工智能革命与绿色互联新纪元',
    worldOverview:
      '2022年以来的俄乌冲突重塑欧洲安全格局（芬兰、瑞典加入北约），中东经历剧烈震荡与多方斡旋。金砖机制历史性扩员彰显“全球南方”集体崛起。行至2026年圣诞节，人工智能大模型、清洁能源转型与多极外交正共同勾勒21世纪第二个百年的新秩序。',
    chinaOverview:
      '中国推进中国式现代化与新质生产力，电动汽车、光伏储能、商用大飞机与深空探测不断突破，免签“朋友圈”持续扩大，在沙特-伊朗和解等多边斡旋中展现建设性大国担当，与世界在竞合中共生前行。',
    chinaFocalCoords: [39.9, 116.4],
    chinaFocalCity: '北京 / 粤港澳 / 长三角',
    defaultLandColor: '#4E5B68',
    blocs: [
      { id: 'china', name: '中国（中国式现代化与全球联通）', color: '#D63D34', description: '新质生产力、绿色制造与高水平对外开放' },
      { id: 'brics_south', name: '金砖+与全球南方合作网络', color: '#C69244', description: '扩员后的金砖伙伴与新兴多极力量' },
      { id: 'west_2026', name: '美欧日西方同盟体系', color: '#3E75AA', description: '北约扩员后的欧洲、北美及亚太盟国' },
      { id: 'hotspot', name: '地缘安全热点与重构区', color: '#9E4B4B', description: '东欧与中东等持续博弈与停火斡旋焦点' },
    ],
    countryGroups: {
      china: ['156', '158'],
      hotspot: ['804', '376', '275', '422', '760', '887', '729'],
      brics_south: BRICS_PLUS_2026,
      west_2026: WESTERN_ALLIANCE_2026,
    },
    ambientArcs: [
      {
        id: 'c2026-global-ai',
        label: '2026 全球AI与绿色能源跨洲协作网络',
        from: [31.23, 121.47],
        to: [37.77, -122.42],
        kind: 'china_link',
        color: '#F0CF85',
      },
      {
        id: 'c2026-eurasia-green',
        label: '欧亚清洁能源与中欧班列互联走廊',
        from: [39.9, 116.4],
        to: [48.85, 2.35],
        kind: 'corridor',
        color: '#67C6BA',
      },
      {
        id: 'c2026-brics-south',
        label: '全球南方金砖+经贸与数字新航道',
        from: [22.54, 114.06],
        to: [-23.55, -46.63],
        kind: 'corridor',
        color: '#E5BE6D',
      },
      {
        id: 'c2026-gulf-peace',
        label: '北京斡旋中东和解与能源对话纽带',
        from: [39.9, 116.4],
        to: [24.71, 46.68],
        kind: 'china_link',
        color: '#F0CF85',
      },
    ],
  },
];

