variable "prefix" {
  description = "Prefixo dos recursos"
  type        = string
  default     = "inventario-ti"
}

variable "location" {
  description = "Região (o Static Web Apps só existe em algumas, como eastus2)"
  type        = string
  default     = "eastus2"
}
