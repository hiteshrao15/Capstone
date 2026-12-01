output "network_name" {
  description = "Name of the created Docker network."
  value       = docker_network.app.name
}

output "network_id" {
  description = "ID of the created Docker network."
  value       = docker_network.app.id
}

output "volume_names" {
  description = "Created Docker volume names keyed by purpose."
  value       = { for purpose, volume in docker_volume.persistent : purpose => volume.name }
}
