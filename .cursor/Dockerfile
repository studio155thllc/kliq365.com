# Cloud Agent base image for KLIQ365.
# Node 24 to match package.json "engines" (24.x), .nvmrc, and .node-version.
FROM node:24-bookworm

# System packages: git + build toolchain for native npm modules, plus sudo for the agent user.
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        sudo \
        git \
        ca-certificates \
        python3 \
        build-essential \
    && rm -rf /var/lib/apt/lists/*

# Match the default Cloud Agent user layout: an `ubuntu` user with a home dir and passwordless sudo.
RUN useradd --create-home --shell /bin/bash ubuntu \
    && echo 'ubuntu ALL=(ALL) NOPASSWD:ALL' > /etc/sudoers.d/90-ubuntu \
    && chmod 0440 /etc/sudoers.d/90-ubuntu

USER ubuntu
WORKDIR /home/ubuntu
