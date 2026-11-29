# R-15: the reconstruction service (recon/service.py, R-14) as one GPU image.
# Pinned to the CUDA PyTorch build validated on the shared Lightning Studio (requirements-gpu.txt);
# torch is never reinstalled from PyPI, which could swap in a mismatched build.
FROM pytorch/pytorch:2.8.0-cuda12.8-cudnn9-runtime@sha256:417bd75df6365104c283ea4c1651fb3530d9eb5a4c2fafa51943cff2a94e6385

ARG GIT_SHA=unknown
LABEL org.opencontainers.image.source="https://github.com/proofshape/proofshape" \
      org.opencontainers.image.revision="${GIT_SHA}" \
      org.opencontainers.image.description="ProofShape reconstruction service (VGGT backend)"

# git: requirements-gpu.txt pins VGGT to an upstream commit via git+https.
# Open3D's CPU RaycastingScene is used by provenance at runtime. Its wheel links against X11/GL
# and OpenMP even though ProofShape never opens a GUI window inside the container.
# CI timed out on Canonical's archive/security endpoints over both HTTP and
# HTTPS. Use independent registered Ubuntu archive mirrors, each with the same
# jammy, updates, backports and security pockets and normal APT signature checks.
# Try a complete signed index update AND package download before installing;
# failed mirrors cannot leave a half-installed package set. Restore the
# upstream source configuration after installation.
RUN set -eu; \
    cp /etc/apt/sources.list /tmp/ubuntu-sources.original; \
    ready=0; \
    for mirror in https://mirror.fcix.net/ubuntu https://mirror.its.umich.edu/ubuntu canonical; do \
        if [ "$mirror" = canonical ]; then \
            sed -e 's|http://archive.ubuntu.com/ubuntu|https://archive.ubuntu.com/ubuntu|g' \
                -e 's|http://security.ubuntu.com/ubuntu|https://security.ubuntu.com/ubuntu|g' \
                /tmp/ubuntu-sources.original > /etc/apt/sources.list; \
        else \
            sed -E -e "s|https?://archive[.]ubuntu[.]com/ubuntu|$mirror|g" \
                -e "s|https?://security[.]ubuntu[.]com/ubuntu|$mirror|g" \
                /tmp/ubuntu-sources.original > /etc/apt/sources.list; \
        fi; \
        echo "Trying Ubuntu archive: $mirror"; \
        rm -rf /var/lib/apt/lists/*; \
        apt-get clean; \
        if timeout 150s apt-get -o Acquire::Retries=0 -o Acquire::https::Timeout=15 \
                -o APT::Update::Error-Mode=any update \
            && timeout 180s apt-get -o Acquire::Retries=0 -o Acquire::https::Timeout=15 \
                install -y --download-only --no-install-recommends git libgl1 libgomp1 libx11-6; then \
            ready=1; \
            echo "Ubuntu dependency download succeeded: $mirror"; \
            break; \
        fi; \
        echo "Ubuntu archive attempt failed: $mirror" >&2; \
    done; \
    if [ "$ready" != 1 ]; then echo "All Ubuntu archives failed" >&2; exit 1; fi; \
    apt-get install -y --no-download --no-install-recommends git libgl1 libgomp1 libx11-6; \
    mv /tmp/ubuntu-sources.original /etc/apt/sources.list; \
    rm -rf /var/lib/apt/lists/*; \
    apt-get clean

WORKDIR /app

# Dependencies first, so editing recon/ doesn't reinstall them. requirements.txt's `-e .` line
# needs the source, so the project itself is installed after it's copied in.
COPY requirements.txt requirements-gpu.txt ./
RUN grep -v '^-e ' requirements.txt > /tmp/requirements-deps.txt \
    && python -m pip install --no-cache-dir -r /tmp/requirements-deps.txt -r requirements-gpu.txt \
    && python -m pip uninstall -y opencv-python \
    && python -m pip install --no-cache-dir --force-reinstall --no-deps \
        "$(grep '^opencv-python-headless==' requirements.txt)"

COPY pyproject.toml ./
COPY recon/ recon/
COPY inspect/inspection/ inspect/inspection/
COPY scripts/container_entrypoint.sh /usr/local/bin/container_entrypoint.sh
RUN python -m pip install --no-cache-dir --no-deps . \
    && useradd --create-home --uid 1000 proofshape \
    && mkdir -p /data/sessions /data/orders /data/hf \
    && chown -R proofshape:proofshape /data

ENV PROOFSHAPE_DATA_DIR=/data/sessions \
    PROOFSHAPE_ORDERS_DIR=/data/orders \
    HF_HOME=/data/hf \
    PYTHONUNBUFFERED=1

USER proofshape
EXPOSE 8000
ENTRYPOINT ["/usr/local/bin/container_entrypoint.sh"]
