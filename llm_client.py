import requests
import os

API_KEY = os.environ.get("MINIMAX_API_KEY", "sk-cp-hxHXgsd6XKUH61i_c_dGfWhZAMpcbIH3rTGj03s53sG3OGDAvTreHcv63L4EqD3FIkSR_KmzzShqwH-fgg5VvdtsoMR2DuBE2xsOGN7z7pZSU8OPG0gzMQU")
API_URL = "https://api.minimax.chat/v1/text/chatcompletion_v2"
MODEL = "MiniMax-Text-01"


def chat(system_prompt, messages):
    """调用 Minimax API，返回文本回复"""
    headers = {
        "Authorization": f"Bearer {API_KEY}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": MODEL,
        "messages": [{"role": "system", "content": system_prompt}] + messages,
        "temperature": 0.7,
        "max_tokens": 2048,
    }
    resp = requests.post(API_URL, headers=headers, json=payload)
    data = resp.json()
    return data["choices"][0]["message"]["content"]
