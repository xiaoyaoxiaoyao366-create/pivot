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

export interface isBannedDB {
  is_banned: number;
}