locals {
  raw_config = yamldecode(file(format("%s/../config.yml", path.module)))
  config = {
    global      = local.raw_config.global
    stage = lookup(local.raw_config.stages, "staging", "Must define stage staging in config")
  }
}

resource "cloudflare_zone" "wofapp_io" {
    account_id = local.config.stage.account_id
    zone = local.config.stage.zone
}

resource "cloudflare_r2_bucket" "code_storage_bucket" {
    account_id = local.config.stage.account_id
    name = local.config.stage.code_storage_bucket.name
    location = local.config.stage.code_storage_bucket.location
}
