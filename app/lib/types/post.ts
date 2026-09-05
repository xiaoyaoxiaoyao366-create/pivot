export interface PostCommentDB {
  postId: number;
  commentId: number;
  username: string;
  nickname: string;
  content: string;
  createTime: Date;
}

export interface PostCardDB {
  postId: number;
  title: string;
  authorQQNumber: string | number;
  authorUsername: string;
  authorNickname: string | null;
  authorAvatar: string | null;
  content: string | null;
  postType: string | null;
  viewCount: number;
  praiseCount: number;
  favoriteCount: number;
  commentCount: number;
  shareCount: number;
  isDeleted: number;
  isAnonymous: number;
  imgsUrl: string | null;
  createTime: Date;
  /** 当前登录用户是否已点赞 / 已收藏（0 否 1 是，未登录恒为 0） */
  isPraised: number;
  isFavorited: number;
}

/** 键集分页游标（createTime 用 ISO 字符串便于跨 Client/Server 序列化） */
export interface PostListCursor {
  createTime: string;
  postId: number;
}

export interface FetchPostsResult {
  posts: PostCardDB[];
  nextCursor: PostListCursor | null;
}
