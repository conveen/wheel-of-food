locals {
  raw_config = yamldecode(file(format("%s/../config.yml", path.module)))
  config = {
    global      = local.raw_config.global
    stage = lookup(local.raw_config.stages, "prod", "Must define stage prod in config")
  }
}

variable "restaurant_sync_agent_bucket_access_key_id" {
    type = string
}

variable "restaurant_sync_agent_bucket_secret_access_key" {
    type = string
}

resource "cloudflare_zone" "wofapp_io" {
    account_id = local.config.stage.account_id
    zone = local.config.stage.zone
}

resource "cloudflare_page_rule" "always_use_https" {
    zone_id = cloudflare_zone.wofapp_io.id
    target = "*wofapp.io/*"
    actions {
        always_use_https = true
    }
    priority = 1
}

resource "cloudflare_r2_bucket" "restaurant_sync_agent_logs" {
    account_id = local.config.stage.account_id
    name = local.config.stage.restaurant_sync_agent_logs_bucket.name
    location = local.config.stage.restaurant_sync_agent_logs_bucket.location
}

resource "cloudflare_logpush_job" "restaurant_sync_agent" {
    account_id = local.config.stage.account_id
    enabled = local.config.stage.restaurant_sync_agent_logpush_job.enabled
    name = local.config.stage.restaurant_sync_agent_logpush_job.name
    dataset = local.config.stage.restaurant_sync_agent_logpush_job.dataset
    destination_conf = "r2://${cloudflare_r2_bucket.restaurant_sync_agent_logs.name}/restaurant_sync_agent_logs?account-id=${cloudflare_zone.wofapp_io.account_id}&access-key-id=${var.restaurant_sync_agent_bucket_access_key_id}&secret-access-key=${var.restaurant_sync_agent_bucket_secret_access_key}"
}

resource "cloudflare_r2_bucket" "code_storage_bucket" {
    account_id = local.config.stage.account_id
    name = local.config.stage.code_storage_bucket.name
    location = local.config.stage.code_storage_bucket.location
}
