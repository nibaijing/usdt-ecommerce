# USDT E-commerce Platform

一个支持USDT（TRC20/ERC20）收款的现代化电子商务平台，基于Next.js、TypeScript和Prisma构建。

## 功能特性

### 🛒 核心功能
- **商品管理**：完整的商品目录、分类管理、库存跟踪
- **购物车系统**：实时购物车更新、库存验证
- **订单管理**：订单创建、状态跟踪、历史记录
- **用户系统**：注册登录、个人资料、地址管理

### 💳 支付系统
- **USDT收款**：支持ERC20（以太坊）和TRC20（波场）
- **实时监控**：自动检测区块链交易确认
- **多种网络**：同时支持主流USDT网络
- **安全验证**：交易哈希验证、确认数检查

### 🔐 安全特性
- **JWT认证**：安全的用户认证和会话管理
- **权限控制**：基于角色的访问控制
- **数据验证**：输入验证和清理
- **防护机制**：速率限制、CORS配置

### 📊 管理功能
- **后台管理**：完整的商品、订单、用户管理
- **数据统计**：销售统计、订单分析
- **库存管理**：自动库存跟踪、低库存警告

## 技术栈

### 前端
- **Next.js 14**：React全栈框架
- **TypeScript**：类型安全
- **Tailwind CSS**：现代化样式
- **Zustand**：轻量级状态管理

### 后端
- **Node.js + Express**：服务端框架
- **Prisma ORM**：类型安全的数据库操作
- **PostgreSQL**：关系型数据库
- **Redis**：会话和缓存管理

### 区块链集成
- **Ethers.js**：以太坊交互
- **TronWeb API**：波场网络集成
- **Web3.js**：区块链通用工具

## 快速开始

### 环境要求
- Node.js 18+
- PostgreSQL 13+
- Redis 6+

### 安装步骤

1. **克隆项目**
```bash
git clone <repository-url>
cd usdt-ecommerce
```

2. **安装依赖**
```bash
npm install
```

3. **环境配置**
```bash
cp .env.example .env
# 编辑 .env 文件，配置数据库和区块链参数
```

4. **数据库设置**
```bash
# 生成Prisma客户端
npx prisma generate

# 运行数据库迁移
npx prisma db push
```

5. **启动开发服务器**
```bash
npm run dev
```

访问 http://localhost:3000 查看应用。

## 环境配置

### 数据库配置
```
DATABASE_URL="postgresql://username:password@localhost:5432/usdt_ecommerce"
REDIS_URL="redis://localhost:6379"
```

### 区块链配置
```
# 以太坊 (ERC20)
ETHEREUM_RPC_URL=https://mainnet.infura.io/v3/YOUR_INFURA_PROJECT_ID
ETHEREUM_PRIVATE_KEY=your-ethereum-private-key
USDT_ERC20_CONTRACT_ADDRESS=0xdAC17F958D2ee523a2206206994597C13D831ec7

# 波场 (TRC20)
TRON_RPC_URL=https://api.trongrid.io
TRON_PRIVATE_KEY=your-tron-private-key
USDT_TRC20_CONTRACT_ADDRESS=TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t
```

### 安全配置
```
JWT_SECRET=your-super-secret-jwt-key
CORS_ORIGIN=http://localhost:3000
```

## API文档

### 认证接口
- `POST /api/auth/login` - 用户登录
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/logout` - 用户登出
- `GET /api/auth/profile` - 获取用户信息
- `PUT /api/auth/profile` - 更新用户信息

### 商品接口
- `GET /api/products` - 获取商品列表
- `GET /api/products/[id]` - 获取商品详情
- `GET /api/products/featured` - 获取精选商品
- `POST /api/products` - 创建商品（管理员）

### 购物车接口
- `GET /api/cart` - 获取购物车
- `POST /api/cart/add` - 添加商品到购物车
- `PUT /api/cart/update` - 更新购物车商品
- `DELETE /api/cart/remove` - 移除购物车商品

### 订单接口
- `POST /api/orders` - 创建订单
- `GET /api/orders` - 获取订单列表
- `GET /api/orders/[id]` - 获取订单详情
- `PUT /api/orders/[id]` - 更新订单状态

### 支付接口
- `POST /api/payments/create` - 创建支付
- `GET /api/payments` - 获取支付信息
- `POST /api/payments/check` - 检查支付状态
- `POST /api/payments/hash-status` - 提交交易哈希

## 部署

### Docker部署
```bash
# 构建镜像
docker build -t usdt-ecommerce .

# 运行容器
docker run -p 3000:3000 --env-file .env usdt-ecommerce
```

### Vercel部署
1. 连接GitHub仓库到Vercel
2. 配置环境变量
3. 自动部署

### 传统服务器部署
```bash
# 构建生产版本
npm run build

# 启动生产服务器
npm start
```

## 支付流程

### 用户支付流程
1. 用户创建订单
2. 系统生成USDT收款地址
3. 用户转账USDT到指定地址
4. 用户提交交易哈希
5. 系统验证交易并确认支付
6. 订单状态更新为已支付

### 支付监控
- 系统每30秒自动检查待处理支付
- 验证交易确认数达到要求
- 自动更新订单和库存状态

## 安全考虑

### 私钥管理
- 生产环境请使用硬件钱包或密钥管理服务
- 不要在代码中硬编码私钥
- 定期轮换私钥

### 交易验证
- 验证交易金额和收款地址
- 检查交易确认数
- 防止重放攻击

### API安全
- JWT令牌认证
- 请求速率限制
- 输入数据验证

## 贡献指南

1. Fork项目
2. 创建功能分支
3. 提交更改
4. 推送到分支
5. 创建Pull Request

## 许可证

MIT License

## 支持

如有问题，请提交Issue或联系开发团队。