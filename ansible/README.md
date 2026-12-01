# Ansible automation

The playbooks use reusable roles for Docker Engine installation, Kubernetes CLI/Minikube preparation, application deployment, and Docker daemon configuration. The sample inventory targets the local Ubuntu WSL2 distribution. Extend `inventory/hosts.yml` to manage remote Ubuntu machines.

## Run from Ubuntu WSL2

Keep the repository in a path visible to WSL2 (for example, `/mnt/c/Users/hites/Desktop/Project/capstone`). From Ubuntu:

```bash
cd /mnt/c/Users/hites/Desktop/Project/capstone/ansible
sudo apt update
sudo apt install -y python3-venv python3-pip
python3 -m venv .venv
source .venv/bin/activate
python -m pip install ansible-core kubernetes PyYAML
ansible-galaxy collection install -r requirements.yml
export ANSIBLE_CONFIG="$PWD/ansible.cfg"
```

Syntax validation and inventory inspection:

```bash
ansible-inventory --graph
ansible-playbook playbooks/install-docker.yml --syntax-check
ansible-playbook playbooks/prepare-kubernetes.yml --syntax-check
ansible-playbook playbooks/deploy-application.yml --syntax-check
ansible-playbook playbooks/configure-host.yml --syntax-check
```

Run these commands from the `ansible/` directory, inside Ubuntu WSL2. Use `--ask-become-pass` when a playbook uses `become` and your WSL user requires a sudo password.

## Playbooks

### Docker Engine installation

Docker Engine installation is opt-in to avoid accidentally installing a second daemon alongside Docker Desktop:

```bash
ansible-playbook playbooks/install-docker.yml \
  --ask-become-pass \
  -e docker_engine_install_enabled=true \
  -e docker_engine_managed=true
```

To add the current Linux account to the root-equivalent `docker` group, set `docker_users` in inventory/group variables or pass `-e '{"docker_users":["linux-user"]}'`. Log out of the WSL distribution and back in for the new group membership to take effect.

### Kubernetes tools

This installs pinned kubectl and Minikube binaries with SHA-256 verification, plus Ubuntu prerequisites:

```bash
ansible-playbook playbooks/prepare-kubernetes.yml --ask-become-pass
```

The playbook does not start a cluster. For Docker Desktop integration, start Minikube from WSL2 with the Docker driver and enable the ingress add-on as needed:

```bash
minikube start --driver=docker --cpus=2 --memory=3072
minikube addons enable ingress
kubectl config use-context minikube
```

### Application deployment

Create a local encrypted vault file; do not put credentials in inventory, extra-vars on the command line, or committed files:

```bash
ansible-vault create vault.yml
```

Add these values in the editor opened by Ansible Vault:

```yaml
application_database_password: "<strong URL-safe random password, at least 32 characters>"
application_jwt_secret: "<independent strong signing key, at least 32 characters>"
```

The local `vault.yml` is ignored by Git. Deploy blue (the default) or select green with `-e kubernetes_overlay=green`:

```bash
ansible-playbook playbooks/deploy-application.yml --ask-vault-pass -e @vault.yml
ansible-playbook playbooks/deploy-application.yml --ask-vault-pass -e @vault.yml \
  -e kubernetes_overlay=green
```

The deployment role creates/updates the Kubernetes Secret with `no_log`, loads the existing `capstone-backend:latest` and `capstone-frontend:latest` images into Minikube, applies the repository's Kustomize overlay, and waits for database and application rollouts. Set `minikube_load_images: false` when deploying to a cluster that already has the images.

### Docker daemon configuration

Manage `/etc/docker/daemon.json` and restart only a Docker Engine installed on the selected Ubuntu host:

```bash
ansible-playbook playbooks/configure-host.yml \
  --ask-become-pass \
  -e docker_engine_managed=true
```

The role validates the rendered JSON with `dockerd --validate` and restarts Docker only when the file changes.

## Idempotence and secrets

APT packages, repositories, directories, binaries, users, configuration files, Kubernetes objects, and Kustomize application are managed declaratively. CLI commands are limited to operations without a suitable Ansible module (Minikube image loading, Kustomize application, context/version checks, and rollout waits). Read-only checks do not report changes.

Passwords and the JWT signing key are loaded from Ansible Vault and the Secret task suppresses logging. Kubernetes Secrets are base64-encoded by the API and are not automatically encrypted at rest; configure cluster encryption/RBAC for production.

## WSL2 and Docker Desktop/Minikube limitations

- Run Ansible inside Ubuntu WSL2; Windows PowerShell is not a supported Ansible controller.
- Docker Desktop owns its daemon and settings. The Docker installation and daemon-configuration playbooks are disabled by default and should not be enabled for Docker Desktop WSL integration. Use Docker Desktop's WSL integration and configure its daemon through Docker Desktop.
- If installing Docker Engine inside Ubuntu WSL2 instead, enable systemd in `/etc/wsl.conf` and run `wsl --shutdown` from Windows before starting the distribution again. Running Docker Desktop and a second WSL Docker daemon can cause socket/context conflicts.
- Minikube's Docker driver requires a working Docker CLI/daemon inside WSL2. The Minikube context and kubeconfig are distribution-specific; configure `kubectl` in WSL2 and do not assume Windows `~/.kube/config` is shared.
- Minikube and Docker Desktop Kubernetes are separate clusters. For Docker Desktop Kubernetes set `minikube_load_images: false` and set `kubernetes_context` to the actual kubeconfig context.
- The application role uses `kubectl apply -k` because the Kubernetes Ansible module does not apply Kustomize overlays directly. The command is idempotent and only reports a change when Kubernetes creates or configures resources.
