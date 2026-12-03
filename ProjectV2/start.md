# 启动 NutriBase

```powershell
cd D:\1HKUST\5110\ProjectV2
# 使用 nutribase 环境时先执行：conda activate nutribase
python -m pip install -r requirements.txt
python -m uvicorn main:app --host 0.0.0.0 --port 8001
```

后端沿用 `.env` 中的密钥，详见 `README.md`。

- API 文档：http://127.0.0.1:8001/docs
- 服务检查：http://127.0.0.1:8001/health
- 模拟器服务地址：http://127.0.0.1:8001
- 真机同 Wi-Fi：使用电脑的局域网 IP 替换 127.0.0.1。

可选 HTTPS 隧道：

```powershell
cloudflared tunnel --url http://127.0.0.1:8001
```

将返回的 HTTPS 根地址填入微信小程序“设置”，不需要加 `/docs`。
