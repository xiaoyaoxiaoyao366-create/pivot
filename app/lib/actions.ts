'use server'
import { PostCardProps } from "@/app/ui/components/post-card"
import pool from "@/app/lib/db";

interface User {
  name: string;
  age: number;
  gender: string;
  University: string;
  School: string
}

export async function getDeveloperInfo() {
  const [rows] = await pool.query(
    "SELECT name,age,gender,University,School from admin where id = 1 limit 1"
  );
  const Developers = rows as User[];
  const Developer = Developers[0];
  return Developer ? `${Developer.name} ${Developer.age}岁 ${Developer.gender} | ${Developer.University} | ${Developer.School}` : "未找到"
}

export async function fetchPosts() {
  try {
    const [rows] = await pool.query(
      `
      SELECT 
      post_id as postId,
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
      `
    )
    const posts = rows as any[];

    // 把 Date 对象转成 ISO 字符串
    const formattedPosts = posts.map(post => ({
      ...post,
      createTime: post.createTime instanceof Date
        ? post.createTime.toLocaleString('zh-CN', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false
        }).replace(/\//g, '-')
        : post.createTime,
    }));

    return formattedPosts as PostCardProps[];
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法获取帖子！');
  }
}