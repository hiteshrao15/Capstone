# Task Management monitoring

This directory contains a local Docker Compose stack and Kubernetes monitoring configuration. The backend exports actual Prometheus counters and latency histograms at `/metrics`; no dashboard data is seeded or simulated.

## Local Docker Compose demonstration

Prerequisites: Docker Desktop and Docker Compose. From the repository root, copy the example and replace all password/signing-key placeholders with unique strong values:

```powershell
Copy-Item monitoring/.env.example monitoring/.env
notepad monitoring/.env
```

The same ignored local env file configures the app database/API and Grafana. The `capstone` project name creates the `capstone_app_network` external network expected by the monitoring Compose file:

```powershell
docker compose --env-file monitoring/.env --project-name capstone up -d --build db backend
docker compose --env-file monitoring/.env --project-name capstone-monitoring `
  -f monitoring/docker-compose.yml up -d
```

The monitoring stack scrapes `backend:8000/metrics` over that Docker network and collects host CPU/memory from node-exporter. If the application uses another Compose project name, set `APP_DOCKER_NETWORK` in `monitoring/.env` to its actual `<project>_app_network` name.

Generate real API traffic and check metrics:

```powershell
Invoke-WebRequest http://localhost:8000/health
Invoke-WebRequest http://localhost:8000/metrics
```

Open Grafana at <http://localhost:3000> and sign in as `admin` using the password in the ignored local `monitoring/.env` file. The provisioned dashboard is **Task Management / Task Management | Operations**. Prometheus is available at <http://localhost:9090>; check **Status → Targets** for the API and node-exporter scrape jobs. Kubernetes-specific panels show no data in this Docker-only demonstration because there is no Kubernetes metrics source in that stack.

Stop just the monitoring services while retaining their Prometheus/Grafana data:

```powershell
docker compose --env-file monitoring/.env --project-name capstone-monitoring `
  -f monitoring/docker-compose.yml down
```

## Kubernetes installation with Helm

The `kube-prometheus-stack` chart supplies Prometheus, Grafana, Alertmanager, node-exporter, kube-state-metrics, and kubelet/cAdvisor scraping. It provides actual node CPU/memory, pod/container state, and container resource usage. First deploy the Task Management Kubernetes application and ensure `kubectl config current-context` selects the intended cluster.

Create the monitoring namespace and Grafana credential Secret. Supply the password interactively through an environment variable or approved secret manager; do not put it in the values file or commit it:

```bash
kubectl create namespace monitoring --dry-run=client -o yaml | kubectl apply -f -
read -rsp 'Grafana admin password: ' GRAFANA_ADMIN_PASSWORD
echo
kubectl create secret generic task-monitoring-grafana \
  --namespace monitoring \
  --from-literal=admin-user=admin \
  --from-literal=admin-password="$GRAFANA_ADMIN_PASSWORD" \
  --dry-run=client -o yaml | kubectl apply -f -
unset GRAFANA_ADMIN_PASSWORD
```

Install the chart and apply the API scrape target, rules, and dashboard ConfigMap:

```bash
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update
helm upgrade --install task-monitoring prometheus-community/kube-prometheus-stack \
  --namespace monitoring \
  --create-namespace \
  --values monitoring/kubernetes/values.yaml \
  --wait --timeout 10m

kubectl apply -f monitoring/kubernetes/backend-servicemonitor.yaml
kubectl apply -f monitoring/kubernetes/prometheus-rules.yaml
kubectl create configmap task-management-dashboard \
  --namespace monitoring \
  --from-file=task-management.json=monitoring/grafana/dashboards/task-management.json \
  --dry-run=client -o yaml |
  kubectl apply -f -
kubectl label configmap task-management-dashboard \
  --namespace monitoring grafana_dashboard=1 --overwrite
```

The ServiceMonitor targets the `backend` Service in namespace `task-management` on its existing `http` port and scrapes `/metrics`. Its selectors and release labels match the Helm values. The dashboard sidecar discovers the ConfigMap across namespaces.

Verify installation and access the dashboards from Windows with port-forwarding:

```bash
kubectl -n monitoring get pods,servicemonitors,prometheusrules
kubectl -n task-management get pods
kubectl -n monitoring port-forward svc/task-monitoring-grafana 3000:80
```

Open <http://localhost:3000> and use the Grafana credential Secret. In Prometheus, check **Status → Targets** and **Alerts**. The dashboard includes live API request rates, status codes, latency, scrape availability, node utilization, Kubernetes backend pod CPU/memory/readiness, and container restarts. Panels remain empty rather than displaying fabricated samples when the relevant target is unavailable.

## Metrics and alert coverage

- `http_requests_total{method,path,status}` counts completed API requests and HTTP response codes. Unmatched URLs use a bounded `unmatched` label to prevent unbounded time-series cardinality.
- `http_request_duration_seconds` is a histogram used for p95 latency.
- Node CPU and memory are collected by node-exporter.
- Kubernetes pod readiness, container restarts, CPU/memory, and waiting status use kube-state-metrics and kubelet/cAdvisor metrics.
- Alert rules cover API scrape failure, elevated 5xx rate, high p95 latency, node CPU/memory pressure, backend pod readiness, and container restarts.

In the local Docker Compose setup, node-exporter reports the Linux host visible to Docker Desktop. Kubernetes pod/container panels and Kubernetes-specific alerts require the Helm deployment; they are not emulated locally.
