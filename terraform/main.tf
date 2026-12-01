locals {
  resource_prefix = "${var.project_name}-${var.environment}"

  common_labels = {
    project     = var.project_name
    environment = var.environment
    managed_by  = "terraform"
  }
}

module "docker_foundation" {
  source = "./modules/docker_foundation"

  network_name = "${local.resource_prefix}-network"
  volume_names = {
    postgres_data = "${local.resource_prefix}-postgres-data"
  }
  labels = local.common_labels
}
