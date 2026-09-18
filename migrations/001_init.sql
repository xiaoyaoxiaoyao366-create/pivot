-- 源枢基线结构（从 2026-09-18 my_app 导出整理）。
-- 只建表、不灌数据；已有表则跳过（IF NOT EXISTS），可在现库上安全记入 schema_migrations。

CREATE TABLE IF NOT EXISTS `users` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT '主键，自增ID',
  `user_qq_number` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'QQ号，唯一索引',
  `username` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT '用户名（爬虫可填入QQ号或昵称）',
  `password` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT '密码（加密存储，爬虫数据可为空）',
  `sno` int DEFAULT NULL COMMENT '学号（唯一索引，可空）',
  `nickname` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT '昵称（可空，不要加唯一索引）',
  `avatar` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT '头像URL',
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT '手机号（可空）',
  `user_group` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'normal' COMMENT '用户角色，默认普通用户',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `is_banned` tinyint DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_qq_number` (`user_qq_number`),
  UNIQUE KEY `uq_sno` (`sno`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='用户表';

CREATE TABLE IF NOT EXISTS `post_cards` (
  `post_id` bigint NOT NULL AUTO_INCREMENT,
  `author_id` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `title` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `content` longtext COLLATE utf8mb4_unicode_ci,
  `post_type` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `view_count` int NOT NULL DEFAULT '0',
  `praise_count` int NOT NULL DEFAULT '0' COMMENT '点赞数',
  `comment_count` int NOT NULL DEFAULT '0',
  `favorite_count` int NOT NULL DEFAULT '0',
  `share_count` int NOT NULL DEFAULT '0',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `is_anonymous` tinyint(1) NOT NULL DEFAULT '0',
  `imgs_url` json DEFAULT NULL,
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`post_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `post_comments` (
  `comment_id` int NOT NULL AUTO_INCREMENT,
  `post_id` int NOT NULL,
  `user_id` int DEFAULT NULL,
  `content` varchar(45) COLLATE utf8mb4_unicode_ci NOT NULL,
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `comment_id_UNIQUE` (`comment_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `user_praises` (
  `user_id` int NOT NULL,
  `post_id` int NOT NULL,
  `create_time` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`,`post_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `user_favorites` (
  `user_id` int NOT NULL,
  `post_id` int NOT NULL,
  `create_time` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`,`post_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `second_hand_posts` (
  `post_id` bigint NOT NULL AUTO_INCREMENT,
  `author_id` bigint NOT NULL,
  `post_item_name` varchar(45) COLLATE utf8mb4_unicode_ci NOT NULL,
  `price_cent` bigint DEFAULT NULL,
  `content` longtext COLLATE utf8mb4_unicode_ci,
  `selling_type` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `post_type` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `imgs_url` json DEFAULT NULL,
  `create_time` datetime DEFAULT CURRENT_TIMESTAMP,
  `source_msg_id` varchar(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT '来源 QQ 消息 id，用于导入去重',
  `share_count` bigint NOT NULL DEFAULT '0' COMMENT '分享次数',
  PRIMARY KEY (`post_id`),
  UNIQUE KEY `uniq_source_msg_item` (`source_msg_id`,`post_item_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `qce_sync_groups` (
  `group_code` varchar(32) NOT NULL COMMENT 'QQ 群号',
  `group_name` varchar(255) NOT NULL DEFAULT '' COMMENT '群名（冗余展示用）',
  `create_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`group_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='QCE 定时同步的群白名单';
