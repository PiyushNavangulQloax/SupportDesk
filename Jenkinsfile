// =============================================================================
// SupportDesk — Jenkins Declarative Pipeline (macOS Controller / Agent)
// Day 20: Automated API Testing with Official Postman CLI
// =============================================================================

pipeline {
    agent any

    options {
        timestamps()
        timeout(time: 15, unit: 'MINUTES')
        disableConcurrentBuilds()
    }

    parameters {
        string(
            name: 'API_BASE_URL',
            defaultValue: 'http://localhost:5001',
            description: 'SupportDesk API base URL. Use http://localhost:5001 on native macOS Jenkins, or http://host.docker.internal:5001 if Jenkins runs inside Docker.'
        )
        booleanParam(
            name: 'START_LOCAL_API',
            defaultValue: false,
            description: 'Set true on native macOS Jenkins to start SupportDesk API locally if not already running.'
        )
    }

    environment {
        // Non-interactive Jenkins daemons on macOS omit Homebrew and ~/.local/bin from PATH
        PATH = "/opt/homebrew/bin:/usr/local/bin:${env.HOME}/.local/bin:${env.PATH}"
        POSTMAN_COLLECTION_ID = '59103616-93fbd137-c033-453e-80db-329461987dab'
        POSTMAN_ENVIRONMENT_ID = '59103616-3da8b295-f900-4f37-a732-02776d4f79b8'
        REPORT_DIR = 'reports/jenkins'
        API_PID_FILE = '/tmp/supportdesk-jenkins-api.pid'
    }

    stages {
        stage('1. Checkout Source') {
            steps {
                checkout scm
                sh '''
                    set -euo pipefail
                    echo "Branch: $(git rev-parse --abbrev-ref HEAD)"
                    echo "Commit: $(git rev-parse HEAD)"
                '''
            }
        }

        stage('2. Verify macOS and Node.js') {
            steps {
                sh '''
                    set -euo pipefail
                    OS_NAME="$(uname -s)"
                    ARCH_NAME="$(uname -m)"
                    echo "OS: ${OS_NAME} (${ARCH_NAME})"
                    if [ "${OS_NAME}" != "Darwin" ]; then
                        echo "ERROR: Expected macOS (Darwin) agent, got ${OS_NAME}"
                        exit 1
                    fi
                    sw_vers || true
                    echo "Node.js: $(node -v)"
                    echo "npm: $(npm -v)"
                '''
            }
        }

        stage('3. Install or Verify Postman CLI') {
            steps {
                sh '''
                    set -euo pipefail
                    if ! command -v postman >/dev/null 2>&1; then
                        echo "Postman CLI not found in PATH; installing official macOS/Unix binary..."
                        curl -o- "https://dl-cli.pstmn.io/install/unix.sh" | sh
                        export PATH="${HOME}/.local/bin:/usr/local/bin:${PATH}"
                    fi
                    echo "Postman CLI path: $(command -v postman)"
                    echo "Postman CLI version: $(postman --version)"
                '''
            }
        }

        stage('4. Authenticate with Postman') {
            steps {
                withCredentials([string(credentialsId: 'postman-api-key', variable: 'POSTMAN_API_KEY')]) {
                    sh '''
                        set -euo pipefail
                        postman login --with-api-key "$POSTMAN_API_KEY"
                        postman whoami
                    '''
                }
            }
        }

        stage('5. Verify SupportDesk API availability') {
            steps {
                sh '''
                    set -euo pipefail
                    echo "Checking SupportDesk API readiness at: ${API_BASE_URL}/health/ready"

                    if ! curl -fsS --max-time 5 "${API_BASE_URL}/health/ready" >/dev/null 2>&1; then
                        if [ "${START_LOCAL_API}" = "true" ]; then
                            echo "API not reachable; checking local PostgreSQL and Redis prerequisites..."
                            if [ ! -f "apps/api/.env" ]; then
                                echo "ERROR: apps/api/.env is required to start the local SupportDesk API."
                                exit 1
                            fi
                            if [ ! -d "apps/api/node_modules" ]; then
                                npm --prefix apps/api ci --legacy-peer-deps
                            fi
                            mkdir -p "${REPORT_DIR}"
                            nohup npm --prefix apps/api run dev > "${REPORT_DIR}/supportdesk-api.log" 2>&1 &
                            echo $! > "${API_PID_FILE}"
                        else
                            echo "ERROR: SupportDesk API is not reachable at ${API_BASE_URL}/health/ready and START_LOCAL_API is false."
                            echo "Ensure PostgreSQL/Redis containers and apps/api are running before triggering the pipeline."
                            exit 1
                        fi
                    fi

                    ATTEMPTS=0
                    MAX_ATTEMPTS=20
                    until curl -fsS --max-time 5 "${API_BASE_URL}/health/ready" >/dev/null 2>&1; do
                        ATTEMPTS=$((ATTEMPTS + 1))
                        if [ "${ATTEMPTS}" -ge "${MAX_ATTEMPTS}" ]; then
                            echo "ERROR: SupportDesk API failed readiness check at ${API_BASE_URL}/health/ready after ${MAX_ATTEMPTS} attempts."
                            exit 1
                        fi
                        echo "Waiting for API readiness (${ATTEMPTS}/${MAX_ATTEMPTS})..."
                        sleep 2
                    done

                    echo "SupportDesk API readiness verified:"
                    curl -fsS --max-time 5 "${API_BASE_URL}/health/ready"
                    echo ""
                '''
            }
        }

        stage('6. Run SupportDesk Postman Collection') {
            steps {
                sh '''
                    set -euo pipefail
                    mkdir -p "${REPORT_DIR}"

                    # Run official Postman collection against SupportDesk API
                    # Note: --env-var baseUrl ensures reachability matches agent topology (macOS native vs Docker)
                    postman collection run "${POSTMAN_COLLECTION_ID}" \
                        -e "${POSTMAN_ENVIRONMENT_ID}" \
                        --env-var "baseUrl=${API_BASE_URL}" \
                        --disable-unicode \
                        --output "${REPORT_DIR}" \
                        | tee "${REPORT_DIR}/postman-cli-output.raw.txt"

                    # Redact any accidental JWT Bearer tokens before archiving logs
                    sed -E 's/eyJ[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+/eyJ***[REDACTED_JWT]***/g' \
                        "${REPORT_DIR}/postman-cli-output.raw.txt" > "${REPORT_DIR}/postman-cli-output.txt"
                    rm -f "${REPORT_DIR}/postman-cli-output.raw.txt"
                '''
            }
        }

        stage('7. Publish and archive test output') {
            steps {
                archiveArtifacts artifacts: "${REPORT_DIR}/**", allowEmptyArchive: false, fingerprint: true
            }
        }
    }

    post {
        always {
            sh '''
                if [ -f "${API_PID_FILE}" ]; then
                    API_PID="$(cat "${API_PID_FILE}" || true)"
                    if [ -n "${API_PID}" ] && kill -0 "${API_PID}" 2>/dev/null; then
                        echo "Stopping temporary local SupportDesk API process (PID ${API_PID})..."
                        kill "${API_PID}" || true
                    fi
                    rm -f "${API_PID_FILE}"
                fi
                postman logout >/dev/null 2>&1 || true
            '''
        }
    }
}
