-- =============================================
-- 学科辅导约课平台 - 数据库初始化脚本
-- 数据库：MySQL 8.0+
-- =============================================

CREATE DATABASE IF NOT EXISTS tutor_booking DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE tutor_booking;

-- 1. 用户表（教师 + 学员共用）
CREATE TABLE IF NOT EXISTS `users` (
  `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `phone`        VARCHAR(20)  NOT NULL UNIQUE COMMENT '手机号（登录账号）',
  `password`     VARCHAR(255) NOT NULL COMMENT 'bcrypt加密',
  `name`         VARCHAR(50)  NOT NULL COMMENT '真实姓名',
  `avatar`       VARCHAR(500) DEFAULT NULL COMMENT '头像URL',
  `role`         ENUM('student','teacher','admin') NOT NULL DEFAULT 'student',
  `status`       ENUM('active','disabled') NOT NULL DEFAULT 'active',
  `created_at`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_phone` (`phone`),
  KEY `idx_role` (`role`)
) ENGINE=InnoDB COMMENT='用户表';

-- 2. 教师详情表
CREATE TABLE IF NOT EXISTS `teachers` (
  `id`            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id`       INT UNSIGNED NOT NULL UNIQUE,
  `subjects`      VARCHAR(200) NOT NULL COMMENT '教授科目，逗号分隔，如：数学,物理,化学',
  `grade_levels`  VARCHAR(200) NOT NULL COMMENT '年级范围，如：小学,初中,高中',
  `bio`           TEXT         DEFAULT NULL COMMENT '个人介绍',
  `experience`    SMALLINT UNSIGNED DEFAULT 0 COMMENT '从教年限',
  `hourly_price`  DECIMAL(8,2) NOT NULL COMMENT '每小时收费（元）',
  `cert_images`   TEXT         DEFAULT NULL COMMENT '资质证书图片URL，JSON数组',
  `school`        VARCHAR(100) DEFAULT NULL COMMENT '毕业院校',
  `review_status` ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending' COMMENT '审核状态',
  `rating`        DECIMAL(3,2) DEFAULT 5.00 COMMENT '平均评分',
  `total_lessons` INT UNSIGNED DEFAULT 0 COMMENT '累计上课次数',
  `created_at`    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_review_status` (`review_status`),
  CONSTRAINT `fk_teacher_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`)
) ENGINE=InnoDB COMMENT='教师详情表';

-- 3. 教师可用时段表（日历核心）
CREATE TABLE IF NOT EXISTS `availabilities` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `teacher_id`  INT UNSIGNED NOT NULL,
  `date`        DATE         NOT NULL COMMENT '日期',
  `start_time`  TIME         NOT NULL COMMENT '开始时间',
  `end_time`    TIME         NOT NULL COMMENT '结束时间',
  `is_booked`   TINYINT(1)   NOT NULL DEFAULT 0 COMMENT '0=可预约 1=已预约',
  `created_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_teacher_slot` (`teacher_id`, `date`, `start_time`),
  KEY `idx_date` (`date`),
  KEY `idx_is_booked` (`is_booked`),
  CONSTRAINT `fk_avail_teacher` FOREIGN KEY (`teacher_id`) REFERENCES `teachers`(`id`)
) ENGINE=InnoDB COMMENT='教师可用时段表';

