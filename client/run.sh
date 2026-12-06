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
BUILD_SUPPORT_ROOT="../build-support"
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
    # Expose ports on localhost for specific commands
    local PORT_FLAGS=''
    if [ "${COMMAND}" = "dev" ]
    then
        PORT_FLAGS='-p 127.0.0.1:5173:5173'
    elif [ "${COMMAND}" = "preview" ]
    then
        PORT_FLAGS='-p 127.0.0.1:4173:4173'
    fi
    # Capture where script is being run from in repo relative to repo root
    local RUN_REL_ROOT="$(realpath --relative-to=${REPO_ROOT} $(pwd))"

    ${CONTAINER_RUNTIME} run \
		--rm \
         ${INTERACTIVE_FLAGS} \
         ${PORT_FLAGS} \
		-u ${USERNAME} \
        -v /var/run/docker.sock:/var/run/docker.sock \
		-v ${REPO_ROOT}:/project \
		-w /project/${RUN_REL_ROOT} \
        -e AWS_ACCESS_KEY_ID \
        -e AWS_SECRET_ACCESS_KEY \
        -e AWS_SESSION_TOKEN \
        -e CLOUDFLARE_API_KEY \
        -e CLOUDFLARE_API_TOKEN \
        -e CLOUDFLARE_EMAIL \
        --entrypoint ./run.sh \
		${BUILD_IMAGE_URL}:${BUILD_IMAGE_TAG} \
        --local "${@}"
}


####################
##### Commands #####
####################

run-build() {
    run-check

    run-fmt-check

    run-lint

    run-test

    info "Building package with Vite"
    npm run build
}

run-check() {
    info "Checking types with tsc"
    npm run type-check
}

run-clean() {
    info "Removing build artifacts"
    rm -rf \
        coverage/ \
        dist/    
}

run-dev() {
    info "Running dev server"
    npm run dev
}

run-fmt() {
    info "Formatting code with Prettier"
    npm run fmt
}

run-fmt-check() {
    info "Checking code format with Prettier"
    npm run fmt:check
}

run-init() {
    read -e -p "Do you want to include .gitconfig in this project's Git config [y/n]? " INCLUDE_GITCONFIG
    if [ "${INCLUDE_GITCONFIG,,}" = "y" ]
    then
        git config --local include.path ../.gitconfig
    fi

    npm init vue@latest
}

run-lint() {
    info "Linting code with ESLint"
    npm run lint
}

run-make-docs() {
    error "make-docs command not yet implemented"
}

run-preview() {
    info "Running server to preview production build"
    npm run preview
}

run-publish() {
    local DEPLOY_ENVIRONMENT="${1:-dev}"

    run-build
    # Remove test data from public directory
    rm -rf dist/data/

    local CF_ACCOUNT_ID="cae96dbcbc52802de1148117123c6482"
    if [ ${DEPLOY_ENVIRONMENT} = "dev" ]
    then
        local BUCKET_NAME="wheeloffood-codestoragebucket-dev"
    elif [ ${DEPLOY_ENVIRONMENT} = "staging" ]
    then
        local BUCKET_NAME="wheeloffood-codestoragebucket-staging"
    elif [ ${DEPLOY_ENVIRONMENT} = "prod" ]
    then
        local BUCKET_NAME="wheeloffood-codestoragebucket-prod"
    else
        error "Unrecognized environment ${DEPLOY_ENVIRONMENT}"
        exit 1
    fi

    info "Publishing to ${DEPLOY_ENVIRONMENT}"
    aws --endpoint-url "https://${CF_ACCOUNT_ID}.r2.cloudflarestorage.com" \
        s3 cp --recursive dist/ "s3://${BUCKET_NAME}/"
}

run-test() {
    info "Running unit tests with vitest"
    npm run test:unit
}

run-update-deps() {
    info "Updating dependencies with npm"
    npm update "${@}"
}


################
##### Main #####
################

print-usage() {
    echo "usage: $(basename ${0}) [-h] [SUBCOMMAND]"
    echo
    echo "subcommands:"
    echo "build             build distribution package (default subcommand)"
    echo "check             type check code with tsc"
    echo "clean             remove build artifacts"
    echo "dev               run dev server"
    echo "exec              execute arbitrary shell commands"
    echo "fmt               format code with Prettier"
    echo "fmt-check         check code format with Prettier"
    echo "init              initialize repository (should only be run once)"
    echo "lint              lint code with ESLint"
    echo "make-docs         not yet implemented"
    echo "preview           run server to preview production build"
    echo "publish           publish app assets to staging/prod bucket"
    echo "shell             start Bash shell"
    echo "test              run unit tests with Vitest"
    echo "update-deps       update dependencies with npm"
    echo
    echo "optional arguments:"
    echo "-h, --help        show this help message and exit"
    echo "-l, --local       run command on host system instead of build container"
    echo "-c, --container   run command in build container"
    echo
}


while :
do
    case "${1:-}" in
        -c|--container)
            shift
            RUNTIME_CONTEXT="container"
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
