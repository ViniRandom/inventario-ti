output "url" {
  description = "Endereço do sistema"
  value       = "https://${azurerm_static_web_app.app.default_host_name}"
}

output "deployment_token" {
  description = "Token para o GitHub Actions publicar o app"
  value       = azurerm_static_web_app.app.api_key
  sensitive   = true
}

output "cosmos_connection_string" {
  description = "Conexão do Cosmos DB (para testar a API localmente)"
  value       = azurerm_cosmosdb_account.db.primary_sql_connection_string
  sensitive   = true
}
