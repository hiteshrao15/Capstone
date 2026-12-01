variable "network_name" {
  description = "Name of the dedicated Docker bridge network."
  type        = string
}

variable "volume_names" {
  description = "Persistent Docker volume names keyed by their purpose."
  type        = map(string)
}

variable "labels" {
  description = "Labels applied to all resources created by this module."
  type        = map(string)
  default     = {}
}
