export interface UserDB {
  id: number;
  user_qq_number: string | null;
  username: string;
  password: string;
  sno: number | null;
  nickname: string;
  avatar: string | null;
  phone: string | null;
  user_group: string;
  is_banned: number;
  create_time: Date;
}
export interface User {
  user_qq_number: string | null;
  username: string;
  sno: number | null;
  nickname: string;
  avatar: string | null;
  phone: string | null;
  user_group: string;
  create_time: Date;
}

/** 用户管理列表行（不含 password） */
export type UserManageRow = Pick<
  UserDB,
  | 'avatar'
  | 'id'
  | 'username'
  | 'sno'
  | 'nickname'
  | 'phone'
  | 'user_group'
  | 'is_banned'
  | 'create_time'
>;

