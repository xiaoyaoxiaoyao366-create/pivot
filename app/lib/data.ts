'use server'
import pool from "@/app/lib/db";
// 从数据库获取帖子的接口
export interface PostCommentDB {
  postId: number;
  commentId: number;
  username: string;
  nickname: string;
  content: string;
  createTime: Date;
}
// 从数据库获取帖子的属性的接口
interface PostCardPropsDB {
  postId: number;
  title: string;
  authorQQNumber: number;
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
// 获取用户信息的接口
interface User {
  user_qq_number: string | null
  username: string
  sno: number | null
  nickname: string
  avatar: string | null
  phone: string | null
  user_group: string
  create_time: Date
}
// 使用username来获取用户信息的函数
export async function getUserInfo(username: string): Promise<User | null> {
  try {
    const [result] = await pool.query(
      "SELECT user_qq_number,sno,nickname,avatar,phone,user_group,create_time from users where username = ? limit 1",
      [username]
    );
    const users = result as User[]
    const user = users[0]
    return user;
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法获取用户信息！');
  }
}

// 获取用户昵称
export async function getNickname(username: string): Promise<string> {
  const user = await getUserInfo(username);
  return user?.nickname ?? username;
}
// 从数据库获取帖子的函数，返回帖子卡片的参数
export async function fetchPosts(): Promise<PostCardPropsDB[] | null> {
  try {
    const [rows] = await pool.query(
      `
      SELECT
        p.post_id as postId,
        p.title as title,
        p.author_qq_number as authorQQNumber,
        p.author_username as authorUsername,
        u.nickname as authorNickname,
        p.content,
        p.post_type as postType,
        p.view_count as viewCount,
        p.praise_count as praiseCount,
        p.comment_count as commentCount,
        p.share_count as shareCount,
        p.is_deleted as isDeleted,
        p.is_anonymous as isAnonymous,
        p.imgs_url as imgsUrl,
        p.create_time as createTime
      FROM post_cards p
      LEFT JOIN users u ON u.username = p.author_username
      ORDER BY p.create_time DESC
      `
    )
    return rows as PostCardPropsDB[];
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法获取帖子！');
  }
}
// 获取搜索的帖子
export async function fetchFilteredPosts(
  query: string,
): Promise<PostCardPropsDB[] | null> {
  try {
    const [rows] = await pool.query(
      `
      SELECT
        p.post_id as postId,
        p.title as title,
        p.author_qq_number as authorQQNumber,
        p.author_username as authorUsername,
        u.nickname as authorNickname,
        p.content,
        p.post_type as postType,
        p.view_count as viewCount,
        p.praise_count as praiseCount,
        p.comment_count as commentCount,
        p.share_count as shareCount,
        p.is_deleted as isDeleted,
        p.is_anonymous as isAnonymous,
        p.imgs_url as imgsUrl,
        p.create_time as createTime
      FROM post_cards p
      LEFT JOIN users u ON u.username = p.author_username
      WHERE
        p.title LIKE ? OR
        p.author_username LIKE ? OR
        u.nickname LIKE ? OR
        p.author_qq_number LIKE ? OR
        p.content LIKE ? OR
        p.post_type LIKE ?
      ORDER BY p.create_time DESC
      `,
      [`%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`]
    )
    return rows as PostCardPropsDB[];
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法获取帖子！');
  }
}
// 从数据库获取帖子
export async function fetchPostComments(postId: number): Promise<PostCommentDB[]> {
  try {
    const [result] = await pool.query(
      `SELECT
        c.comment_id as commentId,
        c.post_id as postId,
        c.comment_username as username,
        u.nickname as nickname,
        c.content as content,
        c.create_time as createTime
      FROM post_comments c
      LEFT JOIN users u ON u.username = c.comment_username
      WHERE c.post_id = ?
      ORDER BY c.create_time ASC
      `, [postId]
    )
    return result as PostCommentDB[]
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法获取评论！');
  }
}