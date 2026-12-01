# Kubernetes deployment

These manifests deploy the existing `capstone-backend:latest` and `capstone-frontend:latest` images with PostgreSQL 16. The PostgreSQL StatefulSet provisions a 5 GiB persistent volume claim. Apply either overlay; both blue and green Deployments are created, and the overlay selects which color receives traffic through the stable `backend` and `frontend` Services.

## Prerequisites

- Docker Desktop with Kubernetes support or Minikube, `kubectl`, and a default StorageClass.
- The frontend image must be built with `VITE_API_URL=/api` (the repository Dockerfile default), because Nginx proxies `/api` to the Kubernetes `backend` Service.
- For Minikube, ensure the app image tags exist locally and load them into the cluster. These images are built by the repository's Dockerfiles.
- Minikube Ingress add-on (NGINX) is required for the Ingress resource.

## Start Minikube and prepare images

Run in PowerShell:

```powershell
minikube start --driver=docker --cpus=2 --memory=3072
kubectl config use-context minikube
minikube addons enable ingress

docker build -t capstone-backend:latest -f backend\Dockerfile backend
docker build -t capstone-frontend:latest --build-arg VITE_API_URL=/api -f frontend\Dockerfile frontend
minikube image load capstone-backend:latest
minikube image load capstone-frontend:latest
```

PostgreSQL uses the public `postgres:16-alpine` image and is pulled by the cluster. No database or JWT credentials are included in these files.

## Deploy blue

```powershell
kubectl apply -f kubernetes\base\namespace.yaml
.\kubernetes\create-secrets.ps1
kubectl apply -k kubernetes\overlays\blue
kubectl -n task-management rollout status statefulset/postgres --timeout=240s
kubectl -n task-management rollout status deployment/backend-blue --timeout=180s
kubectl -n task-management rollout status deployment/frontend-blue --timeout=180s
kubectl -n task-management get pods,services,ingress,pvc -o wide
```

The secret helper prompts without echoing passwords and applies the Secret directly to the cluster; it does not save credentials to disk or print them. Kubernetes Secrets are base64 encoded, not encrypted by default at rest. Restrict cluster RBAC and enable encryption at rest for non-local clusters.

## Access from Windows

Port-forwarding works without editing the Windows hosts file or relying on Minikube's node IP. Keep this command running in a separate PowerShell window:

```powershell
kubectl -n task-management port-forward service/frontend 8080:80
```

Open `http://127.0.0.1:8080`.

To use the Ingress hostname instead, resolve Minikube's IP and add `taskmanager.local` to `C:\Windows\System32\drivers\etc\hosts` from an elevated editor/PowerShell session:

```powershell
$minikubeIp = minikube ip
Add-Content -Path "$env:SystemRoot\System32\drivers\etc\hosts" -Value "$minikubeIp taskmanager.local"
```

Then browse to `http://taskmanager.local`. The Ingress is intentionally HTTP-only for local development; configure TLS and a real hostname before production use.

## Switch traffic and roll back

Both color deployments remain running. Applying the other overlay changes the backend and frontend Service selectors to that color:

```powershell
# Switch to green
kubectl apply -k kubernetes\overlays\green
kubectl -n task-management get endpoints backend frontend

# Roll back to blue
kubectl apply -k kubernetes\overlays\blue
kubectl -n task-management get endpoints backend frontend
```

Deploy new image versions by updating image tags in both color Deployments (or extending the Kustomize image transforms) before switching. Keep API/database changes backward-compatible while both colors share the same PostgreSQL database.

## Operations and cleanup

```powershell
kubectl -n task-management logs statefulset/postgres
kubectl -n task-management logs deployment/backend-blue
kubectl -n task-management logs deployment/frontend-blue
kubectl -n task-management describe pvc
kubectl -n task-management get all

# Remove application and routing resources while retaining PostgreSQL and its PVC.
kubectl -n task-management delete ingress task-management
kubectl -n task-management delete service backend frontend
kubectl -n task-management delete deployment backend-blue backend-green frontend-blue frontend-green
kubectl -n task-management delete configmap task-management-config

# Destructive: deleting the namespace removes the PVC and its data.
kubectl delete namespace task-management
```
