# NutriBase 知食 · 图片与克重营养分析后端

微信小程序在同级 `Wechat_MiniProgram` 文件夹中。该服务使用现有 DeepSeek 视觉模型分析食物图片和**用户实际称量的总净重**，输出食物占比、各食物克重、热量、蛋白质、碳水和脂肪。图片本身不能准确测出重量；当前克重由用户手动输入，没有接入蓝牙秤。

## 启动

```powershell
cd D:\1HKUST\5110\ProjectV2
python -m pip install -r requirements.txt
# 已有 .env 可以直接使用。没有时参考 .env.example 新建，不要覆盖已有密钥。
python -m uvicorn main:app --host 0.0.0.0 --port 8001
```

`.env` 的配置项：

```dotenv
DEEPSEEK_API_KEY=你的密钥
DEEPSEEK_MODEL=deepseek-flash
DEEPSEEK_URL=https://api.deepseek.com/chat/completions
```

密钥仅在后端使用，不会返回给小程序。模型默认值沿用现有实现，并已按 [DeepSeek 官方视觉文档](https://api-docs.deepseek.com/guides/vision/)核对。`/health` 中 `analysis_ready` 仅说明已设置密钥，不代表余额或上游可用性验证通过。

- 接口文档：[本机 Swagger](http://127.0.0.1:8001/docs)。
- 小程序模拟器默认地址：`http://127.0.0.1:8001`。
- 真机：手机与电脑同一 Wi-Fi，使用电脑局域网 IP；需放通防火墙 8001 端口。不要在手机上使用 `127.0.0.1`。
- 可继续使用原来的 `cloudflared tunnel --url http://127.0.0.1:8001`，将返回的 HTTPS 根地址填入小程序“设置”。临时隧道重启后域名可能变化。

## 接口

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| GET | `/health` | 服务状态、模型名、密钥配置状态 |
| POST | `/analyze` | 上传图片与克重，生成并保存报告及原图 |
| GET | `/reports` | 所有报告；兼容原来的数组返回格式 |
| GET | `/reports/{id}` | 单条完整报告 |
| GET | `/reports/{id}/image` | 原始图片；旧报告没有原图时返回 404 |

`POST /analyze` 使用 `multipart/form-data`：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `file` | 文件 | 真实、完整的 JPG/PNG，最大 10 MiB、2500 万像素 |
| `weight_g` | 数字 | 大于 0 的有限数值，食物总净重，单位 g |
| `meal_type` | 字符串 | `breakfast` / `lunch` / `dinner` / `snack`，默认 `lunch` |
| `note` | 字符串 | 可选备注，最多 300 字符 |

响应保留 `id / created_at / weight_g / foods / total / estimated`，增加 `meal_type / note / source`。`source` 包含 `image_url / filename / media_type / size_bytes / weight_g`，记录端可展示原图和输入克重。时间以 UTC ISO 8601 存储，小程序转换为设备本地时间。

## 数据与限制

- `records.json` 保存报告，`uploads/` 按服务器生成的报告 ID 保存原始图片。请一起备份，现有报告不会被迁移或重写。
- 只有模型结果校验成功才保存；图像保存或报告写入失败时清理新图片。JSON 写入采用进程内锁和原子替换。
- 目前适用于单进程、单用户课程原型，**使用一个 Uvicorn worker**。多个 worker / 多实例需要将文件存储替换为数据库与对象存储。
- 所有接入同一后端的客户端共享记录。正式多用户服务需增加微信登录、鉴权和用户数据隔离后再部署。
- 原有 `sites/` 网页项目保留；小程序通过原生 `wx.request`、`wx.uploadFile` 访问服务，不依赖网页代理或云开发。

## 验证

```powershell
python -m unittest discover -s tests -v
```

9 项测试使用临时目录和模拟模型，覆盖上传、列表、详情、原图字节一致性、旧报告兼容、异常输入、模型失败和写入失败，不动现有记录。

可选的真实模型检查（会调用配置的付费模型）：

```powershell
python scripts\make_test_image.py
python scripts\smoke_analysis.py --image tests\fixtures\synthetic-meal.png --weight 350
```

`synthetic-meal.png` 为代码生成的非用户测试图。真实联调脚本也只使用临时存储；确认图片可发送给模型后，可通过 `--image` 换成实际照片。
