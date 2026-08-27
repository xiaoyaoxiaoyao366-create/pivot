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
  content: string | null;
  postType: string | null;
  viewCount: number;
  praiseCount: number;
  commentCount: number;
  shareCount: number;
  isDeleted: number;
  isAnonymous: number;
  imgsUrl: string | null;
  createTime: Date;
}
