// ========== 启动动画 ==========
window.addEventListener("load", () => {
  setTimeout(() => {
    document.getElementById("splash").classList.add("hide");
  }, 1500);
});

// ========== 聊天 ==========
let chatHistory = [];
let activeAgent = null;

const messagesEl = document.getElementById("messages");
const inputEl = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const atDropdown = document.getElementById("atDropdown");
const agentHint = document.getElementById("agentHint");

function renderMarkdown(text) {
  let html = text;
  html = html.replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>');
  html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/`(.+?)`/g, "<code>$1</code>");
  html = html.replace(/^- (.+)$/gm, "<li>$1</li>");
  html = html.replace(/(<li>[\s\S]*?<\/li>)/g, "<ul>$1</ul>");
  html = html.replace(/^\d+\. (.+)$/gm, "<li>$1</li>");
  html = html.replace(/\n/g, "<br>");
  html = html.replace(/<\/ul><br><ul>/g, "");
  return html;
}

function addMessage(text, isUser) {
  const msg = document.createElement("div");
  msg.className = "message " + (isUser ? "user" : "ai");
  const content = isUser ? text : renderMarkdown(text);
  msg.innerHTML = `<div class="avatar">${isUser ? "你" : "我"}</div><div class="bubble">${content}</div>`;
  messagesEl.appendChild(msg);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function addLoading() {
  const msg = document.createElement("div");
  msg.className = "message ai";
  msg.id = "loading-msg";
  msg.innerHTML = `<div class="avatar">我</div><div class="bubble loading">正在想...</div>`;
  messagesEl.appendChild(msg);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function removeLoading() {
  const el = document.getElementById("loading-msg");
  if (el) el.remove();
}

function updateAgentHint() {
  if (activeAgent) {
    agentHint.innerHTML = `当前场景：<span class="agent-tag">@${activeAgent}</span>`;
  } else {
    agentHint.innerHTML = "";
  }
}

async function sendMessage() {
  const text = inputEl.value.trim();
  if (!text) return;

  // 去掉开头的 @agent 标记
  const cleanText = text.replace(/^@(饮食|社交|心理)\s*/, "");

  addMessage(cleanText, true);
  inputEl.value = "";
  sendBtn.disabled = true;
  addLoading();

  const res = await fetch("/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: cleanText, agent: activeAgent }),
  });
  const data = await res.json();

  removeLoading();
  addMessage(data.reply, false);
  chatHistory.push({ user: cleanText, ai: data.reply });
  sendBtn.disabled = false;
  inputEl.focus();
}

inputEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

sendBtn.addEventListener("click", sendMessage);

// ========== @ 自动弹出 ==========
inputEl.addEventListener("input", (e) => {
  const val = e.target.value;
  // 检测是否输入了 @
  if (val.includes("@")) {
    atDropdown.style.display = "block";
  } else {
    atDropdown.style.display = "none";
  }
});

// 选择 @ 选项
document.querySelectorAll(".at-option").forEach((opt) => {
  opt.addEventListener("click", () => {
    const agent = opt.dataset.agent;
    activeAgent = agent;
    // 去掉输入框里的 @，替换为 @agent
    let val = inputEl.value;
    val = val.replace(/@[^@\s]*$/, "");
    inputEl.value = val;
    atDropdown.style.display = "none";
    updateAgentHint();
    inputEl.focus();
  });
});

// 点击其他地方关闭 @ 弹出
document.addEventListener("click", (e) => {
  if (!inputEl.contains(e.target) && !atDropdown.contains(e.target)) {
    atDropdown.style.display = "none";
  }
});

// ========== 侧边栏切换 ==========
document.querySelectorAll(".nav-item").forEach((item) => {
  item.addEventListener("click", (e) => {
    e.preventDefault();
    const panel = item.dataset.panel;

    // 切换导航高亮
    document.querySelectorAll(".nav-item").forEach((n) => n.classList.remove("active"));
    item.classList.add("active");

    // 切换面板
    document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
    document.getElementById("panel-" + panel).classList.add("active");

    // 加载数据
    if (panel === "profile") loadProfile();
    else if (panel === "friends") loadFriends();
    else if (panel === "goals") loadGoals();
    else if (panel === "growth") loadGrowth();
    else if (panel === "push") loadPush();
  });
});

// ========== 个人说明书 ==========
async function loadProfile() {
  const res = await fetch("/profile");
  const data = await res.json();
  const body = document.getElementById("profileBody");
  body.innerHTML = "";
  for (const [key, val] of Object.entries(data)) {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `<div class="card-meta">${key}</div><div class="card-desc">${val}</div>`;
    body.appendChild(card);
  }
}

// ========== 好友 ==========
async function loadFriends() {
  const res = await fetch("/friends");
  const data = await res.json();
  const body = document.getElementById("friendsBody");
  if (data.length === 0) {
    body.innerHTML = '<div class="empty">还没有好友，点击右上角添加</div>';
    return;
  }
  body.innerHTML = "";
  data.forEach((f) => {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="card-title">${f.name}</div>
      <div class="card-meta">${f.relation || ""} ${f.birthday ? "| 生日：" + f.birthday : ""}</div>
      ${f.notes ? `<div class="card-desc">${f.notes}</div>` : ""}
    `;
    body.appendChild(card);
  });
}

function showAddFriend() {
  const body = document.getElementById("modalBody");
  body.innerHTML = `
    <h3>添加好友</h3>
    <label>名字</label>
    <input type="text" id="friend-name" placeholder="好友名字">
    <label>关系</label>
    <select id="friend-relation">
      <option value="朋友">朋友</option>
      <option value="同事">同事</option>
      <option value="恋人">恋人</option>
      <option value="家人">家人</option>
    </select>
    <label>生日</label>
    <input type="text" id="friend-birthday" placeholder="如：01-15">
    <label>备注（重要时间节点、对方讨厌的事）</label>
    <textarea id="friend-notes"></textarea>
    <label>兴趣（逗号分隔）</label>
    <input type="text" id="friend-interests" placeholder="如：咖啡, 桌游, 编程">
    <div class="modal-actions">
      <button class="btn-cancel" onclick="closeModal()">取消</button>
      <button class="btn-confirm" onclick="submitFriend()">确认</button>
    </div>
  `;
  document.getElementById("modalOverlay").style.display = "flex";
}

async function submitFriend() {
  const name = document.getElementById("friend-name").value.trim();
  if (!name) return;
  const relation = document.getElementById("friend-relation").value;
  const birthday = document.getElementById("friend-birthday").value.trim();
  const notes = document.getElementById("friend-notes").value.trim();
  const interests = document.getElementById("friend-interests").value.split(",").map((s) => s.trim()).filter(Boolean);

  await fetch("/friends/add", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, relation, birthday, notes, interests }),
  });
  closeModal();
  loadFriends();
}

// ========== 规划目标 ==========
async function loadGoals() {
  const res = await fetch("/goals");
  const data = await res.json();
  const body = document.getElementById("goalsBody");
  if (data.length === 0) {
    body.innerHTML = '<div class="empty">还没有目标，点击右上角添加</div>';
    return;
  }
  body.innerHTML = "";
  data.forEach((g) => {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="card-row">
        <div class="card-title">${g.title}</div>
        <span class="card-meta">${g.status === "active" ? "进行中" : "已完成"}</span>
      </div>
      <div class="card-meta">${g.category || ""} | ${g.type || ""} ${g.deadline ? "| 截止：" + g.deadline : ""}</div>
      <div class="progress-bar"><div class="progress-fill" style="width:${g.progress}%"></div></div>
      <div class="card-meta">进度：${g.progress}%</div>
    `;
    body.appendChild(card);
  });
}

function showAddGoal() {
  const body = document.getElementById("modalBody");
  body.innerHTML = `
    <h3>添加目标</h3>
    <label>目标标题</label>
    <input type="text" id="goal-title" placeholder="如：减脂到22%">
    <label>分类</label>
    <select id="goal-category">
      <option value="健身">健身</option>
      <option value="学习">学习</option>
      <option value="社交">社交</option>
      <option value="职业">职业</option>
    </select>
    <label>类型</label>
    <select id="goal-type">
      <option value="monthly">月度</option>
      <option value="yearly">年度</option>
      <option value="longterm">长期</option>
    </select>
    <label>截止日期</label>
    <input type="text" id="goal-deadline" placeholder="如：2026-12-31">
    <div class="modal-actions">
      <button class="btn-cancel" onclick="closeModal()">取消</button>
      <button class="btn-confirm" onclick="submitGoal()">确认</button>
    </div>
  `;
  document.getElementById("modalOverlay").style.display = "flex";
}

async function submitGoal() {
  const title = document.getElementById("goal-title").value.trim();
  if (!title) return;
  const category = document.getElementById("goal-category").value;
  const type = document.getElementById("goal-type").value;
  const deadline = document.getElementById("goal-deadline").value.trim();

  await fetch("/goals/add", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, category, type, deadline }),
  });
  closeModal();
  loadGoals();
}

