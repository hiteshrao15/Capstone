output "docker_network_name" {
  description = "Name of the dedicated Docker bridge network."
  value       = module.docker_foundation.network_name
}

output "docker_network_id" {
  description = "Docker Engine ID of the dedicated network."
  value       = module.docker_foundation.network_id
}

output "persistent_volume_names" {
  description = "Docker volume names keyed by their purpose."
  value       = module.docker_foundation.volume_names
}
