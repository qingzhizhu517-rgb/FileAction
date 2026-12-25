# 新环境配置说明

本项目的正式产品和本机 MVP 是独立实现，账号和数据互不共享。新环境不需要导入旧数据、旧密钥或旧存储桶。示例配置只提供占位值。

## 联调前需要准备

- **模型服务**：OpenAI 兼容接口的 Base URL、模型名称和新 API Key。真实生成需要启动后台 worker，发送前仍由用户确认具体范围。
- **文件存储**：新的腾讯云 COS Bucket、Region 及具有所需权限的 SecretId 和 SecretKey；如使用临时凭据，还需 Session Token。确认存储桶是否启用版本控制，未启用时需明确选择 `immutable_key` 模式。
- **数据库与缓存**：本地预览通过 Docker 创建独立 PostgreSQL 和 Redis，并生成随机密码；不需要提供旧数据库或旧数据。实际部署的数据库连接由部署环境另行配置。
- **Embedding（可选）**：如需语义检索，再准备独立的服务地址、Key、模型名称、向量维度和配置版本；它与生成模型分别授权。仅使用全文检索时不要求提供。

真实密钥应保存在本机受控配置或部署环境的 secret 管理中；不要放进源码、示例文件、日志或测试截图。

## 本地预览配置位置

`scripts/local_preview.py` 只读取项目目录下被 Git 忽略的配置，不读取根目录 `.env`。模型配置位于 `var/local-preview/model.json`，格式如下（占位值必须替换）：

```json
{
  "base_url": "https://example.invalid/v1",
  "api_key": "填写新的密钥",
  "model": "填写模型名称"
}
```

COS 配置位于 `var/local-preview/storage.env`：

```dotenv
STORAGE_DRIVER=cos
COS_REGION=填写地域
COS_BUCKET=填写存储桶
COS_SECRET_ID=填写新的SecretId
COS_SECRET_KEY=填写新的SecretKey
COS_PREFIX=fileaction/
COS_OBJECT_MODE=versioned
```

创建目录并填写后，将两个文件权限设为仅当前用户可读写，例如 `chmod 600 var/local-preview/model.json var/local-preview/storage.env`。启动器会检查并限制这些文件权限。配置变更后需重启 API 和 worker，启动及停止命令见 [README](../README.md)。以上仅为配置格式，服务连通性需在新凭据可用后单独验证。

Docker Compose 的配置与本地预览分开，字段清单见 [.env.example](../.env.example)。其中数据库账号、密码和 Redis URL 必须相互匹配，示例占位值不能直接用于真实环境。

## Nginx 上传临时目录

如果 Nginx 以普通用户运行，应为请求体配置该用户可写的私有临时目录，否则超过内存缓冲区的文件上传可能返回 500。例如先创建目录并设置 `chmod 700`，再在 `http` 或 `server` 块中设置：

```nginx
client_max_body_size 12m;
client_body_temp_path /实际可写路径/client_body_temp;
```

修改后执行 `nginx -t` 检查配置并重新加载。应用本身的单文件限制为 10 MiB；上述 12 MiB 为包含表单边界的请求体预留空间。

前端单页应用的入口 HTML 应返回 `Cache-Control: no-store`，避免重新打开时继续使用旧版页面。已经打开的标签页不会因服务器更新自动替换运行中的代码，需要用户刷新页面；发布更新后应提醒用户刷新。