// ========== 个人成长 ==========
async function loadGrowth() {
  const res = await fetch("/growth");
  const data = await res.json();
  const body = document.getElementById("growthBody");
  if (data.length === 0) {
    body.innerHTML = '<div class="empty">还没有成长记录，点击右上角记录</div>';
    return;
  }
  body.innerHTML = "";
  data.forEach((g) => {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="card-title">${g.dimension}</div>
      <div class="card-desc">${g.from || "无"} → ${g.to || "无"}</div>
      ${g.reason ? `<div class="card-desc" style="margin-top:0.5rem;color:var(--muted)">原因：${g.reason}</div>` : ""}
      ${g.date ? `<div class="card-meta">${g.date}</div>` : ""}
    `;
    body.appendChild(card);
  });
}

function showAddGrowth() {
  const body = document.getElementById("modalBody");
  body.innerHTML = `
    <h3>记录变化</h3>
    <label>维度</label>
    <select id="growth-dimension">
      <option value="兴趣">兴趣</option>
      <option value="价值观">价值观</option>
      <option value="能力">能力</option>
    </select>
    <label>变化前</label>
    <input type="text" id="growth-from" placeholder="如：不喜欢粉色">
    <label>变化后</label>
    <input type="text" id="growth-to" placeholder="如：觉得粉色挺好">
    <label>原因（选填）</label>
    <textarea id="growth-reason"></textarea>
    <label>发生时间</label>
    <input type="text" id="growth-date" placeholder="如：2026年">
    <div class="modal-actions">
      <button class="btn-cancel" onclick="closeModal()">取消</button>
      <button class="btn-confirm" onclick="submitGrowth()">确认</button>
    </div>
  `;
  document.getElementById("modalOverlay").style.display = "flex";
}

async function submitGrowth() {
  const dimension = document.getElementById("growth-dimension").value;
  const from = document.getElementById("growth-from").value.trim();
  const to = document.getElementById("growth-to").value.trim();
  const reason = document.getElementById("growth-reason").value.trim();
  const date = document.getElementById("growth-date").value.trim();

  await fetch("/growth/add", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dimension, from, to, reason, date }),
  });
  closeModal();
  loadGrowth();
}

// ========== 内容推送 ==========
async function loadPush() {
  const res = await fetch("/push");
  const data = await res.json();
  const body = document.getElementById("pushBody");
  if (data.length === 0) {
    body.innerHTML = '<div class="empty">还没有推送内容，点击右上角生成推荐</div>';
    return;
  }
  body.innerHTML = "";
  data.forEach((p) => {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <div class="card-meta">${p.category} | ${p.created}</div>
      <div class="card-title">${p.content}</div>
      ${p.reason ? `<div class="card-desc" style="color:var(--muted)">${p.reason}</div>` : ""}
    `;
    body.appendChild(card);
  });
}

document.getElementById("generatePushBtn").addEventListener("click", async () => {
  const btn = document.getElementById("generatePushBtn");
  btn.disabled = true;
  btn.textContent = "生成中...";
  await fetch("/push/generate", { method: "POST" });
  btn.disabled = false;
  btn.textContent = "生成推荐";
  loadPush();
});

// ========== 通用弹窗 ==========
function closeModal() {
  document.getElementById("modalOverlay").style.display = "none";
}

document.getElementById("modalOverlay").addEventListener("click", (e) => {
  if (e.target.id === "modalOverlay") {
    closeModal();
  }
});
