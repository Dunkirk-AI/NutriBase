<div align="center">

# 🥗 NutriBase · 知食

**每一餐，心中有数。**

拍下餐食，输入克重，让日常饮食变成看得懂的营养记录。

![WeChat Mini Program](https://img.shields.io/badge/WeChat-Mini_Program-32664F?style=flat-square)
![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?style=flat-square)
![AI Vision](https://img.shields.io/badge/AI-Vision-6B8E68?style=flat-square)

[快速开始](#快速开始) · [小程序说明](Wechat_MiniProgram/README.md) · [后端说明](ProjectV2/README.md)

</div>

---

### 从一张照片，到一份营养报告

**拍照 / 选图 → 输入实际净重 → AI 分析 → 保存记录**

| 功能 | 体验 |
| :--- | :--- |
| 📸 轻松记餐 | 上传餐食照片，填写净重、用餐时段与备注 |
| 🥑 营养分析 | 查看热量、蛋白质、碳水、脂肪及逐项食物估算 |
| 📊 饮食记录 | 今日统计、历史搜索、时段筛选与原图回看 |
| 🌿 示例体验 | 内置餐盘示例，离线也能浏览营养报告 |

### 快速开始

**1. 启动后端**

在仓库根目录执行：

```powershell
cd ProjectV2
python -m pip install -r requirements.txt
```

参考 `ProjectV2/.env.example` 配置 `ProjectV2/.env`，填写 `DEEPSEEK_API_KEY`，然后在 `ProjectV2` 目录运行：

```powershell
python -m uvicorn main:app --host 0.0.0.0 --port 8001
```

**2. 打开小程序**

用微信开发者工具导入 `Wechat_MiniProgram/`，编译运行，无需 npm 构建。

**3. 连接并记一餐**

在小程序「设置」中填写后端地址，测试连接并保存。模拟器使用 `http://127.0.0.1:8001`；真机使用同一 Wi-Fi 下电脑的局域网 IP。

### 项目导航

| 目录 | 内容 |
| :--- | :--- |
| [`Wechat_MiniProgram/`](Wechat_MiniProgram/) | 微信原生小程序 · WXML / WXSS / JavaScript |
| [`ProjectV2/`](ProjectV2/) | FastAPI 服务 · 图片分析、营养报告与本地存储 |
| [`ProjectV2/sites/`](ProjectV2/sites/) | 保留的网页原型 |

### 团队成员

<p align="center">
  <img src="docs/assets/team-member-1.svg" alt="团队成员 1 的头像" width="96" height="96" />&nbsp;&nbsp;&nbsp;
  <img src="docs/assets/team-member-2.svg" alt="团队成员 2 的头像" width="96" height="96" />&nbsp;&nbsp;&nbsp;
  <img src="docs/assets/team-member-3.svg" alt="团队成员 3 的头像" width="96" height="96" />&nbsp;&nbsp;&nbsp;
  <img src="docs/assets/team-member-4.svg" alt="团队成员 4 的头像" width="96" height="96" />
</p>

> 当前为共享记录的单用户课程原型。食物净重需手动输入，营养结果为 AI 估算。
