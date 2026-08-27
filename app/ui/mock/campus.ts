export type ActivityCategory = "讲座" | "社团" | "竞赛" | "招聘";

export interface MockActivity {
  id: number;
  title: string;
  category: ActivityCategory;
  month: string;
  day: string;
  weekday: string;
  time: string;
  place: string;
  organizer: string;
  summary: string;
  status: "报名中" | "即将开始" | "已满员";
}

export type ResourceCategory = "教材" | "数码" | "生活" | "出行";

export interface MockResource {
  id: number;
  title: string;
  category: ResourceCategory;
  price: number;
  condition: string;
  place: string;
  seller: string;
  summary: string;
}

export const MOCK_ACTIVITIES: MockActivity[] = [
  {
    id: 1,
    title: "开源与校园信息化分享会",
    category: "讲座",
    month: "8月",
    day: "28",
    weekday: "周五",
    time: "19:00–21:00",
    place: "人文学院报告厅",
    organizer: "计算机协会",
    summary: "从校园墙到信息整合，聊聊学生项目怎么落地。",
    status: "报名中",
  },
  {
    id: 2,
    title: "三角湖夜跑 · 秋季第一场",
    category: "社团",
    month: "8月",
    day: "29",
    weekday: "周六",
    time: "19:30 集合",
    place: "三角湖校区北门",
    organizer: "跑团",
    summary: "绕湖慢跑，结束后在湖边短暂拉伸。适合所有配速。",
    status: "报名中",
  },
  {
    id: 3,
    title: "程序设计校内选拔赛",
    category: "竞赛",
    month: "9月",
    day: "02",
    weekday: "周三",
    time: "14:00–17:00",
    place: "实验楼 A301",
    organizer: "教务处 / ACM 队",
    summary: "个人赛，现场出题。通过者进入集训名单。",
    status: "即将开始",
  },
  {
    id: 4,
    title: "秋季实习说明会",
    category: "招聘",
    month: "9月",
    day: "04",
    weekday: "周五",
    time: "15:30–17:00",
    place: "经管楼 201",
    organizer: "就业指导中心",
    summary: "本地企业岗位宣讲，结束后可投递简历。",
    status: "报名中",
  },
  {
    id: 5,
    title: "摄影社外拍：汉阳造",
    category: "社团",
    month: "9月",
    day: "06",
    weekday: "周日",
    time: "09:00 出发",
    place: "南区公交站",
    organizer: "摄影社",
    summary: "胶片与数码均可。名额有限，请自备交通卡。",
    status: "已满员",
  },
];

export const MOCK_RESOURCES: MockResource[] = [
  {
    id: 1,
    title: "离散数学 教材（含笔记）",
    category: "教材",
    price: 18,
    condition: "八成新",
    place: "南区 3 栋",
    seller: "阿柯",
    summary: "封面有些折痕，内页笔记可撕可留。",
  },
  {
    id: 2,
    title: "机械键盘 红轴",
    category: "数码",
    price: 160,
    condition: "九成新",
    place: "北区食堂门口",
    seller: "林予",
    summary: "用了一个学期，键帽完整，可当面试手感。",
  },
  {
    id: 3,
    title: "台灯 · 护眼灯",
    category: "生活",
    price: 35,
    condition: "几乎全新",
    place: "东区宿舍",
    seller: "小满",
    summary: "可调色温，毕业清宿舍，自提优先。",
  },
  {
    id: 4,
    title: "二手自行车",
    category: "出行",
    price: 220,
    condition: "能骑",
    place: "西门车棚",
    seller: "周舟",
    summary: "闸把刚换过。锁和车筐一起带走。",
  },
  {
    id: 5,
    title: "线性代数习题册",
    category: "教材",
    price: 8,
    condition: "有勾画",
    place: "图书馆门口",
    seller: "陈陈",
    summary: "适合对照复习，不议价，出完这一本。",
  },
  {
    id: 6,
    title: "蓝牙耳机仓+一只右耳",
    category: "数码",
    price: 40,
    condition: "配件不齐",
    place: "教学楼 B 座",
    seller: "匿名",
    summary: "左耳遗失，充电盒正常。当配件出。",
  },
];

export const MOCK_FEED = [
  { id: 1, title: "今晚人文学院那栋灯好亮", tag: "校园墙", href: "/mainpage/campuswall" },
  { id: 2, title: "求问实验楼打印机还开到几点", tag: "求助", href: "/mainpage/campuswall" },
  { id: 3, title: "南区超市泡面又涨了吗", tag: "吐槽", href: "/mainpage/campuswall" },
];
