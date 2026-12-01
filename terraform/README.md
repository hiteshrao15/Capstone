# Terraform Docker demonstration

This configuration uses the local Docker Engine through the `kreuzwerker/docker` Terraform provider. It does not require a cloud account and creates:

- A dedicated Docker bridge network named `task-management-demo-network`.
- A persistent Docker volume named `task-management-demo-postgres-data`.

The reusable module in `modules/docker_foundation` owns both resource types. Resource names include the project and environment variables, and configurable labels make the resources easy to identify. These resources are infrastructure primitives; they do not start the application containers. The existing Compose setup can remain responsible for application lifecycle.

## Prerequisites

- Terraform CLI 1.6 or later.
- Docker Desktop or a local Docker Engine that is running and accessible to the current user.

The root `providers.tf` pins the provider source to `kreuzwerker/docker` and constrains it to the 3.x series. Terraform records the exact selected provider in `.terraform.lock.hcl`; commit that lock file for consistent initialization across machines.

Terraform uses its normal Docker endpoint discovery by default. To specify an endpoint, set `docker_host` in a local `terraform.tfvars` file or pass `-var`. Common endpoints:

```powershell
# Windows Docker Desktop
terraform apply -var='docker_host=npipe:////./pipe/docker_engine'
```

```bash
# Linux or WSL2 with Docker socket access
terraform apply -var='docker_host=unix:///var/run/docker.sock'
```

Copy the example variables before customizing:

```powershell
Copy-Item terraform.tfvars.example terraform.tfvars
```

`terraform.tfvars` is ignored by Git. This configuration has no cloud credentials or application passwords.

## Lifecycle

Run commands from this directory:

```shell
terraform init
terraform fmt -check -recursive
terraform validate
terraform plan
terraform apply
terraform output
```

`init` downloads the declared provider and initializes the reusable module. `plan` previews changes without creating resources. `apply` creates or reconciles resources and records their IDs in the local Terraform state. Re-running `plan`/`apply` with unchanged inputs should show no infrastructure changes. The state file and `.terraform` working directory are ignored by Git; keep state private and do not commit it.

Changing project/environment names changes the resource identities. Review plans carefully: replacing or destroying the PostgreSQL volume permanently removes its contents.

Inspect the created resources using the output names:

```powershell
docker network inspect task-management-demo-network
docker volume inspect task-management-demo-postgres-data
```

To remove only the Terraform-managed demonstration resources, run:

```shell
terraform destroy
```

Do not delete the persistent volume manually if it contains data you need. Destroying the Terraform configuration removes the volume and its contents.

## Optional cloud infrastructure

Cloud deployment is intentionally not bundled into this demonstration. A cloud provider would require separate credentials, networking, state, and cost controls; it should be implemented as a separate root configuration rather than mixed with this local Docker provider.
