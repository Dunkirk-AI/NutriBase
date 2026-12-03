# NutriBase 知食 · 微信小程序

按同级 `UIExample` 中“每一餐，心中有数”的参考实现，使用微信原生 `WXML / WXSS / JavaScript / JSON`，无需 npm 构建或网页容器。保留原项目 AppID。

## 运行

1. 先启动同级 `ProjectV2` 的 FastAPI 服务：

   ```powershell
   cd D:\1HKUST\5110\ProjectV2
   python -m pip install -r requirements.txt
   python -m uvicorn main:app --host 0.0.0.0 --port 8001
   ```

   后端使用已有 `.env` 中的 `DEEPSEEK_API_KEY`；没有时参考 `.env.example` 配置。

2. 微信开发者工具导入 **`D:\1HKUST\5110\Wechat_MiniProgram`**（包含 `project.config.json` 的根目录），编译小程序。`miniprogramRoot` 已指向 `miniprogram/`，基础库设置为 `3.17.6`。

3. 小程序“设置”中填写服务地址，点击“测试连接并保存”：
   - 电脑模拟器：默认 `http://127.0.0.1:8001`。
   - 手机：同一 Wi-Fi 下使用电脑局域网 IP，例如 `http://192.168.1.10:8001`，后端需监听 `0.0.0.0`，防火墙允许 8001 端口。
   - HTTPS 隧道：填入指向后端的当前域名根地址。地址会保存在设备本地，也可修改 `miniprogram/config.js` 默认值。

4. “记一餐”拍照/选择图片，输入**称量得到的食物净重**，选择时段并提交。成功后自动进入报告详情，照片与克重会一并保存。

本地私有配置已关闭域名校验，供开发者工具联调。真机预览请在开发者工具相应设置中启用“不校验合法域名”。发布时使用稳定 HTTPS 域名并在微信公众平台配置 `request / uploadFile / downloadFile` 合法域名，以及选图所需的用户隐私声明。

## 页面与模块

| 入口 | 功能 |
| --- | --- |
| 记一餐 | 拍照/相册、实际克重、早餐/午餐/晚餐/加餐、备注、营养分析、今日统计、最近一餐 |
| 记录（记录模块 1） | 从 `/reports` 读取真实记录；搜索、按时段筛选、下拉刷新、最近 100 份报告缓存 |
| 详情 → 营养报告 | 总热量、蛋白质/脂肪/碳水、营养供能占比、逐食物重量占比及营养、备注 |
| 详情 → 原始内容 | 原始图片、大图预览、原始克重、文件名/格式、提交时间、完整报告 JSON |
| 示例（记录模块 2 / example） | 独立预设餐盘及报告示例，不写入真实记录和统计，离线可查看 |
| 设置 | 后端地址、连接检查、密钥配置状态、联调说明 |

原有报告继续兼容，没有原图时显示说明。离线时明确标记本地缓存；原图仍需连到后端读取。缓存按后端地址隔离，切换服务不会混入另一服务的报告。

## 项目结构

```text
miniprogram/
  app.js / app.json / app.wxss
  config.js                  # 默认服务地址与超时
  utils/api.js               # wx.request / wx.uploadFile、错误处理与缓存
  utils/report.js            # 数据格式化和今日统计
  components/report-view/    # 真实报告与示例共用的展示组件
  pages/index/               # 记录餐食
  pages/records/             # 历史记录
  pages/detail/              # 营养报告 + 原始内容
  pages/example/             # 独立示例
  pages/settings/            # 服务设置
```

没有调用 `wx.cloud`，无需开通云开发。原模板 `cloudfunctions/` 等资源保留，不参与当前业务。图片分析使用手动输入的克重；没有实现蓝牙秤或从照片自动测重。后端目前是共享记录的单用户课程原型。

## 检查

```powershell
cd D:\1HKUST\5110\Wechat_MiniProgram
node --test tests\client.test.js
node scripts\check-miniprogram.js
```

10 项前端测试覆盖原生上传参数、错误提示、缓存隔离/排序、输入校验、提交后跳转、失败保留输入、搜索筛选与服务设置。检查脚本还验证页面/组件/图标引用，并在本机安装了微信编译器时实际编译全部 WXML/WXSS。

若微信工具安装在其他位置，设置 `WECHAT_COMPILER_DIR` 为包含 `wcc.exe` 和 `wcsc.exe` 的目录。`python scripts\prepare-assets.py` 可以重新生成原生导航图标和复制本地 UI 参考图，需要 Pillow。

后端接口、存储说明及测试见同级 `ProjectV2/README.md`。

