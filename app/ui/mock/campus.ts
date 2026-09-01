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
