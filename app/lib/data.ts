'use server'
import pool from "@/app/lib/db";
// 从数据库获取帖子的属性的接口
interface PostCardPropsDB {
  postId: number;
  title: string;
  authorQQNumber: number;
  authorNickname: string;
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
// 获取开发人员的接口
interface Developer {
  name: string;
  age: number;
  gender: string;
  University: string;
  School: string
}
// 从数据库获取开发人员的函数
export async function getDeveloperInfo() {
  const [rows] = await pool.query(
    "SELECT name,age,gender,University,School from admin where id = 1 limit 1"
  );
  const Developers = rows as Developer[];
  const Developer = Developers[0];
  return Developer ? `${Developer.name} ${Developer.age}岁 ${Developer.gender} | ${Developer.University} | ${Developer.School}` : "未找到"
}
// 从数据库获取帖子的函数，返回帖子卡片的参数
export async function fetchPosts(): Promise<PostCardPropsDB[] | null> {
  try {
    const [rows] = await pool.query(
      `
      SELECT 
        post_id as postId,
        title as title,
        author_qq_number as authorQQNumber,
        author_nickname as authorNickname,
        content,
        post_type as postType,
        view_count as viewCount,
        praise_count as praiseCount,
        comment_count as commentCount,
        share_count as shareCount,
        is_deleted as isDeleted,
        is_anonymous as isAnonymous,
        imgs_url as imgsUrl,
        create_time as createTime
      FROM post_cards
        ORDER BY create_time DESC 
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
        post_id as postId,
        title as title,
        author_qq_number as authorQQNumber,
        author_nickname as authorNickname,
        content,
        post_type as postType,
        view_count as viewCount,
        praise_count as praiseCount,
        comment_count as commentCount,
        share_count as shareCount,
        is_deleted as isDeleted,
        is_anonymous as isAnonymous,
        imgs_url as imgsUrl,
        create_time as createTime
      FROM post_cards
      WHERE
        post_id LIKE ? OR
        author_qq_number LIKE ? OR
        author_nickname LIKE ? OR
        content LIKE ? OR
        post_type LIKE ?
      ORDER BY create_time DESC
      `,
      [`%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`, `%${query}%`]
    )
    return rows as PostCardPropsDB[];
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法获取帖子！');
  }
}