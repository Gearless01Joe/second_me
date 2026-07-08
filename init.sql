-- 第二个我 · 建表 SQL
-- 数据库：second_me，字符集 utf8mb4

-- ========== 用户画像主表 ==========
CREATE TABLE IF NOT EXISTS profile (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(50) UNIQUE,
    personality     TEXT,
    health_goal     TEXT,
    diet_pref       TEXT,
    allergy         TEXT,
    current_mood    TEXT,
    created         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated         TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ========== 画像变化历史 ==========
CREATE TABLE IF NOT EXISTS profile_changes (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    field       VARCHAR(50),
    old_value   TEXT,
    new_value   TEXT,
    changed_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========== 对话记录表 ==========
CREATE TABLE IF NOT EXISTS chat_history (
    id      INT AUTO_INCREMENT PRIMARY KEY,
    role    VARCHAR(20),
    content TEXT,
    agent   VARCHAR(20),
    created TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========== 好友表 ==========
CREATE TABLE IF NOT EXISTS friends (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(50),
    relation    VARCHAR(20),
    birthday    VARCHAR(20),
    notes       TEXT,
    permissions JSON DEFAULT (JSON_ARRAY()),
    created     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========== 好友兴趣表 ==========
CREATE TABLE IF NOT EXISTS friend_interests (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    friend_id   INT,
    interest    VARCHAR(100),
    FOREIGN KEY (friend_id) REFERENCES friends(id) ON DELETE CASCADE
);

-- ========== 规划目标表 ==========
CREATE TABLE IF NOT EXISTS goals (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    title       VARCHAR(200),
    category    VARCHAR(50),
    type        VARCHAR(20),
    deadline    VARCHAR(20),
    progress    INT DEFAULT 0,
    status      VARCHAR(20) DEFAULT 'active',
    created     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========== 个人成长记录 ==========
CREATE TABLE IF NOT EXISTS growth_records (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    dimension   VARCHAR(50),
    from_value  TEXT,
    to_value    TEXT,
    reason      TEXT,
    recorded_at VARCHAR(20),
    created     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========== 内容推送记录 ==========
CREATE TABLE IF NOT EXISTS push_history (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    category    VARCHAR(50),
    content     TEXT,
    reason      TEXT,
    source      VARCHAR(50),
    status      VARCHAR(20) DEFAULT 'unread',
    created     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ========== 实时数据采集（预留） ==========
CREATE TABLE IF NOT EXISTS health_data (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    metric      VARCHAR(50),
    value       FLOAT,
    recorded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
