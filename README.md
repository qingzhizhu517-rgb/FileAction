# 文启 FileAction

文启是一个以文件为入口的个人工作助手：读取文件、结合用户提供的背景进行解读，并在用户选择后生成可编辑的成果。模型调用前可查看发送范围；未配置模型或云存储时，对应能力不可用。

## 项目结构

| 路径 | 作用 |
| --- | --- |
| `front/` | React + TypeScript 正式前端及测试 |
| `backend/` | FastAPI 服务、后台处理、数据库迁移及测试 |
| `frontend/` | 正式首页使用的静态页面和品牌资源 |
| `src/`、`tests/`、`run.sh` | 独立的本机 MVP 及其测试；与正式后端的数据和账号不互通 |
| `scripts/local_preview.py` | 正式产品的隔离本地预览启动器 |
| `compose.yaml`、`.env.example` | 容器服务和环境变量示例 |
| `docs/` | 重构方案与新环境配置说明 |

## 本机 MVP

需要 Python 3.12 或更高版本。该入口与正式产品分别维护，不共享账号或数据。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
./run.sh
```

在浏览器打开 `http://127.0.0.1:8787/`。模型及 COS 配置需由使用者提供；不要将密钥、上传文件或 `var/` 运行数据提交到仓库。

## 正式产品本地预览

需要 Python 3.12+、Node.js、npm 和可用的 Docker。启动器创建独立的 PostgreSQL 和 Redis 资源，不读取根目录 `.env`。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.txt
npm --prefix front ci
.venv/bin/python scripts/local_preview.py start --no-worker
FILEACTION_DEV_API_TARGET=http://127.0.0.1:18800 npm --prefix front run dev -- --port 8785 --strictPort
```

打开 `http://127.0.0.1:8785/`。状态和停止命令分别为 `.venv/bin/python scripts/local_preview.py status` 和 `.venv/bin/python scripts/local_preview.py stop`。停止不删除数据卷。

真实解读需要在被忽略的 `var/local-preview/model.json` 中配置 `base_url`、`api_key` 和 `model`，然后重启预览并启用 worker。文件存储需在 `var/local-preview/storage.env` 配置 `STORAGE_DRIVER=cos`、`COS_REGION`、`COS_BUCKET`、`COS_SECRET_ID`、`COS_SECRET_KEY`，必要时配置 `COS_PREFIX` 和 `COS_OBJECT_MODE`。凭据应仅保存在受控本机文件。新环境所需参数、配置文件格式及注意事项见 [配置说明](docs/configuration.md)；切勿把示例密码用于真实部署。

## 验证

```sh
python3 -m unittest discover -s tests -p 'test_*.py'
npm --prefix front test -- --run
npm --prefix front run build
cd backend && ../.venv/bin/python -m pytest
```

测试使用合成数据或替身，不代表真实模型、COS 或生产部署已经验收。部分后端集成测试需要可用的 PostgreSQL 和 Redis，具体条件由测试文件说明。
