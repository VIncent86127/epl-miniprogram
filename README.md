# 英超数据分析小程序

## 项目说明

基于10年英超历史数据（3800场比赛）开发的微信小程序，提供：
- 比赛查询
- 球队分析
- 比赛预测
- 数据统计

## 项目结构

```
epl-miniprogram/
├── app.js              # 小程序入口
├── app.json            # 小程序配置
├── app.wxss            # 全局样式
├── pages/
│   ├── index/          # 首页
│   ├── match/          # 比赛查询
│   ├── team/           # 球队分析
│   ├── predict/        # 比赛预测
│   └── stats/          # 数据统计
└── backend/
    └── api.py          # Flask后端API
```

## 部署步骤

### 1. 注册小程序账号
- 访问 https://mp.weixin.qq.com/
- 注册小程序账号，获取 AppID

### 2. 部署后端API
```bash
# 安装依赖
pip install flask

# 运行后端
cd backend
python api.py
```

后端默认运行在 http://0.0.0.0:5000

### 3. 配置小程序
- 修改 `app.js` 中的 `apiBaseUrl` 为你的服务器地址
- 用微信开发者工具打开项目
- 输入 AppID

### 4. 上传发布
- 在开发者工具中上传代码
- 在微信后台提交审核
- 审核通过后发布

## API 接口

| 接口 | 说明 |
|------|------|
| GET /api/overview | 数据概览 |
| GET /api/teams | 球队列表 |
| GET /api/matches | 比赛列表 |
| GET /api/teams/:name/stats | 球队统计 |
| POST /api/predict | 比赛预测 |
| GET /api/stats | 赛季统计 |

## 注意事项

1. 后端需要部署到服务器，小程序不支持本地API
2. 服务器需要有HTTPS证书
3. 需要在小程序后台配置服务器域名白名单