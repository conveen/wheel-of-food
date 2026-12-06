#!/usr/bin/env bash

set -eu

###################
##### Imports #####
###################

# Check if running in build container or locally
if [ -f /run/running-in-container ]
then
    . ~/.bashrc
    export PATH="${ASDF_DATA_DIR:-${HOME}/.asdf}/shims:${PATH}"
fi
BUILD_SUPPORT_ROOT="../../build-support"
. "${BUILD_SUPPORT_ROOT}/shell/run/config.sh"
. "${BUILD_SUPPORT_ROOT}/shell/common/log.sh"
. "${BUILD_SUPPORT_ROOT}/shell/common/command-utils.sh"


###############################
##### Container Utilities #####
###############################

run-in-container() {
    local COMMAND="${1}"
    # If input device is not a TTY don't run with `-it` flags
    local INTERACTIVE_FLAGS="$(test -t 0 && echo '-it' || echo '')"
    # Capture where script is being run from in repo relative to repo root
    local RUN_REL_ROOT="$(realpath --relative-to=${REPO_ROOT} $(pwd))"

    ${CONTAINER_RUNTIME} run \
		--rm \
         ${INTERACTIVE_FLAGS} \
		-u ${USERNAME} \
        -v /var/run/docker.sock:/var/run/docker.sock \
		-v ${REPO_ROOT}:/project \
		-w /project/${RUN_REL_ROOT} \
        -e CLOUDFLARE_API_KEY \
        -e CLOUDFLARE_API_TOKEN \
        -e CLOUDFLARE_EMAIL \
        -e TF_ROOT \
        -e TF_VAR_restaurant_sync_agent_bucket_access_key_id \
        -e TF_VAR_restaurant_sync_agent_bucket_secret_access_key \
        --entrypoint ./run.sh \
		${BUILD_IMAGE_URL}:${BUILD_IMAGE_TAG} \
        --local "${@}"
}


####################
##### Commands #####
####################

run-build() {
    info "Building deployment plan with Terraform"
    terraform -chdir="${TF_ROOT}" plan "${@}"
}

run-check() {
    info "Validating configuration with Terraform"
    terraform -chdir="${TF_ROOT}" validate "${@}"
}

run-clean() {
    error "clean command not yet implemented"
}

run-dev() {
    error "dev command not yet implemented"
}

run-fmt() {
    info "Formatting configuration with Terraform"
    terraform -chdir="${TF_ROOT}" fmt -write=true
}

run-fmt-check() {
    info "Checking configuration format with Terraform"
    terraform -chdir="${TF_ROOT}" fmt -check
}

run-init() {
    read -e -p "Do you want to include .gitconfig in this project's Git config [y/n]? " INCLUDE_GITCONFIG
    if [ "${INCLUDE_GITCONFIG,,}" = "y" ]
    then
        git config --local include.path ../.gitconfig
    fi

    terraform init
}

run-lint() {
    error "lint command not yet implemented"
}

run-make-docs() {
    error "make-docs command not yet implemented"
}

run-publish() {
    info "Deploying infrastructure with Terraform"
    terraform -chdir="${TF_ROOT}" apply "${@}"
}

run-test() {
    error "test command not yet implemented"
}

run-update-deps() {
    error "update-deps command not yet implemented"
}


################
##### Main #####
################

print-usage() {
    echo "usage: $(basename ${0}) [-h] [SUBCOMMAND]"
    echo
    echo "subcommands:"
    echo "build             not yet implemented"
    echo "check             validate configuration with Terraform"
    echo "clean             not yet implemented"
    echo "dev               not yet implemented"
    echo "exec              execute arbitrary shell commands"
    echo "fmt               format configuration with Terraform"
    echo "fmt-check         check configuration format with Terraform"
    echo "init              initialize repository (should only be run once)"
    echo "lint              not yet implemented"
    echo "make-docs         not yet implemented"
    echo "publish           not yet implemented"
    echo "shell             start Bash shell"
    echo "test              not yet implemented"
    echo "update-deps       not yet implemented"
    echo
    echo "optional arguments:"
    echo "-h, --help        show this help message and exit"
    echo "-l, --local       run command on host system instead of build container"
    echo "-c, --container   run command in build container"
    echo
}


# Default TF root is dev
# Not set in config.sh because only applies to this script
_TF_ROOT="dev"
while :
do
    case "${1:-}" in
        -c|--container)
            shift
            RUNTIME_CONTEXT="container"
        ;;
        -e|--env)
            shift
            _TF_ROOT="${1}"
            shift
            if !([ "${_TF_ROOT}" = "dev" ] || [ "${_TF_ROOT}" = "staging" ] || [ "${_TF_ROOT}" = "prod" ])
            then
                error "Terraform root directory must be one of 'dev', 'staging', or 'prod', found ${_TF_ROOT}"
                exit 1
            fi
        ;;
        -h|--help)
            print-usage
            exit 0
        ;;
        -l|--local)
            shift
            RUNTIME_CONTEXT="local"
        ;;
        *)
            break
        ;;
    esac
done

# Capture Terraform root (working) directory
# before running in container or when running locally
# NOTE: must be used by individual commands as needed
if ([ "${RUNTIME_CONTEXT}" = "container" ] || ([ "${RUNTIME_CONTEXT}" = "local" ] && [ -z "${TF_ROOT:-}" ]))
then
    export TF_ROOT="${_TF_ROOT}"
    info "Using Terraform working directory ${TF_ROOT}"
fi

if [ -z "${1:-}" ]
then
    COMMAND="${DEFAULT_COMMAND}"
else
    COMMAND="${1}"
    shift
fi

if ( \
    [ "${COMMAND}" = "build-base" ] \
    || [ "${COMMAND}" = "push-base" ] \
)
then
    error "Must run ${COMMAND} from the root of the repo"
    exit 1
fi

run-command "${COMMAND}" "${@}"
