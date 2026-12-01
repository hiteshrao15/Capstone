variable "project_name" {
  description = "Lowercase project identifier used in Docker resource names."
  type        = string
  default     = "task-management"

  validation {
    condition     = can(regex("^[a-z0-9][a-z0-9-]*$", var.project_name))
    error_message = "project_name must contain lowercase letters, digits, or hyphens and start with a letter or digit."
  }
}

variable "environment" {
  description = "Environment name included in resource names and labels."
  type        = string
  default     = "demo"

  validation {
    condition     = can(regex("^[a-z0-9][a-z0-9-]*$", var.environment))
    error_message = "environment must contain lowercase letters, digits, or hyphens and start with a letter or digit."
  }
}

variable "docker_host" {
  description = "Optional Docker Engine endpoint. Leave null to use Docker's normal environment/default endpoint."
  type        = string
  default     = null
  nullable    = true
}