-- 4. 预约订单表
CREATE TABLE IF NOT EXISTS `bookings` (
  `id`              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `booking_no`      VARCHAR(32)  NOT NULL UNIQUE COMMENT '订单号，如：BK20260407001',
  `student_id`      INT UNSIGNED NOT NULL,
  `teacher_id`      INT UNSIGNED NOT NULL,
  `availability_id` INT UNSIGNED NOT NULL,
  `subject`         VARCHAR(50)  NOT NULL COMMENT '预约科目',
  `grade`           VARCHAR(20)  DEFAULT NULL COMMENT '学员年级',
  `requirement`     TEXT         DEFAULT NULL COMMENT '学员备注需求',
  `lesson_price`    DECIMAL(8,2) NOT NULL COMMENT '本次课程费用（快照）',
  `status`          ENUM('pending','confirmed','cancelled','completed','refunding','refunded') 
                    NOT NULL DEFAULT 'pending',
  `cancel_reason`   VARCHAR(255) DEFAULT NULL,
  `created_at`      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_student_id` (`student_id`),
  KEY `idx_teacher_id` (`teacher_id`),
  KEY `idx_status` (`status`),
  KEY `idx_booking_no` (`booking_no`),
  CONSTRAINT `fk_booking_student` FOREIGN KEY (`student_id`) REFERENCES `users`(`id`),
  CONSTRAINT `fk_booking_teacher` FOREIGN KEY (`teacher_id`) REFERENCES `teachers`(`id`),
  CONSTRAINT `fk_booking_avail`   FOREIGN KEY (`availability_id`) REFERENCES `availabilities`(`id`)
) ENGINE=InnoDB COMMENT='预约订单表';

-- 5. 支付记录表
CREATE TABLE IF NOT EXISTS `payments` (
  `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `booking_id`   INT UNSIGNED NOT NULL,
  `trade_no`     VARCHAR(64)  DEFAULT NULL COMMENT '第三方支付流水号',
  `out_trade_no` VARCHAR(64)  NOT NULL UNIQUE COMMENT '我方订单号',
  `amount`       DECIMAL(8,2) NOT NULL COMMENT '支付金额（元）',
  `method`       ENUM('wechat','alipay') NOT NULL,
  `status`       ENUM('pending','paid','refunding','refunded','failed') NOT NULL DEFAULT 'pending',
  `paid_at`      DATETIME     DEFAULT NULL,
  `refund_at`    DATETIME     DEFAULT NULL,
  `notify_data`  TEXT         DEFAULT NULL COMMENT '支付回调原始数据（JSON）',
  `created_at`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_booking_id` (`booking_id`),
  KEY `idx_out_trade_no` (`out_trade_no`),
  CONSTRAINT `fk_payment_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`)
) ENGINE=InnoDB COMMENT='支付记录表';

-- 6. 评价表
CREATE TABLE IF NOT EXISTS `reviews` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `booking_id`  INT UNSIGNED NOT NULL UNIQUE,
  `student_id`  INT UNSIGNED NOT NULL,
  `teacher_id`  INT UNSIGNED NOT NULL,
  `rating`      TINYINT UNSIGNED NOT NULL COMMENT '1-5分',
  `comment`     TEXT DEFAULT NULL,
  `is_anonymous`TINYINT(1) DEFAULT 0,
  `created_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_teacher_id` (`teacher_id`),
  CONSTRAINT `fk_review_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings`(`id`)
) ENGINE=InnoDB COMMENT='课程评价表';

-- 7. 通知消息表（站内消息）
CREATE TABLE IF NOT EXISTS `notifications` (
  `id`          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id`     INT UNSIGNED NOT NULL,
  `type`        VARCHAR(50)  NOT NULL COMMENT '消息类型：booking_confirmed/booking_cancelled/payment_success等',
  `title`       VARCHAR(100) NOT NULL,
  `content`     TEXT NOT NULL,
  `is_read`     TINYINT(1) DEFAULT 0,
  `created_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_is_read` (`is_read`),
  CONSTRAINT `fk_notif_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`)
) ENGINE=InnoDB COMMENT='站内通知表';

-- =============================================
-- 初始管理员账号（密码：Admin@123456，需上线后立即修改）
-- =============================================
INSERT INTO `users` (`phone`, `password`, `name`, `role`) VALUES
('13800000000', '$2b$10$rOzJqQzQzQzQzQzQzQzQzOzJqQzQzQzQzQzQzQzQzQzQzQzQzQz2', '超级管理员', 'admin');
