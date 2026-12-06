#!/usr/bin/env bash

set -e

. /tmp/shell/common/log.sh


# asdf release to install (https://github.com/asdf-vm/asdf/releases)
ASDF_VERSION="v0.20.2"

# MD5 checksums published alongside the release archives, per architecture
ASDF_MD5_AMD64="8cb860a130f8dbc8fc3ba702bd8a2743"
ASDF_MD5_ARM64="0f8ef0d883746524f1bc2fdc47a1d96e"


if [ -z "${USERNAME}" ]
then
    error "Must set USERNAME environment variable"
    exit 1
fi

info "Installing asdf dependencies"
DEBIAN_FRONTEND=noninteractive apt install -y ca-certificates curl git

ARCH="$(dpkg --print-architecture)"
case "${ARCH}" in
    amd64) ASDF_MD5="${ASDF_MD5_AMD64}" ;;
    arm64) ASDF_MD5="${ASDF_MD5_ARM64}" ;;
    *)
        error "Unsupported architecture: ${ARCH} (supported: amd64, arm64)"
        exit 1
        ;;
esac

info "Installing asdf ${ASDF_VERSION} (${ARCH})"
ASDF_ARCHIVE="asdf-${ASDF_VERSION}-linux-${ARCH}.tar.gz"
ASDF_TMP="$(mktemp -d)"
curl -fsSL -o "${ASDF_TMP}/${ASDF_ARCHIVE}" \
    "https://github.com/asdf-vm/asdf/releases/download/${ASDF_VERSION}/${ASDF_ARCHIVE}"
echo "${ASDF_MD5}  ${ASDF_TMP}/${ASDF_ARCHIVE}" | md5sum -c -
tar -xzf "${ASDF_TMP}/${ASDF_ARCHIVE}" -C "${ASDF_TMP}" asdf
install -m 0755 "${ASDF_TMP}/asdf" /usr/local/bin/asdf
rm -rf "${ASDF_TMP}"

info "Adding asdf shims and completion to bash profile"
# The binary is in /usr/local/bin; only the shims directory needs adding to PATH.
sudo -Hiu $USERNAME tee -a '.bashrc' > /dev/null <<'BASHRC'
export PATH="${ASDF_DATA_DIR:-$HOME/.asdf}/shims:$PATH"
. <(asdf completion bash)
BASHRC
