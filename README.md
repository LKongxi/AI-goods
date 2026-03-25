# 物流批次管理系统 (AIgoods)

## 项目简介

AIgoods 是一个专为物流行业设计的批次管理系统，支持物流调度人员和现场作业人员的日常工作。系统提供批次管理、货物明细、盘点任务等功能，帮助企业实现物流流程的数字化管理和高效运营。

## 技术栈

### 前端技术
- **框架**: React 19.2.0
- **语言**: TypeScript 5.9.2
- **样式**: Tailwind CSS 4.1.13
- **UI 组件**: Radix UI
- **状态管理**: Zustand
- **路由**: React Router DOM 6.30.1
- **HTTP 客户端**: Axios
- **表单处理**: React Hook Form
- **动画**: Framer Motion
- **图标**: Lucide React
- **通知**: Sonner
- **构建工具**: Rspack

### 后端技术
- **框架**: NestJS 10.4.20
- **语言**: TypeScript 5.9.2
- **ORM**: Drizzle ORM 0.44.6
- **认证**: Lark APaas Auth
- **API 文档**: Swagger
- **构建工具**: Nest CLI

## 功能特点

### 核心功能
1. **批次管理**
   - 新建批次
   - 批次列表查询与筛选
   - 批次详情查看
   - 批次状态更新

2. **货物管理**
   - 货物明细列表
   - 货物详情查看
   - 货物信息编辑
   - 货物添加与删除

3. **盘点任务**
   - 盘点任务列表
   - 移动端盘点作业
   - 盘点记录查询
   - 盘点状态跟踪

4. **权限管理**
   - 基于角色的权限控制
   - 登录验证

### 技术特点
- **响应式设计**: 支持桌面端和移动端
- **现代化 UI**: 采用工业级清晰度设计风格
- **高效性能**: 使用 React 19 和 NestJS 10 的最新特性
- **安全可靠**: 完善的错误处理和权限控制
- **易于扩展**: 模块化架构设计

## 项目结构

```
AIgoods/
├── client/             # 前端代码
│   ├── public/         # 静态资源
│   ├── src/            # 源代码
│   │   ├── api/        # API 调用
│   │   ├── components/ # 组件
│   │   │   ├── business-ui/ # 业务组件
│   │   │   ├── ui/     # UI 组件
│   │   ├── hooks/      # 自定义 Hooks
│   │   ├── lib/        # 工具库
│   │   ├── pages/      # 页面
│   │   ├── types/      # 类型定义
│   │   ├── utils/      # 工具函数
│   │   ├── app.tsx     # 应用入口
│   │   └── index.tsx   # 渲染入口
├── server/             # 后端代码
│   ├── capabilities/   # 能力模块
│   ├── common/         # 公共模块
│   ├── database/       # 数据库配置
│   ├── modules/        # 业务模块
│   │   ├── check-task/ # 盘点任务
│   │   ├── dashboard/  # 仪表盘
│   │   ├── hello/      # 示例模块
│   │   ├── transport-batch/ # 运输批次
│   │   └── transport-node/  # 运输节点
│   ├── app.module.ts   # 应用模块
│   └── main.ts         # 应用入口
├── shared/             # 共享代码
├── scripts/            # 脚本文件
├── .env                # 环境变量
├── package.json        # 项目配置
└── README.md           # 项目说明
```

## 安装步骤

### 前提条件
- Node.js 22.0.0 或更高版本
- npm 10.0.0 或更高版本

### 安装依赖

```bash
# 安装项目依赖
npm install
```

### 配置环境变量

复制 `.env` 文件并根据实际情况修改配置：

```bash
# 复制环境变量文件
cp .env.example .env

# 编辑 .env 文件，配置数据库连接等信息
```

## 开发指南

### 启动开发服务器

```bash
# 同时启动前端和后端开发服务器
npm run dev

# 仅启动后端开发服务器
npm run dev:server

# 仅启动前端开发服务器
npm run dev:client
```

### 构建项目

```bash
# 构建生产环境版本
npm run build

# 构建后端
npm run build:server

# 构建前端
npm run build:client
```

### 代码质量检查

```bash
# 运行 ESLint
npm run eslint

# 运行 Stylelint
npm run stylelint

# 运行类型检查
npm run type:check

# 运行所有 lint 检查
npm run lint

# 格式化代码
npm run format
```

## 使用方法

### 系统登录
1. 打开浏览器，访问系统地址
2. 使用分配的账号和密码登录系统

### 批次管理
1. 在左侧导航栏点击「批次管理」
2. 查看批次列表，可通过状态和关键词筛选
3. 点击「新建批次」按钮创建新批次
4. 点击批次卡片查看批次详情

### 货物管理
1. 在左侧导航栏点击「货物明细」
2. 查看货物列表，可通过批次和状态筛选
3. 点击货物卡片查看货物详情
4. 编辑货物信息

### 盘点任务
1. 在左侧导航栏点击「盘点任务」
2. 查看盘点任务列表
3. 点击任务进入移动端盘点作业页面
4. 完成盘点后提交结果

### 移动端操作
1. 使用移动设备扫描二维码或直接访问移动端地址
2. 登录系统后进入盘点作业页面
3. 按照系统提示完成货物盘点
4. 提交盘点结果

## 部署说明

### 生产环境部署

1. 构建生产版本：
   ```bash
   npm run build
   ```

2. 部署构建产物：
   - 前端：将 `client/dist` 目录部署到静态文件服务器
   - 后端：将 `server/dist` 目录部署到 Node.js 服务器

3. 启动服务：
   ```bash
   npm start
   ```

## 许可证

MIT License

## 联系方式

- 项目维护者：[Your Name]
- 邮箱：[your.email@example.com]
- 项目地址：[https://github.com/yourusername/AIgoods](https://github.com/yourusername/AIgoods)
