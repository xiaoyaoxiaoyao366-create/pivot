/** 二手帖键集分页游标（createTime 用 ISO 字符串便于跨 Client/Server 序列化） */
export interface SecondHandListCursor {
  createTime: string;
  postId: number;
}

export interface SecondHandPostDB {
  postId: number;
  postItemName: string;
  priceCent: number | null;
  content: string | null;
  sellingType: string;
  postType: string;
  imgsUrl: string | null;
  createTime: Date;
  authorQQNumber: string | number | null;
  authorUsername: string | null;
  authorNickname: string | null;
}

export interface SecondHandFilters {
  query?: string;
  sellingType?: string | null;
  postType?: string | null;
}

export interface FetchSecondHandResult {
  posts: SecondHandPostDB[];
  nextCursor: SecondHandListCursor | null;
}
