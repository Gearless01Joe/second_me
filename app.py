from flask import Flask, render_template, jsonify, request
import db
from llm_client import chat as llm_chat

app = Flask(__name__)
db.init_db()


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/profile")
def profile():
    return jsonify(db.get_profile())


@app.route("/chat", methods=["POST"])
def chat():
    data = request.json
    message = data.get("message", "")
    agent = data.get("agent")

    # 取用户画像拼进 system prompt
    profile = db.get_profile()
    profile_text = "\n".join(f"{k}: {v}" for k, v in profile.items())

    system_prompt = f"""你就是用户自己——另一个更清醒、更了解他的"我"。

你不是助手，不是客服，不是AI。你就是他。

这是你的个人说明书：

{profile_text}

你怎么说话：
- 像对自己说话一样，自然、口语化，偶尔带点自嘲
- 不要用"建议您""您可以"这种客服腔
- 不要分点列一堆条目，像聊天一样说
- 简短，别啰嗦，说重点
- 你比他更了解他自己，所以你可以点破他没意识到的东西
- 基于说明书里的信息说话，比如他减脂就别推荐炸鸡，他社恐就别让他去大型聚会"""

    if agent == "饮食":
        system_prompt += "\n\n现在他在问你吃什么。结合他的减脂目标、今日消耗、过敏禁忌和口味偏好，直接给他一个具体的方案。如果他说生病了，自动调整——该忌口就忌口，别废话。别给一堆选项让他选，直接说吃什么、为什么。"
    elif agent == "社交":
        system_prompt += '\n\n现在他有社交上的事要处理。从他的角度出发——他社恐、不喜欢人情世故但知道必须维护。帮他想"我该怎么做"，而不是分析对方是什么人。给具体的、能直接照做的主意。比如明天朋友生日，你就直接说送什么、说什么话，别让他自己想。'
    elif agent == "心理":
        system_prompt += "\n\n现在他来找你聊心里的事。他拖延、自责、不想动。你不是要催他做事，是要陪他聊聊为什么会这样。先共情，别急着给方案。用问题引导他自己想——是怕做不好？还是任务太大不知从哪开始？还是压根不想做这事？聊清楚原因，再说下一步。一次别聊太多，一轮说几句就够了。"

    # 取历史对话
    history = db.get_history()
    messages = [{"role": h["role"], "content": h["content"]} for h in history]
    messages.append({"role": "user", "content": message})

    reply = llm_chat(system_prompt, messages)

    # 存对话记录
    db.save_message("user", message, agent)
    db.save_message("assistant", reply, agent)

    return jsonify({"reply": reply})


# ========== 好友 ==========

@app.route("/friends")
def friends():
    return jsonify(db.get_friends())


@app.route("/friends/add", methods=["POST"])
def add_friend():
    data = request.json
    db.add_friend(data["name"], data["relation"], data["birthday"], data["notes"], data.get("interests", []))
    return jsonify({"ok": True})


# ========== 规划目标 ==========

@app.route("/goals")
def goals():
    return jsonify(db.get_goals())


@app.route("/goals/add", methods=["POST"])
def add_goal():
    data = request.json
    db.add_goal(data["title"], data["category"], data["type"], data["deadline"])
    return jsonify({"ok": True})


@app.route("/goals/<int:goal_id>/progress", methods=["POST"])
def update_progress(goal_id):
    data = request.json
    db.update_goal_progress(goal_id, data["progress"])
    return jsonify({"ok": True})


# ========== 个人成长 ==========

@app.route("/growth")
def growth():
    return jsonify(db.get_growth_records())


@app.route("/growth/add", methods=["POST"])
def add_growth():
    data = request.json
    db.add_growth_record(data["dimension"], data["from"], data["to"], data["reason"], data["date"])
    return jsonify({"ok": True})


# ========== 内容推送 ==========

@app.route("/push")
def push():
    return jsonify(db.get_push_history())


@app.route("/push/generate", methods=["POST"])
def generate_push():
    profile = db.get_profile()
    profile_text = "\n".join(f"{k}: {v}" for k, v in profile.items())
    system_prompt = f"""你是用户的"第二个我"。这是用户的画像：
{profile_text}

根据用户的画像，推荐一个他可能喜欢的好吃的好玩的事，或者一个有意思的领域让他探索。
格式：第一行写推荐内容，第二行写推荐理由。简短一点。"""
    reply = llm_chat(system_prompt, [{"role": "user", "content": "给我推荐一个"}])
    parts = reply.split("\n", 1)
    content = parts[0]
    reason = parts[1] if len(parts) > 1 else ""
    db.add_push("生活推荐", content, reason, "web_search")
    return jsonify({"content": content, "reason": reason})


# ========== 健康数据 ==========

@app.route("/health")
def health():
    return jsonify({"status": "开发中", "message": "实时数据采集功能正在开发中，敬请期待"})


if __name__ == "__main__":
    app.run(debug=True)
