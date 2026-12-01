pipeline {
    agent { label 'taskapp-ci' }

    options {
        skipDefaultCheckout(true)
        timestamps()
        timeout(time: 60, unit: 'MINUTES')
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '20'))
    }

    environment {
        BACKEND_IMAGE = 'task-management-backend'
        FRONTEND_IMAGE = 'task-management-frontend'
    }

    stages {
        stage('Checkout') {
            steps {
                deleteDir()
                checkout scm
                script {
                    env.IMAGE_TAG = "${sh(returnStdout: true, script: 'git rev-parse --short=12 HEAD').trim()}-${env.BUILD_NUMBER}"
                }
            }
        }

        stage('Install dependencies') {
            steps {
                sh '''
                    set -eu
                    node --version
                    python3 --version
                    docker info >/dev/null
                    trivy --version
                    mkdir -p backend/test-results reports
                    python3 -m venv backend/.venv
                    backend/.venv/bin/python -m pip install --upgrade pip
                    backend/.venv/bin/python -m pip install -r backend/requirements-dev.txt
                    npm ci --prefix frontend
                '''
            }
        }

        stage('Frontend tests') {
            steps {
                dir('frontend') {
                    sh '''
                        set -eu
                        export PATH="$WORKSPACE/backend/.venv/bin:$PATH"
                        npx playwright install chromium
                        npm run build
                        npm run test:e2e
                    '''
                }
            }
        }

        stage('Backend tests') {
            steps {
                dir('backend') {
                    sh '''
                        set -eu
                        mkdir -p test-results
                        .venv/bin/python -m pytest -q --junitxml=test-results/pytest-junit.xml
                    '''
                }
            }
        }

        stage('SonarQube analysis') {
            steps {
                script {
                    def scannerHome = tool 'SonarScanner'
                    withSonarQubeEnv('SonarQube') {
                        sh "\"${scannerHome}/bin/sonar-scanner\""
                    }
                }
            }
        }

        stage('SonarQube quality gate') {
            steps {
                timeout(time: 5, unit: 'MINUTES') {
                    script {
                        def qualityGate = waitForQualityGate()
                        if (qualityGate.status != 'OK') {
                            error "SonarQube quality gate failed: ${qualityGate.status}"
                        }
                    }
                }
            }
        }

        stage('Trivy filesystem scan') {
            steps {
                sh '''
                    set -eu
                    trivy fs \
                        --no-progress \
                        --scanners vuln,misconfig,secret \
                        --severity HIGH,CRITICAL \
                        --exit-code 1 \
                        --skip-files .env \
                        --skip-files .env.* \
                        --skip-dirs .venv \
                        --skip-dirs .git \
                        --skip-dirs frontend/node_modules \
                        --skip-dirs frontend/dist \
                        --skip-dirs backend/.venv \
                        --skip-dirs backend/coverage_html \
                        .
                '''
            }
        }

        stage('Build Docker images') {
            steps {
                sh '''
                    set -eu
                    docker build --pull \
                        --file backend/Dockerfile \
                        --tag "$BACKEND_IMAGE:$IMAGE_TAG" \
                        backend
                    docker build --pull \
                        --file frontend/Dockerfile \
                        --build-arg VITE_API_URL=/api \
                        --tag "$FRONTEND_IMAGE:$IMAGE_TAG" \
                        frontend
                '''
            }
        }

        stage('Trivy image scans') {
            steps {
                sh '''
                    set -eu
                    trivy image \
                        --no-progress \
                        --scanners vuln,misconfig,secret \
                        --severity HIGH,CRITICAL \
                        --exit-code 1 \
                        "$BACKEND_IMAGE:$IMAGE_TAG"
                    trivy image \
                        --no-progress \
                        --scanners vuln,misconfig,secret \
                        --severity HIGH,CRITICAL \
                        --exit-code 1 \
                        "$FRONTEND_IMAGE:$IMAGE_TAG"
                '''
            }
        }

        stage('Publish Docker Hub images') {
            when {
                anyOf {
                    branch 'main'
                    buildingTag()
                }
            }
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'dockerhub-task-management',
                    usernameVariable: 'DOCKERHUB_USER',
                    passwordVariable: 'DOCKERHUB_TOKEN'
                )]) {
                    sh '''
                        set -eu
                        trap 'docker logout >/dev/null 2>&1 || true' EXIT
                        printf '%s' "$DOCKERHUB_TOKEN" |
                            docker login --username "$DOCKERHUB_USER" --password-stdin

                        docker tag "$BACKEND_IMAGE:$IMAGE_TAG" \
                            "$DOCKERHUB_USER/$BACKEND_IMAGE:$IMAGE_TAG"
                        docker tag "$FRONTEND_IMAGE:$IMAGE_TAG" \
                            "$DOCKERHUB_USER/$FRONTEND_IMAGE:$IMAGE_TAG"
                        docker push "$DOCKERHUB_USER/$BACKEND_IMAGE:$IMAGE_TAG"
                        docker push "$DOCKERHUB_USER/$FRONTEND_IMAGE:$IMAGE_TAG"

                        if [ "${BRANCH_NAME:-}" = "main" ]; then
                            docker tag "$BACKEND_IMAGE:$IMAGE_TAG" \
                                "$DOCKERHUB_USER/$BACKEND_IMAGE:latest"
                            docker tag "$FRONTEND_IMAGE:$IMAGE_TAG" \
                                "$DOCKERHUB_USER/$FRONTEND_IMAGE:latest"
                            docker push "$DOCKERHUB_USER/$BACKEND_IMAGE:latest"
                            docker push "$DOCKERHUB_USER/$FRONTEND_IMAGE:latest"
                        fi
                    '''
                }
            }
        }
    }

    post {
        always {
            script {
                junit allowEmptyResults: true, testResults: 'backend/test-results/*.xml'
                archiveArtifacts(
                    artifacts: 'backend/coverage.xml,backend/coverage_html/**,backend/test-results/**,frontend/playwright-report/**,frontend/test-results/**',
                    allowEmptyArchive: true,
                    fingerprint: true
                )
            }
        }
        success {
            echo "Pipeline succeeded. Docker image tag: ${env.IMAGE_TAG}"
        }
        failure {
            echo 'Pipeline failed. Review the failing test, quality-gate, or security-scan stage.'
        }
        cleanup {
            deleteDir()
        }
    }
}
