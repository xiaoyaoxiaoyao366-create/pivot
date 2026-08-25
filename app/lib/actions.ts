'use server'
import pool from "@/app/lib/db";
import fs from 'fs';
import path from 'path';
import dayjs from 'dayjs';
import bcrypt from 'bcryptjs'

import { createToken, setSessionCookie } from '@/auth'
import { redirect } from 'next/navigation'
import { ResultSetHeader } from 'mysql2'
import { UsersIcon } from "@heroicons/react/16/solid";

// 从数据库获取帖子的属性的接口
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
// 获取开发人员的接口
interface Developer {
  name: string;
  age: number;
  gender: string;
  University: string;
  School: string
}
// 获取用户的接口
interface UserDB {
  id: number;
  user_qq_number: string | null
  username: string
  password: string
  sno: number | null
  nickname: string
  avatar: string | null
  phone: string | null
  user_group: string
  create_time: Date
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
// 更新数据库的函数，更多用于调试
export async function handleUpdateDatabase() {
  try {
    // 获取所有数据
    const filePath = path.join(process.cwd(), 'app', 'lib', 'example.json')
    const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    // 获取所有数据中的所有消息
    const messages = data.messages;


    // 打印每条消息
    let count: number = 0
    messages.forEach((msg: { type: string; time: number; sender: { name: string }; content: { text: string } }) => {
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

// 账号注册函数
export async function register(
  _prevState: string | undefined,
  formData: FormData,
) {
  const username = formData.get('username') as string;
  const firstPassword = formData.get('firstPassword') as string;
  const secondPassword = formData.get('secondPassword') as string;

  // 读取登录后要跳转的地址，如果没有就为mainpage
  const redirectTo = formData.get('redirectTo') as string || '/mainpage'
  try {
    // 1.查看用户名或者用户密码是否为空
    if (!username || !firstPassword) {
      return "用户名或密码不合法！"
    }
    // 2.先查用户
    const [rows] = await pool.query(
      "SELECT * FROM users WHERE username = ? LIMIT 1",
      [username]
    );
    const users = rows as UserDB[]
    // 3.如果用户已经注册，就返回
    if (users.length === 1) {
      return '账号已注册！'
    }

    // 4.比对两次密码是不是相同
    if (firstPassword != secondPassword) {
      return "两次输入的密码不同！"
    }
    const create_time = new Date()
    // 5.密码加密
    const passwordDB = await bcrypt.hash(firstPassword, 10)

    // 6.创建用户
    const [result] = await pool.query(
      "INSERT INTO users (username, password, user_group, create_time) VALUES (?, ?, 'normal', ?)",
      [username, passwordDB, create_time]
    );

    const insertResult = result as ResultSetHeader
    // 7.加载Token
    if (insertResult.affectedRows === 1) {
      const token = await createToken({ username });
      await setSessionCookie(token);
    }

    // 8.回到之前的页面
    redirect(redirectTo)
    // 处理错误
  } catch (error) {
    if (error instanceof Error && error.message === 'NEXT_REDIRECT') {
      throw error;
    }
    // 打印错误日志
    console.log('注册错误', error);
    return '注册失败，请稍后再试';
  }
}

// 账号登录函数
export async function login(
  // 先前的状态，这里没用
  _prevState: string | undefined,
  // TypeScript自带的类型，formAction提交的时候自动将表单数据封装到这里的函数第二个参数
  formData: FormData,
) {
  const username = formData.get('username') as string;
  const password = formData.get('password') as string;
  // 读取登录后要跳转的地址，如果没有就为mainpage
  const redirectTo = formData.get('redirectTo') as string || '/mainpage'
  try {
    // 1.先查用户
    const [rows] = await pool.query(
      "SELECT * FROM users WHERE username = ? LIMIT 1",
      [username]
    );
    const users = rows as UserDB[]
    if (users.length === 0) {
      return "用户不存在！"
    }
    // 2.比对密码（后期需要换成全部bcrypt）
    const bcryptIsValid = await bcrypt.compare(password, users[0].password)
    if (password != users[0].password && !bcryptIsValid) {
      return "账号或密码错误！"
    }
    // 3.创建JWT
    const token = await createToken({
      username,
    });
    await setSessionCookie(token);
    // 4.回到之前的页面
    redirect(redirectTo)
    // 处理错误
  } catch (error) {
    if (error instanceof Error && error.message === 'NEXT_REDIRECT') {
      throw error;
    }
    // 打印错误日志
    console.log('登录错误', error);
    return '登录失败，请稍后再试';
  }
}
// 账号登出函数
export async function logout(): Promise<void> {
  const { clearSessionCookie } = await import('@/auth');
  await clearSessionCookie();
  redirect('/')
}