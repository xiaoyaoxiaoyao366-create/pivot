'use server'
import pool from "@/app/lib/db";
import fs from 'fs';
import path from 'path';
import dayjs from 'dayjs';
import bcrypt from 'bcryptjs'

import { createToken, setSessionCookie } from '@/auth'
import { getCurrentUsername } from '@/app/lib/data'
import { redirect } from 'next/navigation'
import { ResultSetHeader } from 'mysql2'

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
// 定义返回类型
type ActionResult = {
  message: string;
  success: boolean;
};

// 发帖函数
export async function createPost(formData: FormData): Promise<ActionResult> {
  // 1. 获取
  const title = formData.get('title') as string;
  const content = formData.get('content') as string;

  // 2. 验证
  if (!title || title.trim().length < 2) {
    return {
      success: false,
      message: '标题至少需要2个字符',
    };
  }

  if (!content || content.trim().length < 5) {
    return {
      success: false,
      message: '内容至少需要5个字符',
    };
  }


  // 使用Date()来获取当前日期
  const date = new Date();
  // 数据插入指令
  try {
    // 执行插入操作
    const username = await getCurrentUsername()
    const [result] = await pool.query(
      "INSERT INTO post_cards (author_username,title,content,create_time) VALUES (?, ?, ?, ?)",
      [username, title, content, date]
    );
    const insertResult = result as ResultSetHeader
    if (insertResult.affectedRows === 1) {
      // 这里由前端决定是否跳转
      return {
        message: '帖子创建成功',
        success: true
      }
    } else {
      return {
        message: '帖子创建失败',
        success: false
      }
    }

  } catch (error) {
    console.error(error);
    return {
      message: '数据库错误：无法写入帖子！',
      success: false
    }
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

// 用于账号注册、登录和登出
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
// 创建帖子的评论
export async function createPostComment(
  _prevState: string | undefined,
  formData: FormData,
): Promise<string> {
  try {
    const content = formData.get('content') as string;
    // FormData 里所有字段都是字符串（或 File），需要显式转成数字
    const postId = Number(formData.get('postId'));
    const username = await getCurrentUsername();
    console.log(postId)
    const [result1] = await pool.query(
      "INSERT INTO post_comments (post_id, content, comment_username) VALUES (?, ?, ?)",
      [postId, content, username]
    )
    const [result2] = await pool.query(
      "UPDATE post_cards SET comment_count = comment_count + 1 WHERE post_id = ?",
      [postId]
    )
    const insertResult1 = result1 as ResultSetHeader
    const updateResult2 = result2 as ResultSetHeader
    if (insertResult1.affectedRows === 1 && updateResult2.affectedRows === 1) {
      return "评论成功"
    }
    return "评论失败"
  } catch (error) {
    if (error instanceof Error && error.message === 'NEXT_REDIRECT') {
      throw error;
    }
    // 打印错误日志
    console.log('发布评论错误', error);
    return '发布评论失败，请稍后再试';
  }
}
// 点赞函数
export async function handlePressPraise(postId: number, isPraised: boolean) {
  try {
    // isPraised 为 true 表示之前已点赞，本次是取消点赞（-1），反之 +1
    const delta = isPraised ? -1 : 1;
    const [result] = await pool.query(
      `
      UPDATE post_cards
      SET praise_count = praise_count + ?
      WHERE post_id = ?
    `,
      [delta, postId]
    );
    const updateResult = result as ResultSetHeader
    if (updateResult.affectedRows === 1) {
      return '点赞操作成功';
    }
    return '点赞操作失败';
  } catch (error) {
    // 打印错误日志
    console.log('点赞错误', error);
    return '无法点赞，请稍后再试';
  }
}