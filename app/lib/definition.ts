export type { ActionResult, UserDB, User, PostCommentDB, PostCardDB } from './types';

/** @deprecated 请使用 PostCardDB */
export type Post = {
  id: number;
  author_username: string;
  title: string;
  content: string;
};
