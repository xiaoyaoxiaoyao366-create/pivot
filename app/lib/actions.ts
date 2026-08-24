'use server'
import pool from "@/app/lib/db";
import fs from 'fs';
import path from 'path';
import dayjs from 'dayjs';

export interface PostCardPropsDB {
  postId: number;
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
      ORDER BY create_time DESC
      `
    )

    return rows as PostCardPropsDB[];
  } catch (error) {
    console.error('数据库错误：', error);
    throw new Error('无法获取帖子！');
  }
}

export async function handleUpdateDatabase() {
  try {
    // 获取所有数据
    const filePath = path.join(process.cwd(), 'app', 'lib', 'example.json')
    const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    // 获取所有数据中的所有消息
    const messages = data.messages;


    // 打印每条消息
    let count: number = 0
    messages.forEach((msg: any) => {
      if (
        // !msg.content.text.includes("收") && //1.屏蔽所有含有"收"的消息
        // !msg.content.text.includes("出") && //2.屏蔽所有含有"出"的消息
        // msg.content.text.includes("撤回") && //3.屏蔽所有含有"撤回"的消息
        msg.type == "reply" //4.屏蔽系统消息
        // !msg.sender.name.includes("教练") &&//5.屏蔽教练消息
        // msg.content.elements[0].type == "image" //6.筛选所有图片消息
        // !msg.content.text.includes("[图片")
      ) {
        count++;
        console.log(`\n在${dayjs(msg.time).format('YYYY-MM-DD HH:mm:ss')}\n【${msg.sender.name}】 ${msg.content.text}`)
      }
    })
    console.log("↓Count")
    console.log(count)

    // 返回数据
    return data
  } catch (error) {
    console.error('后端错误:', error);
    throw new Error('无法更新！');
  }
}

export async function authenticate() {
  return
}