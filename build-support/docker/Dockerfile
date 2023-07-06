# Base, language-agnostic image with Bash shell and new user
FROM ubuntu:jammy AS base

ARG UID
ARG USERNAME

# Update base packages
RUN DEBIAN_FRONTEND=noninteractive \
    apt update && \
    apt upgrade -y

# Add Bash
# Used as shell for new user.
RUN DEBIAN_FRONTEND=noninteractive \
    apt install -y bash

# Indicator file for scripts to check if running in container
RUN touch /run/running-in-container \
    && chmod 444 /run/running-in-container

# Copy common shell scripts for use by Docker scripts
COPY build-support/shell/common/ /tmp/shell/common/

# Create new user
# This user is used to run all user-specified commands
# in the container, and the UID/USERNAME should match
# the local (host) user to ensure file permissions of generated
# or touched files are correct.
COPY build-support/docker/adduser.sh /tmp/adduser.sh
RUN UID=$UID \
    USERNAME=$USERNAME \
    /tmp/adduser.sh \
    && rm /tmp/adduser.sh

# Base image for using NPM, Node, and Terraform for deployment
# Uses the asdf-vm project to manage tool installations
FROM base AS js_base

# Must match USERNAME in base image
ARG USERNAME

# Install asdf
COPY build-support/docker/install-asdf.sh /tmp/install-asdf.sh
RUN USERNAME=$USERNAME \
    /tmp/install-asdf.sh \
    && rm /tmp/install-asdf.sh

# Install NodeJS
COPY build-support/docker/install-nodejs.sh /tmp/install-nodejs.sh
RUN USERNAME=$USERNAME \
    /tmp/install-nodejs.sh \
    && rm /tmp/install-nodejs.sh

# Install Terraform
COPY build-support/docker/install-terraform.sh /tmp/install-terraform.sh
RUN /tmp/install-terraform.sh \
    && rm /tmp/install-terraform.sh

# Install AWS CLI
COPY build-support/docker/install-aws-cli.sh /tmp/install-aws-cli.sh
RUN /tmp/install-aws-cli.sh \
    && rm /tmp/install-aws-cli.sh


FROM js_base as build

ENTRYPOINT ["./run.sh"]

CMD ["build"]
