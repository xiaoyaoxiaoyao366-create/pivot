'use server'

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