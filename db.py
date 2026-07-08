import pymysql
import json
import os

DB_CONFIG = {
    "host": os.environ.get("DB_HOST", "localhost"),
    "user": os.environ.get("DB_USER", "root"),
    "password": os.environ.get("DB_PASSWORD", "248655"),
    "database": os.environ.get("DB_NAME", "second_me"),
    "charset": "utf8mb4",
}


def get_db():
    return pymysql.connect(**DB_CONFIG)


def init_db():
    conn = get_db()
    c = conn.cursor()

    # 执行建表 SQL
    sql_path = os.path.join(os.path.dirname(__file__), "init.sql")
    with open(sql_path, "r", encoding="utf-8") as f:
        sql = f.read()
    for stmt in sql.split(";"):
        stmt = stmt.strip()
        if stmt:
            c.execute(stmt)

    # 如果 profile 表为空，从 JSON 初始化
    c.execute("SELECT COUNT(*) FROM profile")
    if c.fetchone()[0] == 0:
        json_path = os.path.join(os.path.dirname(__file__), "data", "profile.json")
        with open(json_path, "r", encoding="utf-8") as f:
            data = json.load(f)
        c.execute(
            """INSERT INTO profile (name, personality, health_goal, diet_pref, allergy, current_mood)
               VALUES (%s, %s, %s, %s, %s, %s)""",
            (
                data.get("name", "阿啾"),
                data.get("性格", ""),
                data.get("健康目标", ""),
                data.get("饮食偏好", ""),
                data.get("过敏禁忌", ""),
                data.get("当前情绪", ""),
            ),
        )

    conn.commit()
    conn.close()


def get_profile():
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT name, personality, health_goal, diet_pref, allergy, current_mood FROM profile LIMIT 1")
    row = c.fetchone()
    conn.close()
    if not row:
        return {}
    return {
        "姓名": row[0],
        "性格": row[1],
        "健康目标": row[2],
        "饮食偏好": row[3],
        "过敏禁忌": row[4],
        "当前情绪": row[5],
    }


def save_message(role, content, agent=None):
    conn = get_db()
    c = conn.cursor()
    c.execute(
        "INSERT INTO chat_history (role, content, agent) VALUES (%s, %s, %s)",
        (role, content, agent),
    )
    conn.commit()
    conn.close()


def get_history(limit=20):
    conn = get_db()
    c = conn.cursor()
    c.execute(
        "SELECT role, content FROM chat_history ORDER BY id DESC LIMIT %s",
        (limit,),
    )
    rows = c.fetchall()
    conn.close()
    return [{"role": row[0], "content": row[1]} for row in reversed(rows)]


# ========== 好友 ==========

def get_friends():
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT id, name, relation, birthday, notes FROM friends")
    rows = c.fetchall()
    conn.close()
    return [{"id": r[0], "name": r[1], "relation": r[2], "birthday": r[3], "notes": r[4]} for r in rows]


def add_friend(name, relation, birthday, notes, interests):
    conn = get_db()
    c = conn.cursor()
    c.execute(
        "INSERT INTO friends (name, relation, birthday, notes) VALUES (%s, %s, %s, %s)",
        (name, relation, birthday, notes),
    )
    friend_id = c.lastrowid
    for interest in interests:
        c.execute(
            "INSERT INTO friend_interests (friend_id, interest) VALUES (%s, %s)",
            (friend_id, interest),
        )
    conn.commit()
    conn.close()


# ========== 规划目标 ==========

def get_goals():
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT id, title, category, type, deadline, progress, status FROM goals ORDER BY id DESC")
    rows = c.fetchall()
    conn.close()
    return [{"id": r[0], "title": r[1], "category": r[2], "type": r[3], "deadline": r[4], "progress": r[5], "status": r[6]} for r in rows]


def add_goal(title, category, type_, deadline):
    conn = get_db()
    c = conn.cursor()
    c.execute(
        "INSERT INTO goals (title, category, type, deadline) VALUES (%s, %s, %s, %s)",
        (title, category, type_, deadline),
    )
    conn.commit()
    conn.close()


def update_goal_progress(goal_id, progress):
    conn = get_db()
    c = conn.cursor()
    c.execute("UPDATE goals SET progress = %s WHERE id = %s", (progress, goal_id))
    conn.commit()
    conn.close()


# ========== 个人成长 ==========

def get_growth_records():
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT id, dimension, from_value, to_value, reason, recorded_at FROM growth_records ORDER BY id DESC")
    rows = c.fetchall()
    conn.close()
    return [{"id": r[0], "dimension": r[1], "from": r[2], "to": r[3], "reason": r[4], "date": r[5]} for r in rows]


def add_growth_record(dimension, from_value, to_value, reason, recorded_at):
    conn = get_db()
    c = conn.cursor()
    c.execute(
        "INSERT INTO growth_records (dimension, from_value, to_value, reason, recorded_at) VALUES (%s, %s, %s, %s, %s)",
        (dimension, from_value, to_value, reason, recorded_at),
    )
    conn.commit()
    conn.close()


# ========== 内容推送 ==========

def get_push_history():
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT id, category, content, reason, source, status, created FROM push_history ORDER BY id DESC LIMIT 20")
    rows = c.fetchall()
    conn.close()
    return [{"id": r[0], "category": r[1], "content": r[2], "reason": r[3], "source": r[4], "status": r[5], "created": str(r[6])} for r in rows]


def add_push(category, content, reason, source="web_search"):
    conn = get_db()
    c = conn.cursor()
    c.execute(
        "INSERT INTO push_history (category, content, reason, source) VALUES (%s, %s, %s, %s)",
        (category, content, reason, source),
    )
    conn.commit()
    conn.close()


def mark_push_read(push_id):
    conn = get_db()
    c = conn.cursor()
    c.execute("UPDATE push_history SET status = 'read' WHERE id = %s", (push_id,))
    conn.commit()
    conn.close()
