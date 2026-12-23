# F55: the official python image through Google's Docker Hub mirror (Docker Hub refuses
# anonymous pulls from CI runners), pinned by the multi-arch index digest. To update, read
# docker-content-digest for library/python/manifests/3.13-slim from mirror.gcr.io.
FROM mirror.gcr.io/library/python:3.13-slim@sha256:168d3a5d10f2152f8e8d77b6843ac82c22a846cfefeef7afdf9aa630404e82a7
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PORT=8080
WORKDIR /srv
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app
RUN useradd --system --no-create-home maths
USER maths
EXPOSE 8080
CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT}"]
