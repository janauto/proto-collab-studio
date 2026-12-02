# 原型协作台 · 协作服务（MVP 原型 + 产品画布 + 项目管理 + 展示码 + AI 代理）
# 连不上 Docker Hub 的机器可换基础镜像：--build-arg BASE=public.ecr.aws/docker/library/python:3.12-slim
ARG BASE=python:3.12-slim
FROM ${BASE}
WORKDIR /app
RUN pip install --no-cache-dir "anthropic==2.7.0"
COPY ai_proxy.py ./
COPY server/ ./server/
COPY index.html /app/index.html
ENV DATA_DIR=/data PORT=8080 INDEX_HTML=/app/index.html PYTHONUNBUFFERED=1
VOLUME ["/data"]
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s CMD python -c "import urllib.request;urllib.request.urlopen('http://127.0.0.1:8080/healthz')" || exit 1
CMD ["python", "server/app.py"]
