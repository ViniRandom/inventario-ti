locals {
  tags = {
    projeto    = var.prefix
    gerenciado = "terraform"
  }
}

# Sufixo aleatório: o nome da conta Cosmos DB precisa ser único no mundo
resource "random_string" "sufixo" {
  length  = 5
  upper   = false
  special = false
}

resource "azurerm_resource_group" "rg" {
  name     = "rg-${var.prefix}"
  location = var.location
  tags     = local.tags
}

# ---------- Banco: Cosmos DB (free tier) ----------
resource "azurerm_cosmosdb_account" "db" {
  name                = "cosmos-${var.prefix}-${random_string.sufixo.result}"
  location            = azurerm_resource_group.rg.location
  resource_group_name = azurerm_resource_group.rg.name
  offer_type          = "Standard"
  kind                = "GlobalDocumentDB"
  free_tier_enabled   = true # só 1 conta free tier por subscription
  tags                = local.tags

  consistency_policy {
    consistency_level = "Session"
  }

  geo_location {
    location          = azurerm_resource_group.rg.location
    failover_priority = 0
  }
}

resource "azurerm_cosmosdb_sql_database" "inventario" {
  name                = "inventario"
  resource_group_name = azurerm_resource_group.rg.name
  account_name        = azurerm_cosmosdb_account.db.name
  throughput          = 400 # mínimo; fica dentro da cota grátis
}

resource "azurerm_cosmosdb_sql_container" "equipamentos" {
  name                = "equipamentos"
  resource_group_name = azurerm_resource_group.rg.name
  account_name        = azurerm_cosmosdb_account.db.name
  database_name       = azurerm_cosmosdb_sql_database.inventario.name
  partition_key_paths = ["/id"]
}

# ---------- Front + API + login: Static Web Apps (Free) ----------
resource "azurerm_static_web_app" "app" {
  name                = "swa-${var.prefix}"
  location            = azurerm_resource_group.rg.location
  resource_group_name = azurerm_resource_group.rg.name
  sku_tier            = "Free"
  sku_size            = "Free"
  tags                = local.tags

  # Variáveis lidas pela API (Azure Functions)
  app_settings = {
    COSMOS_CONNECTION_STRING = azurerm_cosmosdb_account.db.primary_sql_connection_string
    COSMOS_DATABASE          = azurerm_cosmosdb_sql_database.inventario.name
    COSMOS_CONTAINER         = azurerm_cosmosdb_sql_container.equipamentos.name
  }
}
