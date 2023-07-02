locals {
  raw_config = yamldecode(file(format("%s/../config.yml", path.module)))
  config = {
    global      = local.raw_config.global
    stage = lookup(local.raw_config.stages, "prod", "Must define stage prod in config")
  }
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
