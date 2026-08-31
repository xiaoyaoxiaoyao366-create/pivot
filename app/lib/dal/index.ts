export {
  fetchPosts,
  fetchPostById,
  fetchPraisedPostsByUser,
  fetchFavoritedPostsByUser,
  fetchHomeHotPosts,
} from './posts';
export type { HomeHotPostsResult } from './posts';
// 从数据库获取二手相关帖子的方法
export {
  fetchSecondHandPosts,
  countTodaySecondHandPosts,
  fetchTodaySecondHandPosts,
  fetchSecondHandPostById,
} from './second-hand';
export { fetchUserById, isUsernameTaken, updateUsername, updateNickname } from './users';
